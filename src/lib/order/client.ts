import type { CartLine } from "../cart";
import type { CheckoutState, Contact, Discount, OrderFile, OrderRequest, OrderView, PaymentStart } from "../checkout";
import type { Artwork } from "../design";
import { getOriginal } from "../store";

// How the checkout and order pages talk to the orders API.

/** A build for previews, where the "server" runs in the browser. Never set for the live site. */
export const DEMO = process.env.NEXT_PUBLIC_DEMO_CHECKOUT === "1";

export class OrderError extends Error {
  code: string;
  fields?: Partial<Record<keyof Contact, string>>;
  constructor(code: string, message: string, fields?: OrderError["fields"]) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}

export async function send(path: string, init: RequestInit = {}): Promise<Response> {
  let answer: Response;
  try {
    // The check is written out so that live builds drop the preview server completely.
    if (process.env.NEXT_PUBLIC_DEMO_CHECKOUT === "1") answer = await (await import("./demo")).demoFetch(path, init);
    else answer = await fetch(path, init);
  } catch {
    throw new OrderError("offline", "We could not reach the store. Check your connection and try again.");
  }
  if (answer.ok) return answer;
  const said = (await answer.json().catch(() => null)) as { error: string; message: string; fields?: OrderError["fields"] } | null;
  throw new OrderError(said?.error ?? "server", said?.message ?? "Something went wrong on our side. Try again in a minute.", said?.fields);
}

export type OrderKey = { number: string; token: string };
const as = ({ token }: OrderKey) => ({ Authorization: `Bearer ${token}` });
export const post = async <T>(path: string, body: unknown, headers = {}): Promise<T> =>
  (await send(path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) })).json() as Promise<T>;

/** Closed when the API does not answer, for example on a copy of the site that has no server. */
export async function checkoutState(): Promise<CheckoutState> {
  try {
    return (await (await send("/api/checkout")).json()) as CheckoutState;
  } catch {
    return { open: false, test: true };
  }
}

export const quoteDiscount = (code: string, subtotal: number) => post<Discount>("/api/discount", { code, subtotal });
export const createOrder = (request: OrderRequest) => post<{ order: OrderView; token: string }>("/api/orders", request);
export const startPayment = (key: OrderKey) => post<PaymentStart>(`/api/orders/${key.number}/pay`, {}, as(key));
export const confirmPayment = async (key: OrderKey, answer: { paymentId?: string; signature?: string } = {}) =>
  (await post<{ order: OrderView }>(`/api/orders/${key.number}/confirm`, answer, as(key))).order;

/** Read by hand, because a strict page policy can forbid fetch() on data: addresses. */
function blobOf(dataUrl: string) {
  const [head, body] = dataUrl.split(",") as [string, string];
  return new Blob([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], { type: head.slice(5).split(";")[0] });
}

/** The untouched file, or the smaller screen copy when that is all this browser still has. */
export async function pictureFile(id: string, artwork: Artwork | undefined): Promise<Blob> {
  const file = (await getOriginal(id)) ?? (artwork && blobOf(artwork.src));
  if (!file) throw new OrderError("file_lost", "One of your pictures is no longer in this browser. Add it to the design again.");
  return file;
}

export async function uploadFile(key: OrderKey, id: string, artwork: Artwork | undefined) {
  const file = await pictureFile(id, artwork);
  await send(`/api/orders/${key.number}/files/${id}`, { method: "PUT", headers: as(key), body: file });
}

export const downloadFile = async (key: OrderKey, file: OrderFile) =>
  new File([await (await send(`/api/orders/${key.number}/files/${file.id}`, { headers: as(key) })).blob()], file.name);

/** The pictures a cart uses, and whether the untouched originals are still here. */
export async function filesFor(cart: Pick<CartLine, "design">[], artworks: Record<string, Artwork>): Promise<OrderFile[]> {
  const ids = new Set(cart.flatMap((l) => [...l.design.front, ...l.design.back]).flatMap((l) => (l.type === "image" ? [l.artworkId] : [])));
  return Promise.all([...ids].map(async (id) => {
    const a = artworks[id];
    if (!a) throw new OrderError("file_lost", "One of your pictures is no longer in this browser. Add it to the design again.");
    return { id, name: a.name.slice(0, 255) || "picture", w: a.w, h: a.h, original: !!(await getOriginal(id)) };
  }));
}

const KEYS = "getmymerch-orders";
/** Private links to orders placed in this browser, newest first. */
export function savedOrders(): OrderKey[] {
  try { return (JSON.parse(localStorage.getItem(KEYS) ?? "[]") as OrderKey[]).filter((k) => k?.number && k?.token); } catch { return []; }
}
export function rememberOrder(key: OrderKey) {
  try { localStorage.setItem(KEYS, JSON.stringify([key, ...savedOrders().filter((k) => k.number !== key.number)].slice(0, 20))); } catch { /* the link still works */ }
}

export function forgetOrders() {
  try { localStorage.removeItem(KEYS); } catch { /* nothing kept */ }
}

const ADDRESS = "getmymerch-address";
/** The address being typed lasts until the tab is closed, so a refresh does not lose it. */
export function readAddress(): Partial<Contact> | null {
  try { return JSON.parse(sessionStorage.getItem(ADDRESS) ?? "null") as Partial<Contact> | null; } catch { return null; }
}
export function keepAddress(contact: Contact | null) {
  try { if (contact) sessionStorage.setItem(ADDRESS, JSON.stringify(contact)); else sessionStorage.removeItem(ADDRESS); } catch { /* it stays on screen */ }
}

/** The private part sits after #, which browsers never send to a server or to other sites. */
export const orderLink = (key: OrderKey) => `/order/#${key.number}.${key.token}`;
export const readOrderLink = (hash: string): OrderKey | null => {
  const [number, token] = hash.split(".");
  return number && token && /^GMM-[2-9A-Z]{7}$/.test(number) ? { number, token } : null;
};

type Pending = { fingerprint: string; requestId: string; number?: string; lines: string[] };
const PENDING = "getmymerch-pending-order";
const readPending = (): Pending | null => { try { return JSON.parse(localStorage.getItem(PENDING) ?? "null") as Pending | null; } catch { return null; } };
const writePending = (p: Pending) => { try { localStorage.setItem(PENDING, JSON.stringify(p)); } catch { /* a retry then makes a second, unpaid order */ } };

/** The same cart and address keep one id, so trying again after a problem finds the order already made. */
export async function requestIdFor(contents: unknown, lines: string[]) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(contents)));
  const fingerprint = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const old = readPending();
  if (old?.fingerprint === fingerprint) return old.requestId;
  const requestId = crypto.randomUUID();
  writePending({ fingerprint, requestId, lines });
  return requestId;
}
export function linkPending(number: string) {
  const p = readPending();
  if (p) writePending({ ...p, number });
}
/** Once an order is paid, returns the cart lines it was made from, one time only. */
export function takePaidLines(number: string): string[] {
  const p = readPending();
  if (p?.number !== number) return [];
  try { localStorage.removeItem(PENDING); } catch { /* nothing to clear */ }
  return p.lines;
}
