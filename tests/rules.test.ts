import assert from "node:assert/strict";
import { test } from "node:test";
import { addToCart, priceCart, type CartLine } from "../src/lib/cart.ts";
import { PRODUCTS, getProduct, sidesOf } from "../src/lib/catalog.ts";
import {
  EMPTY_DESIGN, artToLayer, boundsOf, designKey, inkFor, keepInside, placeAt, printSizes, qualityOf,
  type Artwork, type Design,
} from "../src/lib/design.ts";
import { METHODS } from "../src/lib/price-list.ts";
import { nextBreak, priceBands, unitPrice, type Options } from "../src/lib/pricing.ts";

const tee = getProduct("classic-t-shirt")!;
const art = { type: "text", text: "Hi", font: "space", color: "auto", aspect: 2 } as const;
const oneSide: Design = { ...EMPTY_DESIGN, front: [artToLayer(art, tee.areas.front!)] };
const everyday = { quality: "180", method: "dtf" } as const;
const line = (over: Partial<CartLine>): CartLine => ({
  id: "1", slug: tee.slug, colour: "white", options: everyday, key: designKey(tee, oneSide, everyday), design: oneSide,
  sizes: { M: 1 }, confirmedAt: "2026-12-30", ...over,
});

test("one piece costs garment plus print, and drops exactly at each break", () => {
  assert.deepEqual(unitPrice(tee, everyday, 1), { garment: 34900, print: 12000, unit: 46900 });
  assert.equal(unitPrice(tee, everyday, 9).unit, 39400);
  assert.equal(unitPrice(tee, everyday, 10).unit, 33400);
  assert.equal(unitPrice(tee, everyday, 10, ["small", "large"]).unit, 46400);
  assert.deepEqual(nextBreak(tee, everyday, 8), { add: 2, saving: 6000 });
  assert.equal(nextBreak(tee, everyday, 50), null);
});

test("quality and print method both change the price", () => {
  const at = (o: Partial<Options>) => unitPrice(tee, { ...everyday, ...o }, 10).unit;
  assert.ok(at({ quality: "160" }) < at({}) && at({}) < at({ quality: "240" }));
  assert.equal(at({ method: "embroidery" }) - at({}), 7500);
});

test("every price row falls with quantity and rises with quality", () => {
  for (const p of PRODUCTS) {
    p.qualities.forEach((x, i) =>
      x.garment.forEach((n, c) => {
        assert.ok(c === 0 || n < x.garment[c - 1]!, `${p.slug} ${x.id}`);
        assert.ok(i === 0 || n > p.qualities[i - 1]!.garment[c]!, `${p.slug} ${x.id}`);
      }),
    );
    for (const m of p.methods)
      for (const size of ["small", "large"] as const)
        METHODS[m].perSide[size].forEach((n, c, row) => {
          assert.ok(c === 0 || n <= row[c - 1]!, m);
          assert.ok(n >= METHODS[m].perSide.small[c]!, m);
        });
  }
});

test("print size comes from the box around everything on a side", () => {
  const at = (w: number, h: number): Design => ({ ...EMPTY_DESIGN, front: [{ ...oneSide.front[0]!, w, h, rotation: 0 }] });
  assert.deepEqual(printSizes(at(100, 100)), ["small"]);
  assert.deepEqual(printSizes(at(200, 100)), ["large"]);
  assert.deepEqual(printSizes({ front: at(50, 50).front, back: at(280, 300).front }), ["small", "large"]);
  assert.deepEqual(printSizes(EMPTY_DESIGN), []);
});

test("screen print is only priced from its minimum", () => {
  const screen = { quality: "180", method: "screen" } as const;
  assert.deepEqual(priceBands(tee, screen).map((b) => b.from), [25, 50]);
  assert.equal(unitPrice(tee, screen, 3).unit, unitPrice(tee, screen, 25).unit);
});

test("colours of one design share a quantity price; other designs do not", () => {
  const other: Design = { ...EMPTY_DESIGN, back: oneSide.front };
  const cart = [
    line({ sizes: { M: 6 } }),
    line({ id: "2", colour: "black", sizes: { L: 4 } }),
    line({ id: "3", key: designKey(tee, other, everyday), design: other, sizes: { M: 1 } }),
  ];
  const priced = priceCart(cart);
  assert.deepEqual(priced.lines.map((l) => l.unit), [38900, 38900, 54900]);
  assert.equal(priced.total, 10 * 38900 + 54900);
});

test("adding the same design and colour merges sizes", () => {
  const cart = addToCart([line({ sizes: { M: 2 } })], line({ id: "9", sizes: { M: 1, L: 3 } }));
  assert.equal(cart.length, 1);
  assert.deepEqual(cart[0]!.sizes, { M: 3, L: 3 });
});

test("design key ignores layer ids but not placement", () => {
  const again: Design = { ...oneSide, front: [{ ...oneSide.front[0]!, id: "x" }] };
  const moved: Design = { ...oneSide, front: [{ ...oneSide.front[0]!, x: 100 }] };
  assert.equal(designKey(tee, again, everyday), designKey(tee, oneSide, everyday));
  assert.notEqual(designKey(tee, moved, everyday), designKey(tee, oneSide, everyday));
});

test("artwork always stays inside the print area", () => {
  for (const p of PRODUCTS)
    for (const side of sidesOf(p)) {
      const area = p.areas[side]!;
      for (const aspect of [0.2, 1, 8])
        for (const rotation of [0, 30, 45, 90])
          for (const preset of ["chest", "centre", "full"] as const) {
            const l = keepInside({ id: "a", ...placeAt(area, aspect, preset), rotation }, area);
            const b = boundsOf(l);
            assert.ok(l.x - b.w / 2 > -0.01 && l.x + b.w / 2 < area.w + 0.01, `${p.slug} ${side} ${preset}`);
            assert.ok(l.y - b.h / 2 > -0.01 && l.y + b.h / 2 < area.h + 0.01, `${p.slug} ${side} ${preset}`);
          }
    }
});

test("print areas fit on the garment drawing", () => {
  for (const p of PRODUCTS)
    for (const side of sidesOf(p)) {
      const a = p.areas[side]!;
      assert.ok(a.cx - (a.w * a.scale) / 2 > 230 && a.cx + (a.w * a.scale) / 2 < 770, p.slug);
    }
});

test("print quality follows real resolution", () => {
  const file: Artwork = { id: "a", name: "a.png", src: "", w: 1000, h: 1000, vector: false };
  const at = (w: number) => qualityOf({ id: "l", x: 0, y: 0, w, h: w, rotation: 0 }, file);
  assert.equal(at(100), "great");
  assert.equal(at(200), "soft");
  assert.equal(at(300), "low");
});

test("automatic ink contrasts with every garment colour", () => {
  assert.equal(inkFor("#FAFAFA"), "#111111");
  assert.equal(inkFor("#1B1B1D"), "#FFFFFF");
  assert.equal(inkFor("#FF6B35"), "#111111");
});
