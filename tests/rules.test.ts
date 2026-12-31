import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { addToCart, priceCart, type CartLine } from "../src/lib/cart.ts";
import { SAMPLES } from "../src/lib/samples.ts";
import { PRODUCTS, getProduct, sidesOf } from "../src/lib/catalog.ts";
import {
  EMPTY_DESIGN, arcOf, artToLayer, boundsOf, clearPart, designKey, fitLayers, inTheWay, inkFor, keepInside, moveLayers, placeAt, presetsFor,
  printSizes, printablePath, qualityOf, surfaceOf, swapCut, tooBigFor,
  type Artwork, type Design, type ImageLayer, type Layer,
} from "../src/lib/design.ts";
import { fileType } from "../src/lib/file-type.ts";
import { backdropOf, edgeWidths, inkBox, refineMask, sharpness } from "../src/lib/pixels.ts";
import { METHODS } from "../src/lib/price-list.ts";
import { nextBreak, priceBands, unitPrice, type Options } from "../src/lib/pricing.ts";
import { progressOf } from "../src/lib/motion.ts";
import { pictureOf } from "../src/lib/surfaces.ts";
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
  assert.deepEqual(nextBreak(tee, everyday, 8), { add: 2, to: 10, unit: 33400, saving: 6000, extra: 10 * 33400 - 8 * 39400 });
  assert.ok(nextBreak(tee, everyday, 9)!.extra < 0, "ten cost less than nine");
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

