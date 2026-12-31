import { getProduct, type Product } from "./catalog.ts";
import { printSizes, type Design } from "./design.ts";
import { MAX_DIRECT_QTY, countPieces, nextBreak, resolveOptions, unitPrice, type Options, type Sizes } from "./pricing.ts";

export type PieceName = { name: string; size: string };

export type CartLine = {
  id: string;
  slug: string;
  colour: string;
  options: Options;
  /** Lines with the same key share a quantity price. */
  key: string;
  /** The exact version the customer confirmed. Later edits never change it. */
  design: Design;
  sizes: Sizes;
  /** Set when one text layer changes from piece to piece. There is one row per piece. */
  names?: { layerId: string; rows: PieceName[] };
  confirmedAt: string;
};

export type PricedLine = CartLine & { product: Product; qty: number; unit: number; total: number };

export function addToCart(cart: CartLine[], line: CartLine): CartLine[] {
  const match = cart.find((l) => l.key === line.key && l.colour === line.colour && !l.names && !line.names);
  if (!match) return [...cart, line];
  const sizes = { ...match.sizes };
  for (const [size, n] of Object.entries(line.sizes)) sizes[size] = (sizes[size] ?? 0) + n;
  return cart.map((l) => (l === match ? { ...match, sizes, confirmedAt: line.confirmedAt } : l));
}

export const groupQty = (cart: CartLine[], key: string) =>
  cart.filter((l) => l.key === key).reduce((sum, l) => sum + countPieces(l.sizes), 0);

export function priceCart(cart: CartLine[]) {
  const lines: PricedLine[] = cart.flatMap((line) => {
    const product = getProduct(line.slug);
    if (!product) return [];
    const qty = countPieces(line.sizes);
    const unit = unitPrice(product, line.options, groupQty(cart, line.key), printSizes(line.design)).unit;
    return [{ ...line, product, qty, unit, total: unit * qty }];
  });
  const groups = [...new Set(lines.map((l) => l.key))].map((key) => {
    const first = lines.find((l) => l.key === key)!;
    const qty = groupQty(cart, key);
    return {
      key, product: first.product, qty,
      next: nextBreak(first.product, first.options, qty, printSizes(first.design)),
      min: resolveOptions(first.product, first.options).method.min,
      overLimit: qty > MAX_DIRECT_QTY,
    };
  });
  return {
    lines,
    groups,
    pieces: lines.reduce((sum, l) => sum + l.qty, 0),
    total: lines.reduce((sum, l) => sum + l.total, 0),
  };
}
