import type { CartLine } from "./cart";
import type { Art, Artwork, Design } from "./design";

// What goes into the browser's storage and what comes back out. Kept apart from the store so it can be tested.

export type Kept = {
  artworks: Record<string, Artwork>;
  designs: Record<string, Design>;
  cart: CartLine[];
};

const picturesIn = (designs: Design[]) =>
  new Set(designs.flatMap((d) => [...d.front, ...d.back]).flatMap((l) => (l.type === "image" ? [l.artworkId] : [])));

/** Artwork added on the shop pages lasts for one visit. Only designs and the cart are saved, with the pictures they use. */
export function toSave<T extends Kept & { art: Art | null }>({ art: _art, ...rest }: T) {
  void _art;
  const used = picturesIn([...Object.values(rest.designs), ...rest.cart.map((l) => l.design)]);
  // Keep the photo behind a cut-out too, so its background can still come back.
  for (const id of [...used]) { const from = rest.artworks[id]?.cutFrom; if (from) used.add(from.id); }
  return { ...rest, artworks: Object.fromEntries(Object.entries(rest.artworks).filter(([id]) => used.has(id))) };
}

/**
 * Work saved by the first previews put one uploaded picture on every product, and it came back on
 * each visit. Reading that older work leaves uploaded pictures out of the designs. The cart is untouched.
 */
export function fromOlder<T extends Kept & { art: Art | null }>(old: T) {
  const clean = (d: Design): Design => ({ front: d.front.filter((l) => l.type !== "image"), back: d.back.filter((l) => l.type !== "image") });
  return toSave({ ...old, designs: Object.fromEntries(Object.entries(old.designs).map(([slug, d]) => [slug, clean(d)])) });
}
