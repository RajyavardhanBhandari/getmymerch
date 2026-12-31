import { priceCart, type CartLine } from "../cart";
import { getProduct } from "../catalog";
import { totalOf, type OrderItem, type OrderView } from "../checkout";
import { designKey } from "../design";
import { readArtwork, removeBackground } from "../images";
import { methodsOf } from "../pricing";
import { addArtwork, getOriginal, getState, update } from "../store";
import { OrderError, downloadFile, keepAddress, type OrderKey } from "./client";

/**
 * Puts back pictures this browser no longer has, such as when an order is opened on another phone.
 * `toPrint` also brings the untouched originals, which a new order needs.
 */
export async function restorePictures(key: OrderKey, order: OrderView, toPrint = false) {
  const layers = order.items.flatMap((i) => [...i.design.front, ...i.design.back]);
  for (const file of order.files) {
    const here = getState().artworks[file.id];
    if (!file.uploaded || (here && (!toPrint || !file.original || (await getOriginal(file.id))))) continue;
    const blob = await downloadFile(key, file);
    let art = here;
    if (!art) {
      const read = await readArtwork(blob);
      const cleared = layers.some((l) => l.type === "image" && l.artworkId === file.id && l.removeBg);
      art = { ...read, id: file.id, name: file.name, ...(cleared && { srcNoBg: await removeBackground(read.src) }) };
    }
    if (file.original) await addArtwork(art, blob);
    else update((s) => ({ artworks: { ...s.artworks, [file.id]: art } }));
  }
}

/** The part of an old order that can still be bought, as cart lines, and the names of what cannot. */
export function linesAgain(number: string, items: OrderItem[]) {
  const gone: string[] = [];
  const lines = items.flatMap((item, i): CartLine[] => {
    const product = getProduct(item.slug);
    const sold = product?.colours.some((c) => c.id === item.colour) && product.qualities.some((q) => q.id === item.options.quality)
      && methodsOf(product).some((m) => m.id === item.options.method) && Object.keys(item.sizes).every((s) => product.sizes.includes(s));
    if (!product || !sold) { gone.push(item.product); return []; }
    const { slug, colour, options, design, sizes, names } = item;
    // The same id each time, so pressing twice does not order twice as much.
    return [{ id: `again-${number}-${i}`, slug, colour, options, design, sizes, ...(names && { names }), key: designKey(product, design, options), confirmedAt: new Date().toISOString() }];
  });
  return { lines, gone, total: totalOf(priceCart(lines).total) };
}

/** Fills the cart from an order. Returns the page to open next. */
export async function orderAgain(key: OrderKey, order: OrderView): Promise<"/checkout/" | "/cart/"> {
  const { lines } = linesAgain(order.number, order.items);
  if (!lines.length) throw new OrderError("gone", "Nothing in this order is sold any more.");
  await restorePictures(key, order, true);
  const have = getState().artworks;
  const lost = lines.some((l) => [...l.design.front, ...l.design.back].some((x) => x.type === "image" && !have[x.artworkId]));
  if (lost) throw new OrderError("file_lost", "A picture from this order is no longer available. Make the design again to order it.");
  const others = getState().cart.filter((l) => !lines.some((n) => n.id === l.id));
  update(() => ({ cart: [...others, ...lines] }));
  keepAddress(order.contact);
  // With other things in the cart, people should see everything they are about to buy first.
  return others.length ? "/cart/" : "/checkout/";
}
