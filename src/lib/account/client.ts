import { useSyncExternalStore } from "react";
import type { Customer, OrderView, SavedDesign } from "../checkout";
import type { Artwork, Design } from "../design";
import { readArtwork } from "../images";
import { OrderError, filesFor, forgetOrders, keepAddress, pictureFile, post, savedOrders, send } from "../order/client";
import type { Options } from "../pricing";
import { replaced } from "../replaced";
import { addArtwork, getOriginal, getState, update } from "../store";

// The browser's side of accounts. The sign-in itself is a cookie that scripts cannot read.

type State = { status: "loading" | "in" | "out" | "closed"; customer: Customer | null };
const START: State = { status: "loading", customer: null };
let state = START;
let asked: Promise<void> | undefined;
const listeners = new Set<() => void>();
const set = (customer: Customer | null, status: State["status"] = customer ? "in" : "out") => {
  state = { status, customer };
  listeners.forEach((f) => f());
};

const ask = () => (asked ??= send("/api/account").then(async (a) => set(((await a.json()) as { customer: Customer | null }).customer)).catch(() => {
  asked = undefined;
  set(null, "closed");
}));

/** Asks the server only on pages that use it. */
export const useAccount = () =>
  useSyncExternalStore((f) => { listeners.add(f); void ask(); return () => void listeners.delete(f); }, () => state, () => START);

export async function getAccount() {
  await ask();
  return state.customer;
}

/** A session can end while a page is open. The page then shows the sign-in form again. */
async function mine<T>(work: Promise<T>): Promise<T> {
  try { return await work; } catch (e) {
    if (e instanceof OrderError && e.code === "signed_out") set(null);
    throw e;
  }
}
const get = async <T>(path: string) => (await mine(send(path))).json() as Promise<T>;

export const sendCode = (email: string) => post("/api/account/code", { email });

export async function signIn(email: string, code: string): Promise<Customer> {
  await post("/api/account/session", { email, code });
  const orders = savedOrders();
  if (orders.length) await post("/api/account/orders", { orders }).catch(() => undefined);
  // Read again, because an order that just joined can bring an address.
  const { customer } = await get<{ customer: Customer }>("/api/account");
  set(customer);
  return customer;
}

/** Also takes away what would show the next person on this device someone's orders and address. */
export async function signOut() {
  await send("/api/account/session", { method: "DELETE" });
  forgetOrders();
  keepAddress(null);
  try { localStorage.removeItem(LINKS); } catch { /* nothing kept */ }
  set(null);
}

export const myOrders = async () => (await get<{ orders: { order: OrderView; token: string }[] }>("/api/account/orders")).orders;
export const myDesigns = async () => (await get<{ designs: SavedDesign[] }>("/api/account/designs")).designs;
export const deleteDesign = (id: string) => mine(send(`/api/account/designs/${id}`, { method: "DELETE" }));

// Which saved design the studio is working on, for each product.
const LINKS = "getmymerch-saved-designs";
type Link = { id: string; name: string };
const links = (): Record<string, Link> => { try { return (JSON.parse(localStorage.getItem(LINKS) ?? "null") ?? {}) as Record<string, Link>; } catch { return {}; } };
export const linkedTo = (slug: string): Link | undefined => links()[slug];
function link(slug: string, to: Link) {
  try { localStorage.setItem(LINKS, JSON.stringify({ ...links(), [slug]: to })); } catch { /* the next save makes a new design */ }
}

export type Work = { slug: string; colour: string; options: Options; design: Design };

export async function saveDesign(work: Work, name: string, id: string = crypto.randomUUID()) {
  const { artworks } = getState();
  const files = await filesFor([work], artworks);
  const { design } = (await (await mine(send(`/api/account/designs/${id}`, {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...work, name, files }),
  }))).json()) as { design: SavedDesign };
  link(work.slug, { id: design.id, name: design.name });
  for (const file of design.files) {
    const at = `/api/account/files/${file.id}`;
    // The whole screen copy travels as it is, with any cut-out made from it.
    await mine(send(`${at}/screen`, { method: "PUT", body: JSON.stringify(artworks[file.id]) }));
    if (!file.uploaded) await mine(send(at, { method: "PUT", body: await pictureFile(file.id, artworks[file.id]) }));
  }
  return design;
}

const drawable = (x: unknown, id: string): x is Artwork => {
  const a = x as Artwork | null;
  const image = (s: unknown) => typeof s === "string" && s.startsWith("data:image/");
  return !!a && a.id === id && typeof a.name === "string" && image(a.src) && (a.srcNoBg === undefined || image(a.srcNoBg)) && a.w > 0 && a.h > 0;
};

/** Brings a saved design's pictures into this browser. `toPrint` also brings the untouched originals. */
export async function loadPictures(design: SavedDesign, toPrint = false) {
  for (const file of design.files) {
    if (!file.uploaded) continue;
    const at = `/api/account/files/${file.id}`;
    let art: Artwork | undefined = getState().artworks[file.id];
    const needsOriginal = toPrint && file.original && !(await getOriginal(file.id));
    if (art && !needsOriginal) continue;
    if (!art) {
      const copy = await get<unknown>(`${at}/screen`).catch(() => null);
      if (drawable(copy, file.id)) art = copy;
    }
    const original = !art || needsOriginal ? new File([await (await mine(send(at))).blob()], file.name) : null;
    const ready: Artwork = art ?? { ...(await readArtwork(original!)), id: file.id, name: file.name };
    if (original && file.original) await addArtwork(ready, original);
    else update((s) => ({ artworks: { ...s.artworks, [file.id]: ready } }));
  }
}

/** Puts a saved design in the studio. Undo there brings back what it replaced. */
export async function openDesign(design: SavedDesign) {
  await loadPictures(design, true);
  const before = getState().designs[design.slug];
  if (before && before.front.length + before.back.length) replaced.set(design.slug, before);
  else replaced.delete(design.slug);
  link(design.slug, { id: design.id, name: design.name });
  update((s) => ({
    designs: { ...s.designs, [design.slug]: design.design }, colours: { ...s.colours, [design.slug]: design.colour }, options: { ...s.options, [design.slug]: design.options },
  }));
}
