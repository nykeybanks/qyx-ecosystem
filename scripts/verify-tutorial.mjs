import { chromium } from "playwright";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const browser = await chromium.launch();
const base = process.env.QYX_BASE || "http://127.0.0.1:4181";
const output = "/tmp/qyx-tutorial-evidence";
await mkdir(output, { recursive: true });
const results = [];
async function test(name, fn) {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    reducedMotion: "reduce",
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await fn(page, context);
    assert.deepEqual(errors, [], "No uncaught page errors");
    results.push({ name, status: "passed" });
  } catch (e) {
    results.push({ name, status: "failed", reason: e.stack });
  } finally {
    await context.close();
  }
}
await test("nonmodal invitation, dismiss persistence and replay with native Escape/focus", async (p) => {
  await p.goto(base);
  await p.locator("#tutorial-prompt").waitFor({ state: "visible" });
  assert.equal(
    await p.evaluate(() => document.activeElement === document.body),
    true,
  );
  assert.equal(await p.evaluate(() => !!document.fullscreenElement), false);
  await p.screenshot({ path: output + "/desktop-invitation.png" });
  await p.locator("#tutorial-dismiss").click();
  await p.reload();
  await p.waitForTimeout(1700);
  assert.equal(await p.locator("#tutorial-prompt").isVisible(), false);
  await p.locator("#tutorial-replay").click();
  await p.keyboard.press("Escape");
  assert.equal(
    await p
      .locator("#tutorial-replay")
      .evaluate((e) => e === document.activeElement),
    true,
  );
});
await test("windowed guide, all steps, native modal focus, finish, no explorer state mutation", async (p) => {
  await p.goto(base + "/?edition=09&variant=dark#product/pay");
  await p.locator("#product-dialog").waitFor({ state: "visible" });
  await p.waitForTimeout(1700);
  assert.equal(await p.locator("#tutorial-prompt").isVisible(), false);
  await p.keyboard.press("Escape");
  await p.locator("#search").fill("pay");
  await p.locator("#tutorial-replay").click();
  assert.equal(await p.locator("#tutorial-previous").isDisabled(), true);
  assert.equal(
    await p.locator("#tutorial-dialog").evaluate((e) => e.matches(":modal")),
    true,
  );
  // Native dialog may allow Shift+Tab into browser chrome, but page controls
  // remain inert. Test ordinary forward navigation within its controls.
  await p.keyboard.press("Tab");
  assert.equal(
    await p
      .locator("#tutorial-dialog")
      .evaluate((e) => e.contains(document.activeElement)),
    true,
  );
  await p.locator("#tutorial-next").click();
  await p.locator("#tutorial-next").click();
  assert.match(await p.locator("#tutorial-progress").textContent(), /3 of 3/);
  await p.screenshot({ path: output + "/desktop-tour.png" });
  await p.locator("#tutorial-next").click();
  assert.equal(await p.locator("#tutorial-dialog").isVisible(), false);
  assert.equal(await p.locator("#search").inputValue(), "pay");
  assert.equal(await p.locator("html").getAttribute("data-edition"), "09");
});
await test("opt-in fullscreen, owned cleanup and existing fullscreen preserved", async (p) => {
  await p.goto(base);
  await p.locator("#tutorial-prompt").waitFor({ state: "visible" });
  await p.locator("#tutorial-start").click();
  await p.waitForFunction(() => !!document.fullscreenElement);
  await p.waitForTimeout(100);
  if (await p.locator("#tutorial-dialog").isVisible())
    assert.equal(
      await p.locator("#tutorial-next").evaluate((e) => {
        const r = e.getBoundingClientRect();
        return e.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      }),
      true,
      "Tutorial must render above fullscreen root",
    );
  assert.equal(await p.locator("#tutorial-dialog").isVisible(), true);
  await p.locator("#tutorial-close").click();
  await p.waitForFunction(() => !document.fullscreenElement);
  await p.locator("#fullscreen-toggle").click();
  await p.waitForFunction(() => !!document.fullscreenElement);
  await p.waitForTimeout(100);
  if (await p.locator("#tutorial-dialog").isVisible())
    assert.equal(
      await p.locator("#tutorial-next").evaluate((e) => {
        const r = e.getBoundingClientRect();
        return e.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      }),
      true,
      "Tutorial must render above fullscreen root",
    );
  await p.locator("#tutorial-replay").click();
  await p.locator("#tutorial-close").click();
  assert.equal(await p.evaluate(() => !!document.fullscreenElement), true);
});
await test("denied fullscreen, unsupported capability and blocked storage still usable", async (p, c) => {
  await c.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("blocked");
      },
    });
    Element.prototype.requestFullscreen = () => Promise.reject(Error("denied"));
  });
  await p.goto(base);
  await p.locator("#tutorial-prompt").waitFor({ state: "visible" });
  await p.locator("#tutorial-start").click();
  await p.waitForFunction(() =>
    document
      .querySelector("#tutorial-fullscreen-status")
      .textContent.includes("unavailable"),
  );
  await p.locator("#tutorial-close").click();
  await c.addInitScript(() =>
    Object.defineProperty(document, "fullscreenEnabled", { get: () => false }),
  );
  await p.goto(base);
  await p.locator("#tutorial-replay").click();
  assert.equal(await p.locator("#tutorial-fullscreen").isVisible(), false);
  await p.locator("#tutorial-next").click();
  assert.match(await p.locator("#tutorial-progress").textContent(), /2 of 3/);
});
await test("invitation never interrupts typing or modals; reduced motion and pause cancel entrance", async (p) => {
  await p.goto(base);
  await p.locator("#search").fill("pay");
  await p.waitForTimeout(1700);
  assert.equal(await p.locator("#tutorial-prompt").isVisible(), false);
  await p.goto(base);
  await p.locator("#tutorial-prompt").waitFor({ state: "visible" });
  assert.equal(
    await p
      .locator("#tutorial-prompt")
      .evaluate((e) => getComputedStyle(e).animationName),
    "none",
  );
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.evaluate(() => localStorage.setItem("qyx-motion", "paused"));
  await p.reload();
  await p.locator("#tutorial-prompt").waitFor({ state: "visible" });
  assert.equal(
    await p
      .locator("#tutorial-prompt")
      .evaluate((e) => getComputedStyle(e).animationName),
    "none",
  );
});
await test("responsive popup/dialog, touch actions and rendered contrast", async (p) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.goto(base);
    await p.evaluate(() =>
      localStorage.removeItem("qyx-ecosystem:tutorial:v1"),
    );
    await p.reload();
    await p.locator("#tutorial-prompt").waitFor({ state: "visible" });
    const b = await p.locator("#tutorial-prompt").boundingBox();
    assert.ok(
      b.x >= 0 &&
        b.y >= 0 &&
        b.x + b.width <= width &&
        b.y + b.height <= height,
    );
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    if (width === 390)
      await p.screenshot({ path: output + "/mobile-invitation.png" });
    await p.locator("#tutorial-windowed").click();
    assert.equal(await p.evaluate(() => !!document.fullscreenElement), false);
    const d = await p.locator("#tutorial-dialog").boundingBox();
    assert.ok(d.x >= 0 && d.y >= 0 && d.y + d.height <= height);
    await p.locator("#tutorial-next").scrollIntoViewIfNeeded();
    assert.equal(await p.locator("#tutorial-next").isVisible(), true);
    if (width === 390)
      await p.screenshot({ path: output + "/mobile-tour.png" });
    await p.keyboard.press("Escape");
  }
  for (const edition of ["02", "09", "10", "14"]) {
    await p.goto(base + "/?edition=" + edition);
    await p.locator("#tutorial-replay").click();
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const violations = await p.evaluate(
      async () =>
        (
          await axe.run(document.querySelector("#tutorial-dialog"), {
            runOnly: {
              type: "rule",
              values: ["color-contrast", "aria-dialog-name", "button-name"],
            },
          })
        ).violations,
    );
    assert.deepEqual(
      violations.map((v) => v.id),
      [],
    );
  }
});
await writeFile(output + "/results.json", JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
await browser.close();
if (results.some((r) => r.status === "failed")) process.exitCode = 1;
