import { handle } from "../../../server/api.ts";
import { hmac } from "../../../server/crypto.ts";
import type { Database, Deps, NewOrder, Order, Payment } from "../../../server/ports.ts";
import { demoAccounts, demoCodes, demoFiles, demoSession } from "./demo-account";

// The preview's stand-in for the server. It runs the real orders API inside this browser, with
// orders kept in localStorage and no payment company. Only loaded when a build sets
// NEXT_PUBLIC_DEMO_CHECKOUT=1; nothing here can take money or send anything anywhere.

const KEY = "getmymerch-demo-orders";
type Saved = { orders: Record<string, Order & { requestId: string; requestHash: string }>; payments: Payment[] };
let memory: Saved = { orders: {}, payments: [] };
const read = (): Saved => {
  try { memory = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? memory; } catch { /* storage is blocked, so this visit only */ }
  return memory;
};
const write = (saved: Saved) => {
  memory = saved;
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* as above */ }
};

const change = (number: string, act: (o: Saved["orders"][string], saved: Saved) => void): Order => {
  const saved = read();
  act(saved.orders[number]!, saved);
  write(saved);
  return saved.orders[number]!;
};

const db: Database = {
  async createOrder({ requestId, requestHash, files, ...order }: NewOrder) {
    const saved = read();
    const old = Object.values(saved.orders).find((o) => o.requestId === requestId);
    if (old) return old.requestHash === requestHash ? old : "reused";
    const made = {
      ...order, requestId, requestHash, status: "pending_payment" as const, createdAt: new Date().toISOString(), paidAt: null,
      files: files.map((f) => ({ ...f, uploaded: false, type: null })), paymentProblem: null, providerOrderId: null,
    };
    write({ ...saved, orders: { ...saved.orders, [order.number]: made } });
    return made;
  },
  getOrder: async (number) => read().orders[number] ?? null,
  findByProviderOrder: async (id) => Object.values(read().orders).find((o) => o.providerOrderId === id) ?? null,
  setProviderOrder: async (number, id) => change(number, (o) => { o.providerOrderId ??= id; }),
  fileUploaded: async (number, id, type) => change(number, (o) => { for (const f of o.files) if (f.id === id) { f.uploaded = true; f.type = type; } }),
  quoteDiscount: async (code, subtotal) => (code === DEMO_CODE ? { code, off: Math.floor(subtotal / 1000) * 100 } : { refused: "unknown" }),
  recordPayment: async (number, payment) => change(number, (o) => {
    if (o.status === "paid") return;
    o.paymentProblem = payment.problem;
    if (payment.status === "captured") { o.status = "paid"; o.paidAt = new Date().toISOString(); }
  }),
};

/** The only code in previews. Real ones are rows in the database, and its own function decides about them. */
const DEMO_CODE = "TEST10";

const SECRET = "preview-only";
const deps: Deps = {
  db, linkSecret: SECRET, files: demoFiles, accounts: demoAccounts((number) => read().orders[number] ?? null), codes: demoCodes, session: demoSession,
  payments: {
    provider: "demo", key: "demo", test: true,
    createOrder: async () => `demo_${crypto.randomUUID()}`,
    payment: async (id) => read().payments.find((p) => p.id === id)!,
    paymentsFor: async (id) => read().payments.filter((p) => p.providerOrderId === id),
    capture: async (p) => p,
    signedByProvider: async (order, id, signature) => signature === (await hmac(SECRET, `${order}|${id}`)),
    webhookIsGenuine: async () => false,
  },
};

export const demoFetch = (path: string, init: RequestInit) => handle(new Request(new URL(path, "https://preview.invalid"), init), deps);

/** What the pretend payment window does when someone presses one of its buttons. */
export async function demoPay(providerOrderId: string, amount: number, works: boolean) {
  const payment: Payment = {
    id: `demo_${crypto.randomUUID()}`, providerOrderId, amount, currency: "INR", status: works ? "captured" : "failed", method: "upi",
    problem: works ? null : "The test payment was declined.",
  };
  const saved = read();
  write({ ...saved, payments: [...saved.payments, payment] });
  return { paymentId: payment.id, signature: await hmac(SECRET, `${providerOrderId}|${payment.id}`) };
}
