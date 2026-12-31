import type { Product } from "./catalog.ts";
import { METHODS, QTY_BREAKS, type MethodId, type PriceRow, type PrintMethod, type PrintSize, type Quality } from "./price-list.ts";

// Display prices only, in paise. The orders API must recalculate every total from its
// own price list before taking payment; it can import these same functions.

/** Orders above this many pieces of one design need a quote. */
export const MAX_DIRECT_QTY = 100;

export type Sizes = Record<string, number>;
export type Options = { quality: string; method: MethodId };

export const countPieces = (sizes: Sizes) => Object.values(sizes).reduce((sum, n) => sum + n, 0);

export const methodsOf = (product: Product): PrintMethod[] => product.methods.map((id) => METHODS[id]);

/** Fills in a valid choice when nothing, or something no longer sold, is selected. */
export function resolveOptions(product: Product, picked?: Partial<Options>) {
  const quality: Quality =
    product.qualities.find((x) => x.id === picked?.quality) ??
    product.qualities.find((x) => x.name === "Everyday") ??
    product.qualities[0]!;
  const method = methodsOf(product).find((m) => m.id === picked?.method) ?? methodsOf(product)[0]!;
  return { quality, method };
}

/** Prices are quoted for one small print until there is a design. */
const ONE_SMALL: PrintSize[] = ["small"];

const column = (qty: number) => Math.max(0, QTY_BREAKS.findLastIndex((min) => qty >= min));
const cell = (row: PriceRow, qty: number) => row[column(qty)]! * 100;

/** Price of one piece. Below a method's minimum, this is the price at that minimum. */
export function unitPrice(product: Product, picked: Partial<Options> | undefined, qty: number, prints: PrintSize[] = ONE_SMALL) {
  const { quality, method } = resolveOptions(product, picked);
  const counted = Math.max(qty, method.min);
  const garment = cell(quality.garment, counted);
  const print = (prints.length ? prints : ONE_SMALL).reduce((sum, size) => sum + cell(method.perSide[size], counted), 0);
  return { garment, print, unit: garment + print };
}

/** One row per quantity band that the chosen method is offered for. */
export function priceBands(product: Product, picked: Partial<Options> | undefined, prints: PrintSize[] = ONE_SMALL) {
  const { method } = resolveOptions(product, picked);
  return QTY_BREAKS.map((from, i) => ({
    from,
    to: (QTY_BREAKS[i + 1] ?? MAX_DIRECT_QTY + 1) - 1,
    unit: unitPrice(product, picked, from, prints).unit,
  })).filter((band) => band.from >= method.min);
}

/** The next lower price: how many more pieces reach it, what each piece then saves, and what the whole order goes up by (or down, if negative). */
export function nextBreak(product: Product, picked: Partial<Options> | undefined, qty: number, prints: PrintSize[] = ONE_SMALL) {
  const { method } = resolveOptions(product, picked);
  const next = QTY_BREAKS.find((min) => min > Math.max(qty, method.min));
  if (!next) return null;
  const now = unitPrice(product, picked, qty, prints).unit;
  const { unit } = unitPrice(product, picked, next, prints);
  return now > unit ? { add: next - qty, to: next, unit, saving: now - unit, extra: unit * next - now * qty } : null;
}

/** Lowest price of one piece at a quantity, across every quality and method on offer. */
export function lowestPrice(product: Product, qty: number) {
  return Math.min(
    ...product.qualities.flatMap((x) =>
      methodsOf(product)
        .filter((m) => qty >= m.min)
        .map((m) => unitPrice(product, { quality: x.id, method: m.id }, qty).unit),
    ),
  );
}

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatPrice = (paise: number) => rupees.format(paise / 100);
