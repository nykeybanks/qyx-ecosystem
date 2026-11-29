import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.QYX_BASE || "http://127.0.0.1:4180";
const browser = await chromium.launch();
const errors = [];
const results = [];

async function check(name, run) {
  try {
    await run();
    results.push({ name, status: "passed" });
  } catch (error) {
    results.push({ name, status: "failed", reason: error.message });
  }
}

async function activeSection(page, id) {
  await page.waitForFunction(
    (expected) =>
      document.querySelector(".section-navigation [aria-current]")?.hash ===
      `#${expected}`,
    id,
  );
}

function assertSearchVisible(page) {
  return page.locator("#search").evaluate((input) => {
    const rect = input.getBoundingClientRect();
    const dock = document.querySelector(".section-navigation").getBoundingClientRect();
    const header = document.querySelector(".site-header").getBoundingClientRect();
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      rect.top >= header.bottom &&
      rect.bottom <= dock.top &&
      rect.left >= 0 &&
      rect.right <= innerWidth
    );
  });
}

const page = await browser.newPage({
  viewport: { width: 1366, height: 768 },
  reducedMotion: "no-preference",
});
page.on("pageerror", (error) => errors.push(error.message));

await check("reading-position navigation tracks scroll both ways and preserves product hashes", async () => {
  await page.goto(base);
  await page.evaluate(() => history.replaceState(null, "", "#product/pay"));
  for (const id of ["spotlight", "ecosystem", "journey", "ecosystem", "overview"]) {
    await page.locator(`#${id}`).evaluate((section) =>
      section.scrollIntoView({ block: "start", behavior: "instant" }),
    );
    await activeSection(page, id);
    assert.equal(new URL(page.url()).hash, "#product/pay", `hash after ${id}`);
  }
});

await check("search button and slash shortcut reveal the input in phone landscape", async () => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(base);
  await page.locator("#jump-search").click();
  assert.equal(await page.locator("#search").evaluate((e) => document.activeElement === e), true);
  assert.equal(await assertSearchVisible(page), true, "search button should expose visible input");
  await page.locator("#overview").evaluate((section) =>
    section.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  await page.locator("#overview").focus({ preventScroll: true });
  await page.keyboard.press("/");
  assert.equal(await page.locator("#search").evaluate((e) => document.activeElement === e), true);
  assert.equal(await assertSearchVisible(page), true, "slash shortcut should expose visible input");
});

await check("ambient motion obeys OS preference, manual pause/resume and hero visibility", async () => {
  const context = await browser.newContext({ reducedMotion: "no-preference" });
  await context.addInitScript(() => localStorage.removeItem("qyx-motion"));
  const motionPage = await context.newPage();
  motionPage.on("pageerror", (error) => errors.push(error.message));
  await motionPage.goto(base);
  const glow = motionPage.locator(".hero-glow");
  const motion = motionPage.locator("#motion-toggle");
  const animationName = () => glow.evaluate((e) => getComputedStyle(e).animationName);

  assert.equal(await motionPage.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), false);
  assert.equal(await animationName(), "ambient-breathe");
  await motion.click();
  assert.equal(await motion.getAttribute("aria-pressed"), "true");
  assert.equal(await animationName(), "none");
  await motion.click();
  assert.equal(await motion.getAttribute("aria-pressed"), "false");
  assert.equal(await animationName(), "ambient-breathe");

  await motionPage.locator("#journey").evaluate((section) =>
    section.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  await motionPage.waitForFunction(() => document.documentElement.classList.contains("ambient-inactive"));
  assert.equal(await animationName(), "none", "offscreen hero should stop ambient animation");
  await motionPage.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await motionPage.waitForFunction(() => !document.documentElement.classList.contains("ambient-inactive"));
  assert.equal(await animationName(), "ambient-breathe", "visible hero should resume ambient animation");

  await motionPage.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await animationName(), "none");
  assert.equal(await motion.isDisabled(), true);
  await motionPage.emulateMedia({ reducedMotion: "no-preference" });
  assert.equal(await motion.isDisabled(), false);
  await context.close();
});

await check("fullscreen state synchronizes after non-button exit and denial is announced", async () => {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, value: true });
    document.documentElement.requestFullscreen = async () => {
      throw new Error("simulated permission denial");
    };
  });
  const deniedPage = await context.newPage();
  deniedPage.on("pageerror", (error) => errors.push(error.message));
  await deniedPage.goto(base);
  assert.equal(await deniedPage.locator("#fullscreen-toggle").isVisible(), true);
  await deniedPage.locator("#fullscreen-toggle").click();
  assert.match(await deniedPage.locator("#viewport-status").textContent(), /unavailable/i);
  assert.equal(await deniedPage.locator("#fullscreen-toggle").getAttribute("aria-pressed"), "false");
  await context.close();

  const fullPage = await browser.newPage();
  fullPage.on("pageerror", (error) => errors.push(error.message));
  await fullPage.goto(base);
  if (await fullPage.evaluate(() => document.fullscreenEnabled)) {
    const toggle = fullPage.locator("#fullscreen-toggle");
    await toggle.click();
    await fullPage.waitForFunction(() => !!document.fullscreenElement);
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    await fullPage.evaluate(() => document.exitFullscreen());
    await fullPage.waitForFunction(() => !document.fullscreenElement);
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    assert.equal(await toggle.getAttribute("aria-label"), "Fullscreen");
  }
  await fullPage.close();
});

await check("enlarged text keeps controls, dock and focused actions usable", async () => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(base);
  await page.evaluate(() => {
    for (const element of document.querySelectorAll("body *")) {
      const size = Number.parseFloat(getComputedStyle(element).fontSize);
      if (Number.isFinite(size) && size > 0) element.style.fontSize = `${size * 2}px`;
    }
  });
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "no horizontal page overflow");
  assert.equal(await page.locator("#jump-search").isVisible(), true);
  assert.equal(await page.locator(".section-navigation a").evaluateAll((links) => links.every((link) => {
    const rect = link.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
  })), true, "all dock links remain in viewport");
  await page.locator("#journey").evaluate((section) =>
    section.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  const lastAction = page.locator("#journey button").last();
  await lastAction.focus();
  const action = await lastAction.boundingBox();
  const dock = await page.locator(".section-navigation").boundingBox();
  assert.ok(action.y >= 0 && action.y + action.height <= dock.y + 1, "focused action clears enlarged dock");
});

await check("key landing and navigation controls remain visible at compact and landscape sizes", async () => {
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.goto(base);
    assert.equal(await page.locator("#jump-search").isVisible(), true, `search control ${width}x${height}`);
    assert.equal(await page.locator(".section-navigation a").count(), 4);
    assert.equal(await page.locator(".section-navigation").isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `horizontal overflow ${width}x${height}`);
    for (const selector of [".hero h1", ".hero-actions a", ".hero .universe"]) {
      const box = await page.locator(selector).first().boundingBox();
      assert.ok(box && box.width > 0 && box.height > 0, `${selector} missing at ${width}x${height}`);
      assert.ok(box.x >= 0 && box.x + box.width <= width, `${selector} horizontally clipped at ${width}x${height}`);
    }
  }
});

await check("all additional viewport checks complete without uncaught browser errors", async () => {
  assert.deepEqual(errors, []);
});

await browser.close();
console.log(JSON.stringify(results, null, 2));
if (results.some((result) => result.status === "failed")) process.exitCode = 1;
