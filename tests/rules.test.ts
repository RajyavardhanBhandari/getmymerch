import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { addToCart, priceCart, type CartLine } from "../src/lib/cart.ts";
import { SAMPLES } from "../src/lib/samples.ts";
import { PRODUCTS, getProduct, sidesOf } from "../src/lib/catalog.ts";
import {
  EMPTY_DESIGN, arcOf, artToLayer, boundsOf, designKey, fitLayers, inkFor, keepInside, placeAt, printSizes, qualityOf,
  type Artwork, type Design, type Layer,
} from "../src/lib/design.ts";
import { METHODS } from "../src/lib/price-list.ts";
import { nextBreak, priceBands, unitPrice, type Options } from "../src/lib/pricing.ts";
import { progressOf } from "../src/lib/motion.ts";
import { reviewsToShow } from "../src/lib/reviews.ts";
import { fromOlder, toSave } from "../src/lib/saved.ts";
import { TURN_FRAMES, frameAt, loadOrder } from "../src/lib/turn.ts";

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

test("print areas fit on the product picture", () => {
  for (const p of PRODUCTS)
    for (const side of sidesOf(p)) {
      const a = p.areas[side]!;
      const half = (a.w * a.scale) / 2;
      assert.ok(a.cx - half > 80 && a.cx + half < 920 && a.top > 100 && a.top + a.h * a.scale < 930, `${p.slug} ${side}`);
    }
});

test("every product has its pictures", () => {
  for (const p of PRODUCTS)
    for (const side of sidesOf(p))
      for (const file of ["mask", "mask-sm", "shade", "shade-sm", "shadow"])
        assert.ok(existsSync(`public/products/${p.kind}-${side}-${file}.webp`), `${p.kind}-${side}-${file}`);
});

test("a design keeps its shape and fits when it moves to any product", () => {
  const group: Layer[] = [
    { ...oneSide.front[0]!, id: "1", x: 60, y: 60, w: 100, h: 40, rotation: 0 },
    { ...oneSide.front[0]!, id: "2", x: 160, y: 140, w: 60, h: 60, rotation: 45 },
  ];
  for (const p of PRODUCTS)
    for (const side of sidesOf(p)) {
      const area = p.areas[side]!;
      const moved = fitLayers(group, area);
      assert.ok(Math.abs(moved[0]!.w / moved[1]!.w - 100 / 60) < 0.001);
      for (const l of moved) {
        const b = boundsOf(l);
        assert.ok(l.x - b.w / 2 > -0.01 && l.x + b.w / 2 < area.w + 0.01 && l.y - b.h / 2 > -0.01 && l.y + b.h / 2 < area.h + 0.01, p.slug);
      }
    }
});

test("curved text gets a box that grows taller as it bends", () => {
  const flat = arcOf(6, 20);
  const bent = arcOf(6, 160);
  assert.ok(flat.h < bent.h && flat.w > bent.w);
  assert.ok(Math.abs(arcOf(6, -160).w - bent.w) < 1.5);
});

test("lines with a name on each piece stay separate in the cart", () => {
  const names = { layerId: "a", rows: [{ name: "Kavya", size: "M" }] };
  const cart = addToCart([line({ sizes: { M: 2 } })], line({ id: "9", sizes: { M: 1 }, names }));
  assert.equal(cart.length, 2);
  assert.equal(priceCart(cart).pieces, 3);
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

test("sample reviews need the preview switch, and real ones replace them", () => {
  assert.equal(reviewsToShow([], false).list.length, 0);
  const preview = reviewsToShow([], true);
  assert.ok(preview.sample && preview.list.length > 0);
  for (const r of preview.list) assert.ok(r.words.startsWith("Sample card.") && r.name === "Customer name");
  const real = [{ words: "Good.", name: "A", about: "B" }];
  assert.deepEqual(reviewsToShow(real, true), { list: real, sample: false });
});

test("the turning T-shirt loads a coarse turn first and always finds the nearest frame", () => {
  const order = loadOrder(TURN_FRAMES);
  assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: TURN_FRAMES }, (_, i) => i));
  assert.deepEqual(order.slice(0, 5), [0, 8, 16, 24, 32]);
  const first = new Set(order.slice(0, 5));
  assert.equal(frameAt(0.21, (i) => first.has(i)), 8);
  assert.equal(frameAt(-0.01, () => true), 0);
  assert.equal(frameAt(1.5, () => true), TURN_FRAMES / 2);
  assert.equal(frameAt(0, () => false), -1);
});

test("scroll progress runs from 0 to 1", () => {
  assert.equal(progressOf("leave", 100, 600, 800, 0), 0);
  assert.equal(progressOf("leave", -600, 600, 800, 700), 1);
  assert.equal(progressOf("pin", -1200, 2000, 800), 1);
  assert.equal(progressOf(undefined, 800, 400, 800), 0);
  assert.equal(progressOf(undefined, -400, 400, 800), 1);
});

test("artwork shown on every product lasts one visit, but saved designs and the cart keep theirs", () => {
  const image = (id: string): Layer => ({ id: `l-${id}`, type: "image", artworkId: id, x: 0, y: 0, w: 50, h: 50, rotation: 0, removeBg: false });
  const file = (id: string): Artwork => ({ id, name: id, src: "", w: 500, h: 500, vector: false });
  const words = oneSide.front[0]!;
  const state = {
    art: { type: "image" as const, artworkId: "shop", removeBg: false, aspect: 1 },
    artworks: { shop: file("shop"), studio: file("studio"), cart: file("cart") },
    designs: { [tee.slug]: { ...EMPTY_DESIGN, front: [image("studio"), words] } },
    cart: [line({ design: { ...EMPTY_DESIGN, front: [image("cart")] } })],
  };
  const kept = toSave(state);
  assert.ok(!("art" in kept));
  assert.deepEqual(Object.keys(kept.artworks).sort(), ["cart", "studio"]);
  const cleaned = fromOlder(state);
  assert.ok(!("art" in cleaned));
  assert.deepEqual(cleaned.designs[tee.slug]!.front, [words]);
  assert.deepEqual(Object.keys(cleaned.artworks), ["cart"]);
  assert.equal(cleaned.cart[0]!.design.front.length, 1);
});

test("every product has sample words in a colour it is sold in", () => {
  for (const p of PRODUCTS) assert.ok(p.colours.some((c) => c.id === SAMPLES[p.slug]?.colour), p.slug);
});
