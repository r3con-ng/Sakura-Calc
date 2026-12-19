import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  audioPattern,
  audioState,
  clearAudioCache,
  delay,
  distDir,
  fixtureBuffer,
  fixtureDurationSeconds,
  fulfillFixture,
  launchBrowser,
  openApp,
  readAudioCache,
  routeFixture,
  startStaticServer,
  waitForMusicStatus,
} from "./helpers.mjs";

let server;
let browser;

before(async () => {
  assert.ok(existsSync(path.join(distDir, "index.html")), "dist/index.html is missing; run npm run build first");
  server = await startStaticServer();
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const audioUrl = () => new URL("audio/blue-bird-80.webm", server.url).href;

test("cold load plays, loops, caches and keeps manual pause through calculator input", async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const route = await routeFixture(page);
  await openApp(page, server.url);
  await waitForMusicStatus(page, "Playing · Loop on");
  assert.equal(route.requests, 1);

  let state = await audioState(page);
  assert.equal(state.paused, false);
  assert.equal(state.loop, true);
  assert.ok(Math.abs(state.duration - fixtureDurationSeconds) < 0.1, `unexpected duration ${state.duration}`);
  const firstTime = state.currentTime;
  await delay(250);
  state = await audioState(page);
  assert.ok(state.currentTime > firstTime, "playback time should advance");
  assert.equal(state.status, "Playing · Loop on");
  assert.equal(state.action, "Pause background music");

  const cached = await readAudioCache(page, audioUrl());
  assert.equal(cached.supported, true);
  assert.ok(cached.entries.length >= 1, "fixture should be stored in Cache Storage");
  assert.equal(cached.entries[0].size, fixtureBuffer.length);
  assert.match(cached.entries[0].contentType, /audio\/webm/);

  await page.evaluate(() => {
    const audio = document.querySelector("audio");
    window.__loopStart = audio.currentTime = audio.duration - 0.25;
  });
  await page.waitForFunction(() => {
    const audio = document.querySelector("audio");
    return window.__loopStart > 0.8 && audio.currentTime < 0.8;
  }, null, { timeout: 5000, polling: 50 });
  state = await audioState(page);
  assert.equal(state.paused, false);
  assert.equal(state.loop, true);
  assert.equal(state.status, "Playing · Loop on");

  for (const name of ["7", "8", "Multiply", "2"]) {
    await page.getByRole("button", { name, exact: true }).click();
  }
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  assert.equal(await page.locator(".result > span").textContent(), "156");
  await page.keyboard.type("12+3");
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".result > span").textContent(), "15");
  await delay(150);
  state = await audioState(page);
  assert.equal(state.paused, false);
  assert.match(state.visibleStatus, /Playing · Loop on/);

  await page.locator(".music-toggle").click();
  await waitForMusicStatus(page, "Paused");
  const pausedAt = (await audioState(page)).currentTime;
  for (const name of ["9", "Add", "1"]) {
    await page.getByRole("button", { name, exact: true }).click();
  }
  await page.keyboard.press("Enter");
  await page.keyboard.type("2*3");
  await page.keyboard.press("Enter");
  await delay(350);
  state = await audioState(page);
  assert.equal(state.paused, true);
  assert.ok(Math.abs(state.currentTime - pausedAt) < 0.02, "paused audio should not advance");
  assert.equal(state.status, "Paused");
  assert.equal(state.action, "Play background music");

  await page.locator(".music-toggle").click();
  await waitForMusicStatus(page, "Playing · Loop on");
  assert.equal((await audioState(page)).paused, false);
  assert.deepEqual(errors, []);
  await context.close();
});

