import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const distDir = path.join(root, "dist");
export const fixturePath = path.join(root, "tests/fixtures/tone-1.2s.webm");
export const fixtureBuffer = readFileSync(fixturePath);
export const fixtureDurationSeconds = 1.208;
export const audioPattern = /\/audio\/blue-bird-80\.webm(?:\?.*)?$/;

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webm": "audio/webm",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
};

export function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  try {
    const bundled = chromium.executablePath();
    if (existsSync(bundled)) return bundled;
  } catch {
    // Fall through to the explicit error below.
  }
  throw new Error("No Chromium/Chrome executable found. Set CHROME_PATH to run the browser tests.");
}

export function launchBrowser({ autoplayBlocked = false } = {}) {
  const args = [
    autoplayBlocked
      ? "--autoplay-policy=document-user-activation-required"
      : "--autoplay-policy=no-user-gesture-required",
  ];
  return chromium.launch({
    executablePath: findBrowserExecutable(),
    headless: true,
    args,
    // Playwright injects its own permissive autoplay flag by default; remove it
    // so the blocked-autoplay scenario reflects a normal browser policy.
    ignoreDefaultArgs: ["--autoplay-policy=no-user-gesture-required"],
  });
}

export async function startStaticServer({ slowAudio } = {}) {
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
      const base = "/Sakura-Calc/";
      if (!pathname.startsWith(base)) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
      if (slowAudio && pathname === base + "audio/blue-bird-80.webm") {
        const body = slowAudio.body || fixtureBuffer;
        const chunkCount = slowAudio.chunks || 4;
        const chunkSize = Math.ceil(body.length / chunkCount);
        const chunkDelay = slowAudio.delayMs ?? 80;
        res.writeHead(200, {
          "Content-Type": "audio/webm",
          "Content-Length": body.length,
          "Cache-Control": "no-store",
        });
        res.flushHeaders?.();
        for (let offset = 0; offset < body.length; offset += chunkSize) {
          if (res.destroyed) return;
          res.write(body.subarray(offset, offset + chunkSize));
          if (offset + chunkSize < body.length) await new Promise(resolve => setTimeout(resolve, chunkDelay));
        }
        res.end();
        if (slowAudio.onComplete) slowAudio.onComplete();
        return;
      }
      const relative = pathname.slice(base.length) || "index.html";
      const filePath = path.resolve(distDir, relative);
      if (filePath !== distDir && !filePath.startsWith(distDir + path.sep)) {
        res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Forbidden");
        return;
      }
      const data = await readFile(filePath);
      res.writeHead(200, {
        "Content-Type": contentTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        "Content-Length": data.length,
        "Cache-Control": "no-store",
      });
      res.end(req.method === "HEAD" ? undefined : data);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}/Sakura-Calc/`,
    close: () => new Promise(resolve => server.close(resolve)),
  };
}

export async function stubExternalFonts(page) {
  await page.route(/fonts\.(?:googleapis|gstatic)\.com/, route =>
    route.fulfill({ status: 200, contentType: "text/css", body: "" }));
}

export async function fulfillFixture(route, body = fixtureBuffer) {
  await route.fulfill({
    status: 200,
    headers: {
      "Content-Type": "audio/webm",
      "Content-Length": String(body.length),
      "Cache-Control": "no-store",
    },
    body,
  });
}

export async function routeFixture(page, options = {}) {
  let requests = 0;
  const { delayMs = 0, fail = () => false, body = fixtureBuffer } = options;
  await page.route(audioPattern, async route => {
    requests++;
    if (fail(requests)) {
      await route.abort();
      return;
    }
    if (delayMs) await new Promise(resolve => setTimeout(resolve, delayMs));
    await fulfillFixture(route, body);
  });
  return { get requests() { return requests; } };
}

export async function waitForMusicStatus(page, fragment, timeout = 10000) {
  try {
    await page.waitForFunction(
      expected => document.querySelector(".music-info [role='status']")?.textContent?.includes(expected),
      fragment,
      { timeout, polling: 100 }
    );
  } catch (error) {
    const state = await audioState(page).catch(debugError => ({ debugError: String(debugError) }));
    throw new Error(`Timed out waiting for music status to include "${fragment}". State: ${JSON.stringify(state)}`, { cause: error });
  }
}

export async function ensureMusicPlaying(page, timeout = 10000) {
  try {
    await page.waitForFunction(() => {
      const text = document.querySelector(".music-info [role='status']")?.textContent || "";
      return ["Playing · Loop on", "Ready · press play", "Download failed · retry", "Audio unavailable · retry"]
        .some(status => text.includes(status));
    }, null, { timeout, polling: 100 });
  } catch (error) {
    const state = await audioState(page).catch(debugError => ({ debugError: String(debugError) }));
    throw new Error(`Music did not reach a playable state. State: ${JSON.stringify(state)}`, { cause: error });
  }
  let state = await audioState(page);
  if (state.status === "Playing · Loop on" && state.paused === false) return state;
  if (state.status === "Ready · press play") {
    // Some browsers/CI environments deny audible autoplay. Supplying a click
    // models a user pressing Play; blocked-autoplay behavior has its own test.
    await page.locator(".music-toggle").click();
    await waitForMusicStatus(page, "Playing · Loop on", timeout);
    state = await audioState(page);
    if (state.paused === false) return state;
  }
  throw new Error(`Music did not start playing. State: ${JSON.stringify(state)}`);
}

export async function audioState(page) {
  return page.evaluate(() => {
    const audio = document.querySelector("audio");
    const button = document.querySelector(".music-toggle");
    const visible = document.querySelector(".music-status");
    const live = document.querySelector(".music-info [role='status']");
    return {
      paused: audio?.paused ?? null,
      ended: audio?.ended ?? null,
      currentTime: audio?.currentTime ?? null,
      duration: audio?.duration ?? null,
      loop: audio?.loop ?? null,
      readyState: audio?.readyState ?? null,
      errorCode: audio?.error?.code ?? null,
      action: button?.getAttribute("aria-label") ?? null,
      visibleStatus: visible?.textContent ?? null,
      status: live?.textContent ?? null,
    };
  });
}

export async function readAudioCache(page, targetUrl) {
  return page.evaluate(async url => {
    if (typeof window.caches === "undefined" || !window.caches) {
      return { supported: false, entries: [] };
    }
    const entries = [];
    for (const name of await window.caches.keys()) {
      const cache = await window.caches.open(name);
      const match = await cache.match(url);
      if (match) {
        entries.push({
          name,
          size: (await match.blob()).size,
          contentType: match.headers.get("content-type"),
        });
      }
    }
    return { supported: true, entries };
  }, targetUrl);
}

export async function clearAudioCache(page) {
  await page.evaluate(async () => {
    if (typeof window.caches === "undefined" || !window.caches) return;
    for (const name of await window.caches.keys()) await window.caches.delete(name);
  });
}

export async function openApp(page, serverUrl, { stubFonts = true, waitForKeys = true } = {}) {
  if (stubFonts) await stubExternalFonts(page);
  await page.goto(serverUrl, { waitUntil: "domcontentloaded" });
  // Playwright's locator waits/evaluations can grant Chromium a user activation,
  // which would defeat autoplay-blocking tests. Those tests wait from Node instead.
  if (waitForKeys) await page.waitForSelector(".key");
}

export const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