test("print size comes from the box around the artwork on a side", () => {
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
          for (const { id: preset } of presetsFor(area, side)) {
            const l = keepInside({ id: "a", ...placeAt(area, aspect, preset), rotation }, area);
            const b = boundsOf(l);
            const s = surfaceOf(area);
            assert.ok(l.x - b.w / 2 > s.x - 0.01 && l.x + b.w / 2 < s.x + s.w + 0.01, `${p.slug} ${side} ${preset}`);
            assert.ok(l.y - b.h / 2 > s.y - 0.01 && l.y + b.h / 2 < s.y + s.h + 0.01, `${p.slug} ${side} ${preset}`);
            if (!rotation && !area.round) assert.deepEqual(inTheWay(l, area).filter((z) => !z.seam), [], `${p.slug} ${side} ${preset} hits something`);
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
        assert.ok(existsSync(`public/products/${p.kind}-${pictureOf(p.kind, side).side}-${file}.webp`), `${p.kind}-${side}-${file}`);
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

test("an enlarged picture counts as the small picture it came from", () => {
  const [w, h] = [200, 60];
  // Soft edges that take `blur` pixels to go from black to white.
  const stripes = (blur: number) => Float32Array.from({ length: w * h }, (_, i) => {
    const x = (i % w) % 40;
    return 255 * Math.min(1, Math.max(0, x < 20 ? x / blur : 1 - (x - 20) / blur));
  });
  assert.equal(sharpness(edgeWidths(stripes(1), w, h)), 1);
  assert.equal(sharpness(edgeWidths(stripes(2), w, h)), 1);
  assert.ok(sharpness(edgeWidths(stripes(8), w, h)) <= 0.25);
  assert.equal(sharpness([]), 1);
  const file: Artwork = { id: "a", name: "a", src: "", w: 2000, h: 2000, vector: false };
  const layer = { ...artToLayer({ type: "image", artworkId: "a", removeBg: false, aspect: 1 }, tee.areas.front!), w: 200, h: 200 };
  assert.equal(qualityOf(layer, file), "great");
  assert.equal(qualityOf(layer, { ...file, sharp: 0.25 }), "low");
});

test("the background is judged from the edge of the picture", () => {
  const picture = (edge: number[]) => Uint8ClampedArray.from({ length: 20 * 20 * 4 }, (_, i) => {
    const [x, y] = [(i >> 2) % 20, Math.floor((i >> 2) / 20)];
    return x < 5 || y < 5 || x > 14 || y > 14 ? edge[i % 4]! : [200, 30, 30, 255][i % 4]!;
  });
  assert.equal(backdropOf(picture([255, 255, 255, 255]), 20, 20), "white");
  assert.equal(backdropOf(picture([20, 90, 200, 255]), 20, 20), "plain");
  assert.equal(backdropOf(picture([0, 0, 0, 0]), 20, 20), "clear");
  assert.equal(backdropOf(Uint8ClampedArray.from({ length: 1600 }, (_, i) => (i * 37) % 256), 20, 20), "busy");
  assert.deepEqual(inkBox((p) => picture([0, 0, 0, 0])[p * 4 + 3]!, 20, 20), { x: 5, y: 5, w: 10, h: 10 });
});

test("a rough mask moves onto the real edge of the picture", () => {
  const [w, h] = [120, 40];
  const at = (f: (x: number) => number) => Float32Array.from({ length: w * h }, (_, i) => f(i % w));
  const fine = refineMask(at((x) => (x < 60 ? 1 : 0)), at((x) => Math.min(1, Math.max(0, (66 - x) / 12))), w, h);
  assert.ok(fine[20 * w + 57]! > 0.9 && fine[20 * w + 62]! < 0.1);
});

test("cutting a subject out keeps it in place, and it can be put back", () => {
  const from: Artwork = { id: "photo", name: "p", src: "", w: 1000, h: 800, vector: false };
  const part = { id: "photo", x: 0.5, y: 0.25, w: 0.4, h: 0.5 };
  const cut: Artwork = { ...from, id: "cut", w: 400, h: 400, cutFrom: part };
  const layer: ImageLayer = { id: "1", type: "image", artworkId: "photo", removeBg: false, x: 100, y: 100, w: 100, h: 80, rotation: 90 };
  const small = swapCut(layer, cut, part, false);
  // The kept part sat 20 mm right of the centre, which is 20 mm lower after a quarter turn.
  assert.deepEqual([small.x, small.y, small.w, small.h].map(Math.round), [100, 120, 40, 40]);
  const again = swapCut(small, from, part, true);
  assert.deepEqual([again.x, again.y, again.w, again.h].map((n) => Math.round(n * 1000) / 1000), [100, 100, 100, 80]);
  const design: Design = { front: [small], back: [] };
  assert.deepEqual(Object.keys(toSave({ art: null, artworks: { photo: from, cut }, designs: { tee: design }, cart: [] }).artworks), ["photo", "cut"]);
});

test("PDF and Illustrator files are known by their content", () => {
  const bytes = (s: string) => new TextEncoder().encode(s);
  assert.equal(fileType(bytes("%PDF-1.7\n"), "logo.ai"), "application/pdf");
  assert.equal(fileType(bytes("hello"), "logo.pdf"), null);
});

const at = (x: number, y: number, w: number, h: number): Layer => ({ ...oneSide.front[0]!, id: `${x},${y}`, x, y, w, h, rotation: 0 });

test("the surface holds the usual print area, stays on the picture and is clear of everything in the way", () => {
  for (const p of PRODUCTS)
    for (const side of sidesOf(p)) {
      const a = p.areas[side]!, s = surfaceOf(a);
      const left = a.cx + (s.x - a.w / 2) * a.scale, top = a.top + s.y * a.scale;
      assert.ok(left > 80 && left + s.w * a.scale < 920 && top > 80 && top + s.h * a.scale < 950, `${p.slug} ${side}`);
      assert.ok(s.x <= 0.5 && s.y <= 0.5 && s.x + s.w >= a.w - 0.5 && s.y + s.h >= a.h - 0.5, `${p.slug} ${side} is smaller than the usual area`);
      const clear = clearPart(a);
      if (a.zones) assert.ok(clear.w > 60 && clear.h > 60, `${p.slug} ${side}`);
    }
});

test("a polo prints on both sides, and the preview leaves out the buttons", () => {
  const polo = getProduct("polo-t-shirt")!;
  assert.deepEqual(sidesOf(polo), ["front", "back"]);
  const front = polo.areas.front!, s = surfaceOf(front);
  assert.ok(s.w > 300 && s.h > 500);
  assert.ok(printablePath(front) && !printablePath(polo.areas.back!));
  const wide = at(s.x + s.w / 2, s.y + 120, 200, 60);
  assert.ok(inTheWay(wide, front).some((z) => z.name === "buttons"));
  assert.equal(inTheWay({ ...wide, y: s.y + s.h - 100 }, front).length, 0);
});

test("a pocket can be printed on, but not across its edge", () => {
  const front = getProduct("pullover-hoodie")!.areas.front!;
  const pocket = front.zones!.find((z) => z.name === "pocket")!;
  const on = at(pocket.x + pocket.w / 2, pocket.y + pocket.h / 2, 60, 40);
  assert.equal(inTheWay(on, front).length, 0);
  assert.equal(inTheWay({ ...on, y: pocket.y }, front).length, 1);
});

test("products that look the same behind can be printed on the back", () => {
  for (const slug of ["cotton-tote-bag", "ceramic-mug", "steel-bottle"]) {
    assert.deepEqual(sidesOf(getProduct(slug)!), ["front", "back"], slug);
  }
  assert.ok(PRODUCTS.filter((p) => p.areas.back).length > 25);
});

test("prints far apart are priced apart, and very large ones have their own rate", () => {
  const sizes = (...front: Layer[]) => printSizes({ front, back: [] });
  assert.deepEqual(sizes(at(50, 50, 60, 60), at(200, 450, 60, 60)), ["small"]);
  assert.deepEqual(sizes(at(50, 50, 80, 80), at(140, 50, 80, 80)), ["large"]);
  assert.deepEqual(sizes(at(150, 250, 300, 500)), ["large"]);
  assert.deepEqual(sizes(at(150, 250, 310, 500)), ["full"]);
  assert.deepEqual(printSizes({ front: [at(50, 50, 60, 60)], back: [at(150, 250, 310, 500)] }), ["small", "full"]);
});

test("embroidery has a largest size, and full size prints cost more than large ones", () => {
  const embroidery = METHODS.embroidery;
  assert.ok(!tooBigFor(embroidery, { front: [at(150, 200, 300, 400)], back: [] }));
  assert.ok(tooBigFor(embroidery, { front: [], back: [at(150, 200, 310, 400)] }));
  for (const m of Object.values(METHODS)) m.perSide.full.forEach((n, i) => assert.ok(n > m.perSide.large[i]!, m.id));
});

test("a design keeps its spot when it moves between garments", () => {
  const [tee, polo] = [getProduct("classic-t-shirt")!.areas.back!, getProduct("polo-t-shirt")!.areas.back!];
  const s = surfaceOf(tee), to = surfaceOf(polo);
  const [hem] = moveLayers([at(s.x + s.w / 2, s.y + s.h * 0.9, 80, 30)], tee, polo);
  assert.ok(Math.abs((hem!.y - to.y) / to.h - 0.9) < 0.02 && Math.abs(hem!.x - to.x - to.w / 2) < 1);
});