test("warm Cache Storage serves the track when the audio URL is blocked", async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  let fail = false;
  let requests = 0;
  await page.route(audioPattern, async route => {
    requests++;
    if (fail) return route.abort();
    await fulfillFixture(route);
  });
  await openApp(page, server.url);
  await waitForMusicStatus(page, "Playing · Loop on");
  assert.equal(requests, 1);
  assert.equal((await readAudioCache(page, audioUrl())).entries.length, 1);

  fail = true;
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForMusicStatus(page, "Playing · Loop on");
  const state = await audioState(page);
  assert.equal(state.paused, false);
  assert.ok(Math.abs(state.duration - fixtureDurationSeconds) < 0.1);
  assert.equal(requests, 1, "the blocked network request must not be needed when the cache has the track");
  await context.close();
});

test("works when Cache Storage is unavailable", async () => {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    try {
      Object.defineProperty(window, "caches", { value: undefined, configurable: true });
    } catch {
      // Keep the browser's default if the property cannot be redefined.
    }
  });
  const page = await context.newPage();
  const route = await routeFixture(page);
  await openApp(page, server.url);
  await waitForMusicStatus(page, "Playing · Loop on");
  assert.equal(route.requests, 1);
  const state = await audioState(page);
  assert.equal(state.paused, false);
  assert.equal(await page.evaluate(() => typeof window.caches), "undefined");
  await context.close();
});

test("download failure shows retry state and retry recovers", async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  let fail = true;
  let requests = 0;
  await page.route(audioPattern, async route => {
    requests++;
    if (fail) return route.abort();
    await fulfillFixture(route);
  });
  await openApp(page, server.url);
  await waitForMusicStatus(page, "Download failed · retry");
  let state = await audioState(page);
  assert.equal(state.paused, true);
  assert.equal(state.action, "Retry background music");
  assert.equal(requests, 1);

  fail = false;
  await page.locator(".music-toggle").click();
  await waitForMusicStatus(page, "Playing · Loop on");
  state = await audioState(page);
  assert.equal(state.paused, false);
  assert.equal(requests, 2);
  assert.equal((await readAudioCache(page, audioUrl())).entries.length, 1);
  await context.close();
});

test("evicted cache falls back to network and retry recovers", async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  let fail = false;
  let requests = 0;
  await page.route(audioPattern, async route => {
    requests++;
    if (fail) return route.abort();
    await fulfillFixture(route);
  });
  await openApp(page, server.url);
  await waitForMusicStatus(page, "Playing · Loop on");
  assert.equal((await readAudioCache(page, audioUrl())).entries.length, 1);
  await clearAudioCache(page);
  assert.equal((await readAudioCache(page, audioUrl())).entries.length, 0);

  fail = true;
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForMusicStatus(page, "Download failed · retry");
  assert.equal((await audioState(page)).action, "Retry background music");

  fail = false;
  await page.locator(".music-toggle").click();
  await waitForMusicStatus(page, "Playing · Loop on");
  assert.equal(requests, 3);
  await context.close();
});

test("cancelling queued playback while downloading stays paused after load", async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const route = await routeFixture(page, { delayMs: 700 });
  await openApp(page, server.url);
  await waitForMusicStatus(page, "Loading music…");
  assert.equal((await audioState(page)).action, "Cancel automatic playback");

  await page.locator(".music-toggle").click();
  await waitForMusicStatus(page, "Loading music… · autoplay off");
  const during = await audioState(page);
  assert.equal(during.action, "Play when loaded");
  assert.equal(during.status, "Loading music… · autoplay off");

  await waitForMusicStatus(page, "Ready · press play");
  await delay(250);
  let state = await audioState(page);
  assert.equal(state.paused, true);
  assert.equal(state.action, "Play background music");
  assert.ok(Math.abs(state.duration - fixtureDurationSeconds) < 0.1);
  assert.equal(route.requests, 1);

  await page.locator(".music-toggle").click();
  await waitForMusicStatus(page, "Playing · Loop on");
  state = await audioState(page);
  assert.equal(state.paused, false);
  await context.close();
});

