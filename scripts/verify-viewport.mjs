import { chromium } from "playwright";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const output = process.env.QYX_EVIDENCE || "/tmp/qyx-viewport";
const base = process.env.QYX_BASE || "http://127.0.0.1:4180";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1366, height: 768 },
  reducedMotion: "reduce",
});
const errors = [],
  results = [];
page.on("pageerror", (error) => errors.push(error.message));
async function check(name, fn) {
  try {
    await fn();
    results.push({ name, status: "passed" });
  } catch (error) {
    results.push({ name, status: "failed", reason: error.message });
  }
}
await check(
  "viewport-fit desktop hero, real catalog totals, section navigation and search shortcut",
  async () => {
    await page.goto(base + "/#");
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator("#family-total").textContent(), "19");
    assert.equal(await page.locator("#project-total").textContent(), "63");
    const box = await page.locator(".hero-index").boundingBox();
    assert.ok(box.y + box.height <= 768 - 80, JSON.stringify(box));
    assert.equal(
      await page
        .locator(".section-navigation [aria-current]")
        .getAttribute("href"),
      "#overview",
    );
    assert.equal(
      await page.locator(".section-navigation a > span").evaluateAll((spans) =>
        spans.every((span) => {
          const range = document.createRange();
          range.selectNodeContents(span);
          return range.getClientRects().length === 1;
        }),
      ),
      true,
      "desktop section labels and numbers must not split across lines",
    );
    await page.screenshot({ path: output + "/desktop-10.png" });
    await page.locator('.section-navigation a[href="#ecosystem"]').click();
    await page.waitForFunction(
      () =>
        document.querySelector(".section-navigation [aria-current]")?.hash ===
        "#ecosystem",
    );
    assert.equal(
      await page
        .locator("#ecosystem")
        .evaluate((e) => document.activeElement === e),
      true,
    );
    await page.keyboard.press("/");
    assert.equal(
      await page
        .locator("#search")
        .evaluate((e) => document.activeElement === e),
      true,
    );
    await page.keyboard.type("pay/");
    assert.equal(await page.locator("#search").inputValue(), "pay/");
  },
);
await check(
  "mobile composition, no collisions/overflow, docking and keyboard clearances at six sizes",
  async () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [768, 1024],
      [1366, 768],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `overflow ${width}`,
      );
      if (await page.locator("#fullscreen-toggle").isVisible())
        assert.ok(
          await page.locator("#fullscreen-toggle").getAttribute("aria-label"),
        );
      const dock = await page.locator(".section-navigation").boundingBox();
      assert.ok(dock.x >= 0 && dock.x + dock.width <= width, `dock ${width}`);
      assert.equal(
        await page
          .locator(".sat-vault .sat-icon,.sat-social .sat-icon")
          .evaluateAll((es) =>
            es.every(
              (e) =>
                e.scrollHeight <= e.clientHeight &&
                e.scrollWidth <= e.clientWidth,
            ),
          ),
        true,
        `numeric label overflow ${width}`,
      );
      const boxes = await page.locator(".satellite").evaluateAll((es) =>
        es.map((e) => {
          const b = e.getBoundingClientRect();
          return { x: b.x, y: b.y, w: b.width, h: b.height };
        }),
      );
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i],
            b = boxes[j];
          assert.ok(
            a.x + a.w <= b.x ||
              b.x + b.w <= a.x ||
              a.y + a.h <= b.y ||
              b.y + b.h <= a.y,
            `satellite collision ${width}: ${i}/${j}`,
          );
        }
      await page.locator('.section-navigation a[href="#journey"]').click();
      await page.locator("#journey button").last().focus();
      const action = await page.locator("#journey button").last().boundingBox();
      assert.ok(
        action.y + action.height <= dock.y + 1,
        `focused action hidden by dock ${width}`,
      );
      await page.goto(base);
      if (width === 390) {
        await page.screenshot({ path: output + "/mobile-10.png" });
        const hero = await page.locator(".hero-index").boundingBox();
        assert.ok(
          hero.y + hero.height <= height - 70,
          `mobile composition ${JSON.stringify(hero)}`,
        );
      }
    }
  },
);
await check(
  "native fullscreen enter/exit, unsupported fallback and denied request feedback",
  async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto(base);
    if (await page.evaluate(() => document.fullscreenEnabled)) {
      await page.locator("#fullscreen-toggle").click();
      await page.waitForFunction(() => !!document.fullscreenElement);
      assert.equal(
        await page.locator("#fullscreen-toggle").getAttribute("aria-pressed"),
        "true",
      );
      await page.locator("#fullscreen-toggle").click();
      await page.waitForFunction(() => !document.fullscreenElement);
      assert.equal(
        await page.locator("#fullscreen-toggle").getAttribute("aria-pressed"),
        "false",
      );
      await page.evaluate(
        () =>
          (document.documentElement.requestFullscreen = async () => {
            throw Error("denied");
          }),
      );
      await page.locator("#fullscreen-toggle").click();
      assert.match(
        await page.locator("#viewport-status").textContent(),
        /unavailable/,
      );
    }
    const context = await browser.newContext();
    await context.addInitScript(() =>
      Object.defineProperty(document, "fullscreenEnabled", { value: false }),
    );
    const fallback = await context.newPage();
    await fallback.goto(base);
    assert.equal(
      await fallback.locator("#fullscreen-toggle").isVisible(),
      false,
    );
    await context.close();
  },
);
await check(
  "search shortcut respects modal, edition switching retains query/hash, menu closes for search",
  async () => {
    await page.goto(base);
    await page.locator("#jump-search").click();
    await page.locator("#search").fill("pay");
    await page.locator('#product-grid [data-product="pay"]').click();
    await page.keyboard.press("/");
    assert.equal(
      await page.locator("#product-dialog").evaluate((e) => e.open),
      true,
    );
    await page.locator("#product-dialog [data-open-appearance]").click();
    await page.locator('[name=edition][value="14"]').check();
    await page.locator("#search-shortcut").uncheck();
    await page.keyboard.press("Escape");
    assert.equal(new URL(page.url()).hash, "#product/pay");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#search").inputValue(), "pay");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base);
    await page.locator("#menu-toggle").click();
    await page.locator("#jump-search").click();
    assert.equal(
      await page.locator("#menu-toggle").getAttribute("aria-expanded"),
      "false",
    );
    assert.equal(
      await page
        .locator("#search")
        .evaluate((e) => document.activeElement === e),
      true,
    );
  },
);
await check(
  "light edition and reduced motion/transparency, all-edition contrast stays readable",
  async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    for (let i = 1; i <= 15; i++) {
      await page.goto(base + "/?edition=" + String(i).padStart(2, "0"));
      await page.evaluate(() => document.fonts.ready);
      assert.equal(
        await page
          .locator(".hero-glow")
          .evaluate((e) => getComputedStyle(e).animationName),
        "none",
      );
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const violations = await page.evaluate(
        async () =>
          (
            await axe.run(document, {
              runOnly: { type: "rule", values: ["color-contrast"] },
            })
          ).violations,
      );
      assert.deepEqual(
        violations.map((v) =>
          v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
        ),
        [],
        `edition ${i} contrast`,
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base + "/?edition=14");
    await page.screenshot({ path: output + "/mobile-14.png" });
    await page.locator("#menu-toggle").click();
    await page.locator("#main-nav [data-open-appearance]").click();
    await page.locator("#reduce-transparency").check();
    assert.equal(
      await page
        .locator(".section-navigation")
        .evaluate((e) => getComputedStyle(e).backdropFilter),
      "none",
    );
  },
);
await check(
  "200% text reflows dock at 320px; character shortcut can be disabled and stays disabled",
  async () => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(base);
    await page.evaluate(() => {
      const sizes = [...document.querySelectorAll("body *")].map((e) => [
        e,
        parseFloat(getComputedStyle(e).fontSize),
      ]);
      for (const [e, size] of sizes) e.style.fontSize = size * 2 + "px";
    });
    await page.waitForTimeout(100);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    assert.equal(
      await page.locator(".section-navigation a").evaluateAll((es) =>
        es.every((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
          );
        }),
      ),
      true,
    );
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto(base);
    await page.locator("#main-nav [data-open-appearance]").click();
    await page.locator("#search-shortcut").uncheck();
    await page.keyboard.press("Escape");
    await page.locator('.section-navigation a[href="#overview"]').focus();
    await page.keyboard.press("/");
    assert.equal(
      await page
        .locator("#search")
        .evaluate((e) => document.activeElement === e),
      false,
    );
    await page.reload();
    await page.locator("#main-nav [data-open-appearance]").click();
    assert.equal(await page.locator("#search-shortcut").isChecked(), false);
    await page.locator("#search-shortcut").check();
    await page.keyboard.press("Escape");
  },
);
await check("no uncaught errors", async () => assert.deepEqual(errors, []));
await writeFile(
  output + "/viewport-results.json",
  JSON.stringify(
    { source: "Local production build, Chromium", results, errors },
    null,
    2,
  ),
);
console.log(JSON.stringify(results, null, 2));
await browser.close();
if (results.some((r) => r.status === "failed")) process.exitCode = 1;
