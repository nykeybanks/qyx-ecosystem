import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { products, categories, filterProducts } from "../catalog.js";
import { products as originalProducts } from "../../src/catalog.js";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
test("standalone catalog preserves original destinations, including nulls", () => {
  assert.deepEqual(products, originalProducts);
  assert.equal(products.length, 19);
  assert.equal(products.flatMap((p) => p.projects).length, 63);
  for (const p of products) assert.ok(categories.includes(p.category));
  assert.equal(filterProducts(products, "Finance", "pay")[0].id, "pay");
});
test("local assets and source links exist, and section anchors resolve", () => {
  for (const [, path] of html.matchAll(
    /(?:src|href)="\/(assets\/[^"#]+|app.js|style.css)"/g,
  )) {
    assert.ok(existsSync(new URL("../" + path, import.meta.url)), path);
  }
  for (const [, id] of html.matchAll(/href="#([^"#]+)"/g)) {
    assert.ok(id === "disclosures" || html.includes(`id="${id}"`), id);
  }
});
test("brand font matches its original owner-supplied source", () => {
  const bytes = readFileSync(
    new URL("../assets/QYXTrademarkDisplay-Variable.woff2", import.meta.url),
  );
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    "92a48081c80b569d062329d53cd8bcc8556b44895de13e4ed284e69e7a90104d",
  );
});
test("page explicitly distinguishes regional vision from deployed coverage", () => {
  const text = html.replace(/\s+/g, " ");
  assert.match(text, /NOT LIVE NETWORK COVERAGE/);
  assert.match(text, /do not represent offices, customers/);
  assert.match(text, /No wallet, trading or payment operations/);
});

test("featured entries resolve to existing catalog families", () => {
  const ids = [...html.matchAll(/data-featured="([^"]+)"/g)].map(
    (match) => match[1],
  );
  assert.deepEqual(ids, ["qyxos", "ai", "pay"]);
  for (const id of ids)
    assert.ok(products.some((product) => product.id === id));
});