test("blocked autoplay waits for a gesture and manual pause is retained", async () => {
  const restricted = await launchBrowser({ autoplayBlocked: true });
  try {
    const context = await restricted.newContext();
    const page = await context.newPage();
    await routeFixture(page);
    await openApp(page, server.url, { waitForKeys: false });
    await delay(1000);
    let state = await audioState(page);
    assert.equal(state.status, "Ready · press play");
    assert.equal(state.paused, true);
    assert.equal(state.action, "Play background music");

    await page.getByRole("button", { name: "7", exact: true }).click();
    await waitForMusicStatus(page, "Playing · Loop on");
    state = await audioState(page);
    assert.equal(state.paused, false);

    await page.locator(".music-toggle").click();
    await waitForMusicStatus(page, "Paused");
    await page.getByRole("button", { name: "8", exact: true }).click();
    await page.keyboard.type("2+2");
    await page.keyboard.press("Enter");
    await delay(300);
    state = await audioState(page);
    assert.equal(state.paused, true);
    assert.equal(state.status, "Paused");

    await page.locator(".music-toggle").click();
    await waitForMusicStatus(page, "Playing · Loop on");
    assert.equal((await audioState(page)).paused, false);
    await context.close();
  } finally {
    await restricted.close();
  }
});

test("invalid media shows unavailable state and retry requests the file again", async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  let requests = 0;
  await page.route(audioPattern, async route => {
    requests++;
    await fulfillFixture(route, Buffer.from("not a valid webm stream"));
  });
  await openApp(page, server.url);
  await waitForMusicStatus(page, "Audio unavailable · retry");
  let state = await audioState(page);
  assert.equal(state.paused, true);
  assert.equal(state.action, "Retry background music");
  assert.ok(state.errorCode >= 1, "media error should be reported by the audio element");

  await page.locator(".music-toggle").click();
  const deadline = Date.now() + 5000;
  while (requests < 2 && Date.now() < deadline) await delay(25);
  assert.ok(requests >= 2, "retry should request the audio file again");
  await delay(300);
  await waitForMusicStatus(page, "Audio unavailable · retry");
  state = await audioState(page);
  assert.equal(state.action, "Retry background music");
  assert.deepEqual(errors, []);
  await context.close();
});

test("download percentages stay out of the accessible status live region", async () => {
  let completed = false;
  const slowServer = await startStaticServer({
    slowAudio: { chunks: 5, delayMs: 70, onComplete: () => { completed = true; } },
  });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__liveStatusHistory = [];
      window.__visibleStatusHistory = [];
      const attach = () => {
        const live = document.querySelector(".music-info [role='status']");
        const visible = document.querySelector(".music-status");
        if (!live || !visible) return setTimeout(attach, 10);
        window.__liveStatusHistory.push(live.textContent);
        window.__visibleStatusHistory.push(visible.textContent);
        new MutationObserver(() => window.__liveStatusHistory.push(live.textContent))
          .observe(live, { childList: true, characterData: true, subtree: true });
        new MutationObserver(() => window.__visibleStatusHistory.push(visible.textContent))
          .observe(visible, { childList: true, characterData: true, subtree: true });
      };
      attach();
    });
    await openApp(page, slowServer.url);
    await waitForMusicStatus(page, "Playing · Loop on");
    assert.equal(completed, true);
    const { liveHistory, visibleHistory } = await page.evaluate(() => ({
      liveHistory: window.__liveStatusHistory,
      visibleHistory: window.__visibleStatusHistory,
    }));
    assert.ok(liveHistory.length >= 2, `expected status transitions, got ${JSON.stringify(liveHistory)}`);
    assert.ok(liveHistory.every(text => !/%/.test(text)), `percentage updates leaked into live region: ${liveHistory.join(" | ")}`);
    assert.ok(visibleHistory.some(text => /\d+%/.test(text)), `visible progress should still render: ${visibleHistory.join(" | ")}`);
    const visible = await audioState(page);
    assert.match(visible.visibleStatus, /Playing · Loop on/);
    await context.close();
  } finally {
    await slowServer.close();
  }
});
