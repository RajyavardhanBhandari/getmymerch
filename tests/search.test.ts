import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { CATEGORIES, PRODUCTS, categoryPath, getProduct, inSentence } from "../src/lib/catalog.ts";
import { CATEGORY_PAGES } from "../src/lib/categories.ts";
import { OCCASIONS, getOccasion, occasionPath } from "../src/lib/occasions.ts";
import { MAX_DIRECT_QTY, resolveOptions } from "../src/lib/pricing.ts";
import { HOME, OCCASION_INDEX, SHOP, listedPaths, mayList, productData, productInfo, productPicture } from "../src/lib/search.ts";

const PAGES = [
  HOME, SHOP, OCCASION_INDEX,
  ...CATEGORIES.map((c) => ({ ...CATEGORY_PAGES[c], path: categoryPath(c) })),
  ...OCCASIONS.map((o) => ({ ...o, path: occasionPath(o.slug) })),
  ...PRODUCTS.map(productInfo),
];

test("every page has its own title, description and address, short enough for a search result", () => {
  for (const key of ["title", "description", "path"] as const) assert.equal(new Set(PAGES.map((p) => p[key])).size, PAGES.length, key);
  for (const p of PAGES) {
    assert.ok(p.title.length <= 65, `${p.path} title is ${p.title.length}`);
    assert.ok(p.description.length >= 70 && p.description.length <= 170, `${p.path} description is ${p.description.length}`);
  }
});

test("the sitemap lists each of those pages once and nothing private", () => {
  const paths = listedPaths().map((p) => p.path);
  assert.deepEqual([...paths].sort(), PAGES.map((p) => p.path).sort());
  assert.ok(!paths.some((p) => /studio|cart|checkout|order/.test(p)));
});

test("Google may list the store only at a real address with real prices", () => {
  assert.equal(mayList("https://example.in", false), true);
  assert.equal(mayList("https://example.in", true), false);
  assert.equal(mayList("http://localhost:3000", false), false);
});

test("sample prices never reach Google, and real ones match one piece on the product page", () => {
  assert.equal(productData(PRODUCTS[0]!, true), null);
  for (const p of PRODUCTS) {
    assert.equal(resolveOptions(p).method.min, 1, `${p.slug} must be sold from one piece by default`);
    const data = productData(p, false)!;
    assert.match(data.offers.price, /^[1-9]\d*\.\d\d$/);
    assert.ok(!("aggregateRating" in data) && !("review" in data));
  }
  assert.equal(productData(getProduct("classic-t-shirt")!, false)!.offers.price, "469.00");
});

test("every product has its sharing picture", () => {
  for (const p of PRODUCTS) assert.ok(existsSync(`public${productPicture(p.slug)}`), `${p.slug}: run tools/search/pictures.py`);
});

test("occasion pages point at things that exist and share no text", () => {
  const seen = new Set<string>();
  for (const o of OCCASIONS) {
    assert.ok(o.products.length >= 3, o.slug);
    for (const { slug } of o.products) assert.ok(getProduct(slug), `${o.slug}: ${slug}`);
    for (const slug of o.related) assert.ok(slug !== o.slug && getOccasion(slug), `${o.slug}: ${slug}`);
    assert.ok(getProduct(o.products[0]!.slug)!.colours.some((c) => c.id === o.sample.colour), `${o.slug} colour`);
    assert.ok(o.quantities.every((n) => n <= MAX_DIRECT_QTY), o.slug);
    for (const text of [o.lead, ...o.advice.map((a) => a.text), ...o.questions.flatMap((x) => [x.q, x.a])]) {
      assert.ok(!seen.has(text), `${o.slug} repeats: ${text}`);
      seen.add(text);
    }
  }
});

test("product names read well inside a sentence", () => {
  assert.equal(inSentence("Classic T-shirt"), "classic T-shirt");
  assert.equal(inSentence("USB drive"), "USB drive");
  assert.equal(inSentence("ID card and lanyard"), "ID card and lanyard");
});
