import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  delay,
  distDir,
  ensureMusicPlaying,
  launchBrowser,
  openApp,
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

async function newAppPage(context) {
  const page = await context.newPage();
  await routeFixture(page);
  await openApp(page, server.url);
  return page;
}

const resultText = page => page.locator(".result > span").textContent();
const expressionText = page => page.locator(".expression").textContent();

test("desktop and mobile pages load without console errors and expose accessible controls", async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 761, isMobile: viewport.width < 761 });
    const page = await context.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    const failedResponses = [];
    page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("response", response => { if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.url()}`); });
    await routeFixture(page);
    await openApp(page, server.url);
    await ensureMusicPlaying(page);
    await delay(150);

    assert.deepEqual(consoleErrors, [], `console errors at ${viewport.width}px`);
    assert.deepEqual(pageErrors, [], `page errors at ${viewport.width}px`);
    assert.deepEqual(failedResponses, [], `failed responses at ${viewport.width}px`);

    const favicon = await context.request.get(new URL("favicon.svg", server.url).href);
    assert.equal(favicon.status(), 200);
    assert.match(favicon.headers()["content-type"], /image\/svg\+xml/);
    assert.equal(await page.locator('link[rel="icon"]').getAttribute("href"), "/Sakura-Calc/favicon.svg");

    const result = page.locator(".result");
    assert.equal(await result.getAttribute("role"), "status");
    assert.equal(await result.getAttribute("aria-live"), "polite");
    assert.equal(await result.getAttribute("aria-atomic"), "true");
    assert.equal(await page.locator(".screen-mark").getAttribute("aria-hidden"), "true");
    assert.equal(await page.locator(".theme-picker").getAttribute("role"), "group");
    assert.equal(await page.locator(".theme-picker").getAttribute("aria-label"), "Choose calculator theme");
    assert.equal(await page.locator(".music-status-line").getAttribute("aria-hidden"), "true");
    assert.equal(await page.locator(".music-info [role='status']").textContent(), "Playing · Loop on");

    for (const [name, symbol] of [
      ["Percent", "%"], ["Divide", "÷"], ["Multiply", "×"], ["Subtract", "−"],
      ["Add", "+"], ["Decimal point", "."], ["Calculate", "="], ["Backspace", "⌫"], ["Clear all", "AC"],
    ]) {
      const button = page.getByRole("button", { name, exact: true });
      assert.equal(await button.count(), 1, `missing accessible button ${name}`);
      assert.equal(await button.textContent(), symbol);
    }
    assert.equal(await page.getByRole("group", { name: "Calculator display" }).count(), 1);
    await context.close();
  }
});

test("mobile and compact desktop layouts keep keypad aligned without horizontal overflow", async () => {
  const viewports = [
    { width: 320, height: 568, mobile: true },
    { width: 390, height: 844, mobile: true },
    { width: 768, height: 1024, mobile: false },
    { width: 1366, height: 500, mobile: false, compact: true },
    { width: 1440, height: 900, mobile: false },
  ];
  for (const { width, height, mobile, compact } of viewports) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: Boolean(mobile),
      isMobile: Boolean(mobile),
    });
    const page = await newAppPage(context);
    await page.evaluate(() => document.activeElement?.blur());
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Escape");
      await page.keyboard.type("123456789*987654321");
      await page.keyboard.press("Enter");
    }
    await page.keyboard.press("Escape");
    await page.keyboard.type("123456789*987654321");

    const metrics = await page.evaluate(() => {
      const rect = element => {
        const box = element.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
      };
      const keyRects = [...document.querySelectorAll(".key")].map(rect);
      const widths = keyRects.map(item => item.width);
      const heights = keyRects.map(item => item.height);
      const columns = [0, 1, 2, 3].map(column =>
        keyRects.filter((_, index) => index % 4 === column).map(item => item.left));
      const rows = [0, 1, 2, 3, 4].map(row =>
        keyRects.slice(row * 4, row * 4 + 4).map(item => item.top));
      const spread = values => Math.max(...values) - Math.min(...values);
      const music = document.querySelector(".music-player");
      const historyList = document.querySelector(".history-list");
      const result = document.querySelector(".result");
      return {
        compact: matchMedia("(min-width: 761px) and (min-height: 500px) and (max-height: 820px)").matches,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        scrollHeight: document.documentElement.scrollHeight,
        clientHeight: document.documentElement.clientHeight,
        keyCount: keyRects.length,
        keyWidthSpread: spread(widths),
        keyHeightSpread: spread(heights),
        columnSpread: Math.max(...columns.map(spread)),
        rowSpread: Math.max(...rows.map(spread)),
        keysFitHorizontally: keyRects.every(item => item.left >= -0.5 && item.right <= window.innerWidth + 0.5),
        keysFitViewport: keyRects.every(item => item.top >= -0.5 && item.bottom <= window.innerHeight + 0.5),
        musicFits: music.scrollWidth <= music.clientWidth + 1 && rect(music).right <= window.innerWidth + 0.5,
        historyItems: document.querySelectorAll(".history-item").length,
        historyScrolls: historyList.scrollHeight > historyList.clientHeight &&
          getComputedStyle(historyList).overflowY === "auto",
        resultFits: rect(result).left >= -0.5 && rect(result).right <= window.innerWidth + 0.5,
      };
    });

    const label = `${width}x${height}`;
    assert.equal(metrics.compact, Boolean(compact), `compact media query at ${label}`);
    assert.ok(metrics.scrollWidth <= metrics.clientWidth, `horizontal overflow at ${label}: ${metrics.scrollWidth} > ${metrics.clientWidth}`);
    assert.equal(metrics.keyCount, 20, `key count at ${label}`);
    assert.ok(metrics.keyWidthSpread <= 1, `key widths differ at ${label}: ${metrics.keyWidthSpread}`);
    assert.ok(metrics.keyHeightSpread <= 1, `key heights differ at ${label}: ${metrics.keyHeightSpread}`);
    assert.ok(metrics.columnSpread <= 0.6, `key columns misaligned at ${label}: ${metrics.columnSpread}`);
    assert.ok(metrics.rowSpread <= 0.6, `key rows misaligned at ${label}: ${metrics.rowSpread}`);
    assert.ok(metrics.keysFitHorizontally, `keypad clipped horizontally at ${label}`);
    assert.ok(metrics.musicFits, `music player clipped at ${label}`);
    assert.equal(metrics.historyItems, 8, `history items at ${label}`);
    assert.ok(metrics.historyScrolls, `history should scroll internally at ${label}`);
    assert.ok(metrics.resultFits, `result clipped at ${label}`);
    if (compact) {
      assert.ok(metrics.scrollHeight <= metrics.clientHeight + 1, `compact page should not scroll at ${label}: ${metrics.scrollHeight} > ${metrics.clientHeight}`);
      assert.ok(metrics.keysFitViewport, `compact keypad should fit the viewport at ${label}`);
    }
    await context.close();
  }
});

test("calculator input remains reliable after clicking controls, using history and focusing the volume slider", async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await newAppPage(context);
  await ensureMusicPlaying(page);

  // Pointer-clicked keypad key must not re-trigger on Enter after typing.
  await page.getByRole("button", { name: "7", exact: true }).click();
  await page.keyboard.type("8");
  await page.keyboard.press("Enter");
  assert.equal(await resultText(page), "78");
  assert.equal(await expressionText(page), "78 =");

  // Theme button clicked with pointer must not capture Enter.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Sunset flame" }).click();
  assert.equal(await page.evaluate(() => document.body.dataset.theme), "sunset");
  await page.keyboard.type("1+2");
  await page.keyboard.press("Enter");
  assert.equal(await resultText(page), "3");
  assert.equal(await expressionText(page), "1 + 2 =");
  assert.equal(await page.evaluate(() => document.body.dataset.theme), "sunset");

  // Paused music button focused by pointer must not capture Enter or resume music.
  await page.keyboard.press("Escape");
  await page.locator(".music-toggle").click();
  await waitForMusicStatus(page, "Paused");
  await page.keyboard.type("3*4");
  await page.keyboard.press("Enter");
  assert.equal(await resultText(page), "12");
  assert.equal(await expressionText(page), "3 × 4 =");
  await delay(200);
  assert.equal(await page.evaluate(() => document.querySelector("audio").paused), true);
  assert.equal(await page.locator(".music-info [role='status']").textContent(), "Paused");

  // Restoring history with a pointer click followed by keyboard arithmetic.
  await page.locator(".history-item").first().click();
  assert.equal(await resultText(page), "12");
  await page.keyboard.type("+1");
  await page.keyboard.press("Enter");
  assert.equal(await resultText(page), "13");
  assert.equal(await expressionText(page), "12 + 1 =");

  // Clicking the volume slider must not disable calculator keyboard shortcuts.
  const slider = page.locator(".music-volume input");
  const box = await slider.boundingBox();
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height / 2);
  assert.equal(await page.evaluate(() => document.activeElement?.type), "range");
  const volumeBefore = Number(await slider.inputValue());
  await page.keyboard.press("ArrowRight");
  assert.equal(Number(await slider.inputValue()), volumeBefore + 1, "arrow keys should still adjust a focused volume slider");
  await page.keyboard.type("5+5");
  await page.keyboard.press("Enter");
  assert.equal(await resultText(page), "10");
  assert.equal(await expressionText(page), "5 + 5 =");

  // Keyboard-focused controls keep native Space/Enter activation.
  await page.keyboard.press("Escape");
  const ocean = page.getByRole("button", { name: "Ocean spirit" });
  await ocean.focus();
  await page.keyboard.press("Space");
  assert.equal(await page.evaluate(() => document.body.dataset.theme), "ocean");
  const sunset = page.getByRole("button", { name: "Sunset flame" });
  await sunset.focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.body.dataset.theme), "sunset");
  await page.getByRole("button", { name: "7", exact: true }).focus();
  await page.keyboard.press("Enter");
  assert.equal(await resultText(page), "7");

  await context.close();
});

test("chained results keep full precision while the display stays readable", async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await newAppPage(context);
  await page.keyboard.type("1/3");
  await page.keyboard.press("Enter");
  assert.equal(await resultText(page), "0.333333333333");
  assert.equal(await expressionText(page), "1 ÷ 3 =");

  await page.keyboard.type("*3");
  await page.keyboard.press("Enter");
  assert.equal(await resultText(page), "1");
  assert.equal(await expressionText(page), "0.333333333333 × 3 =");

  await page.locator(".history-item").nth(1).click();
  await page.keyboard.type("*3");
  await page.keyboard.press("Enter");
  assert.equal(await resultText(page), "1");
  await context.close();
});

test("theme changes reuse the live petal canvas", async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await newAppPage(context);
  await page.evaluate(() => {
    document.querySelector("canvas[data-sakura-rain]").dataset.canvasIdentity = "original";
  });
  await page.getByRole("button", { name: "Ocean spirit" }).click();
  await delay(250);
  const state = await page.evaluate(() => {
    const canvases = document.querySelectorAll("canvas[data-sakura-rain]");
    return {
      count: canvases.length,
      reused: canvases[0]?.dataset.canvasIdentity === "original",
      theme: document.body.dataset.theme,
    };
  });
  assert.equal(state.theme, "ocean");
  assert.equal(state.count, 1);
  assert.equal(state.reused, true, "theme switch should recolor the existing sakura-rain instance");
  await context.close();
});

test("reduced-motion preference stops petals and decorative animations", async () => {
  const sample = async reducedMotion => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion });
    const page = await newAppPage(context);
    await delay(500);
    const metrics = await page.evaluate(() => {
      const canvas = document.querySelector("canvas[data-sakura-rain]");
      const ctx = canvas.getContext("2d");
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let visiblePixels = 0;
      for (let index = 3; index < pixels.length; index += 4) {
        if (pixels[index] !== 0) visiblePixels++;
      }
      return {
        canvasPresent: Boolean(canvas),
        visiblePixels,
        moonDuration: parseFloat(getComputedStyle(document.querySelector(".moon")).animationDuration),
        starDuration: parseFloat(getComputedStyle(document.querySelector(".star")).animationDuration),
      };
    });
    await context.close();
    return metrics;
  };

  const normal = await sample("no-preference");
  assert.equal(normal.canvasPresent, true);
  assert.ok(normal.visiblePixels > 0, "petals should render with normal motion");
  assert.ok(normal.moonDuration > 1, "moon animation should run with normal motion");

  const reduced = await sample("reduce");
  assert.equal(reduced.canvasPresent, true);
  assert.equal(reduced.visiblePixels, 0, "petals should be hidden with reduced motion");
  assert.ok(reduced.moonDuration <= 0.001, `moon animation should be suppressed: ${reduced.moonDuration}`);
  assert.ok(reduced.starDuration <= 0.001, `star animation should be suppressed: ${reduced.starDuration}`);
});
