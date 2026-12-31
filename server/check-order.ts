import { priceCart, type CartLine } from "../src/lib/cart.ts";
import { getProduct, inSentence, sidesOf, type PrintArea, type Product } from "../src/lib/catalog.ts";
import { checkContact, cleanCode, deliveryFor, type OrderFile, type OrderItem, type OrderRequest } from "../src/lib/checkout.ts";
import { boundsOf, designKey, surfaceOf, tooBigFor, type Design, type Layer } from "../src/lib/design.ts";
import { MAX_DIRECT_QTY, countPieces, methodsOf, type Sizes } from "../src/lib/pricing.ts";
import { ApiError } from "./errors.ts";
import type { DesignToSave } from "./ports.ts";

// Nothing sent by a browser is trusted. Every field is checked and copied one by one, so
// unknown fields never reach the database, and every price is worked out again here.

type Loose = Record<string, unknown>;
const bad = (why: string): never => { throw new ApiError(400, "bad_order", `This cart could not be read (${why}). Refresh the page and try again.`); };
const obj = (v: unknown, what: string): Loose => (v && typeof v === "object" && !Array.isArray(v) ? (v as Loose) : bad(what));
const list = (v: unknown, max: number, what: string): unknown[] => (Array.isArray(v) && v.length <= max ? v : bad(what));
const str = (v: unknown, max: number, what: string): string => (typeof v === "string" && v.length > 0 && v.length <= max ? v : bad(what));
const num = (v: unknown, min: number, max: number, what: string): number => (typeof v === "number" && v >= min && v <= max ? v : bad(what));
const match = (v: unknown, re: RegExp, what: string): string => (typeof v === "string" && re.test(v) ? v : bad(what));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLOUR = /^(auto|#[0-9a-f]{6})$/i;
const NAME = /^[a-z0-9-]{1,30}$/;
/** Rounding slack at the edge of the printable surface, in mm. */
const SLACK = 1;

function layer(raw: unknown, area: PrintArea, files: Set<string>): Layer {
  const l = obj(raw, "layer");
  const place = {
    id: str(l.id, 60, "layer id"), x: num(l.x, -2000, 2000, "position"), y: num(l.y, -2000, 2000, "position"),
    w: num(l.w, 0.1, 2000, "size"), h: num(l.h, 0.1, 2000, "size"), rotation: num(l.rotation, -3600, 3600, "angle"),
  };
  const box = boundsOf(place);
  const s = surfaceOf(area);
  if (place.x - box.w / 2 < s.x - SLACK || place.y - box.h / 2 < s.y - SLACK || place.x + box.w / 2 > s.x + s.w + SLACK || place.y + box.h / 2 > s.y + s.h + SLACK)
    throw new ApiError(422, "outside_print_area", "One design no longer fits its print area. Open it in the studio, check it and add it again.");
  if (l.type === "image") {
    const artworkId = match(l.artworkId, UUID, "picture");
    if (!files.has(artworkId)) bad("missing picture");
    return { ...place, type: "image", artworkId, removeBg: l.removeBg === true };
  }
  if (l.type === "shape")
    return { ...place, type: "shape", shape: match(l.shape, NAME, "shape"), color: match(l.color, COLOUR, "colour"), ...(l.filled === true && { filled: true }) };
  if (l.type !== "text") return bad("layer type");
  return {
    ...place, type: "text", text: str(l.text, 500, "text"), font: match(l.font, NAME, "font"), color: match(l.color, COLOUR, "colour"),
    ...(l.outline !== undefined && { outline: match(l.outline, COLOUR, "outline") }),
    ...(l.curve !== undefined && { curve: num(l.curve, -360, 360, "curve") }),
    ...(l.run !== undefined && { run: num(l.run, 0, 1000, "curve") }),
  };
}

/** What is printed on what: the part that cart items and saved designs share. */
function print(l: Loose, files: Set<string>) {
  const product: Product = getProduct(str(l.slug, 60, "product")) ?? gone("A product in your cart is no longer sold");
  const colour = str(l.colour, 30, "colour");
  if (!product.colours.some((c) => c.id === colour)) gone(`${product.name} no longer comes in that colour`);
  const o = obj(l.options, "options");
  const quality = product.qualities.find((q) => q.id === o.quality) ?? gone(`${product.name} no longer comes in that quality`);
  const method = methodsOf(product).find((m) => m.id === o.method) ?? gone(`${product.name} no longer comes with that print method`);
  const options = { quality: quality.id, method: method.id };

  const d = obj(l.design, "design");
  const design: Design = { front: [], back: [] };
  for (const side of ["front", "back"] as const) {
    const layers = list(d[side], 60, "design");
    if (layers.length && !sidesOf(product).includes(side)) bad("print side");
    design[side] = layers.map((x) => layer(x, product.areas[side]!, files));
  }
  if (!design.front.length && !design.back.length) bad("empty design");
  return { product, colour, options, design };
}

const picturesOf = (designs: Design[]) =>
  new Set(designs.flatMap((d) => [...d.front, ...d.back]).flatMap((l) => (l.type === "image" ? [l.artworkId] : [])));

function pictures(raw: unknown) {
  return new Map(list(raw, 40, "pictures").map((f) => {
    const file = obj(f, "picture");
    const id = match(file.id, UUID, "picture");
    return [id, { id, name: str(file.name, 255, "picture name"), w: num(file.w, 0, 1e6, "picture"), h: num(file.h, 0, 1e6, "picture"), original: file.original === true }] as const;
  }));
}

export function checkDesign(id: string, raw: unknown): DesignToSave {
  const body = obj(raw, "design");
  const files = pictures(body.files);
  const { product, colour, options, design } = print(body, new Set(files.keys()));
  const used = picturesOf([design]);
  const name = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  return {
    id: match(id, UUID, "design").toLowerCase(), name: name || product.name, slug: product.slug, details: { colour, options, design },
    files: [...files.values()].filter((f) => used.has(f.id)).map(({ id, name, original }) => ({ id, name, original })),
  };
}

function line(raw: unknown, index: number, files: Set<string>): CartLine {
  const l = obj(raw, "item");
  const { product, colour, options, design } = print(l, files);

  const sizes: Sizes = {};
  for (const [size, n] of Object.entries(obj(l.sizes, "sizes"))) {
    const count = num(n, 0, 999, "quantity");
    if (!Number.isInteger(count) || !product.sizes.includes(size)) bad("size");
    if (count) sizes[size] = count;
  }
  const method = methodsOf(product).find((m) => m.id === options.method)!;
  if (tooBigFor(method, design))
    throw new ApiError(422, "print_too_big", `${product.name}: this print is too big for ${inSentence(method.name)}. Open it in the studio and make it smaller, or choose another method.`);
  const qty = countPieces(sizes);
  if (!qty) throw new ApiError(422, "no_quantity", `Choose how many you want of ${product.name}, or remove it from the cart.`);

  let names: CartLine["names"];
  if (l.names !== undefined && l.names !== null) {
    const n = obj(l.names, "names");
    const layerId = str(n.layerId, 60, "names");
    if (![...design.front, ...design.back].some((x) => x.id === layerId && x.type === "text")) bad("names");
    const rows = list(n.rows, MAX_DIRECT_QTY, "names").map((r) => {
      const row = obj(r, "names");
      return { name: str(row.name, 40, "names"), size: str(row.size, 20, "names") };
    });
    // The list and the quantities must say the same thing, or the wrong pieces would be made.
    const counted: Sizes = {};
    for (const r of rows) counted[r.size] = (counted[r.size] ?? 0) + 1;
    if (rows.length !== qty || Object.entries(sizes).some(([s, c]) => counted[s] !== c)) bad("names do not match the quantity");
    names = { layerId, rows };
  }
  return { id: String(index), slug: product.slug, colour, options, key: designKey(product, design, options), design, sizes, ...(names && { names }), confirmedAt: "" };
}

const qualityName = (product: Product, id: string) => {
  const q = product.qualities.find((x) => x.id === id)!;
  return q.gsm ? `${q.gsm} gsm ${q.name}` : q.name;
};

function gone(what: string): never {
  throw new ApiError(422, "not_available", `${what}. Remove it from the cart to continue.`);
}

export type CheckedOrder = {
  requestId: string; contact: OrderRequest["contact"]; items: OrderItem[]; files: OrderFile[];
  subtotal: number; delivery: number;
  /** What the browser asked for and showed. api.ts settles both. */
  code: string | null; shownTotal: unknown;
};

export function checkOrder(raw: unknown): CheckedOrder {
  const body = obj(raw, "order");
  const requestId = match(body.requestId, UUID, "request").toLowerCase();
  const { contact, errors, ok } = checkContact(obj(body.contact, "address"));
  if (!ok) throw new ApiError(422, "check_address", "Check the highlighted details.", { fields: errors });

  const sent = pictures(body.files);
  const rawLines = list(body.lines, 50, "items");
  if (!rawLines.length) throw new ApiError(422, "empty_cart", "Your cart is empty.");
  const cart = rawLines.map((l, i) => line(l, i, new Set(sent.keys())));

  const { lines, groups, total: subtotal } = priceCart(cart);
  for (const g of groups) {
    if (g.overLimit) throw new ApiError(422, "over_limit", `${g.product.name}: more than ${MAX_DIRECT_QTY} pieces of one design need a quote.`);
    if (g.qty < g.min) throw new ApiError(422, "under_minimum", `${g.product.name}: this print method starts at ${g.min} pieces of one design.`);
  }
  const code = body.discountCode === undefined || body.discountCode === null ? null : cleanCode(str(body.discountCode, 40, "discount code"));

  const used = picturesOf(cart.map((l) => l.design));
  return {
    requestId, contact, subtotal, delivery: deliveryFor(subtotal), code, shownTotal: body.total,
    files: [...sent.values()].filter((f) => used.has(f.id)),
    items: lines.map((l) => ({
      slug: l.slug, product: l.product.name, colour: l.colour, colourName: l.product.colours.find((c) => c.id === l.colour)!.name,
      options: l.options,
      optionNames: `${qualityName(l.product, l.options.quality)}, ${methodsOf(l.product).find((m) => m.id === l.options.method)!.name}`,
      design: l.design, sizes: l.sizes, ...(l.names && { names: l.names }), qty: l.qty, unit: l.unit, total: l.total,
    })),
  };
}
