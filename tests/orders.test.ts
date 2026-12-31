import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { handle } from "../server/api.ts";
import { hmac, orderNumber } from "../server/crypto.ts";
import { depsFrom } from "../server/worker.ts";
import { getProduct } from "../src/lib/catalog.ts";
import { checkContact, deliveryFor, type OrderLine, type OrderRequest, type OrderView } from "../src/lib/checkout.ts";
import { artToLayer } from "../src/lib/design.ts";

// The whole order path: the real API and Worker settings, the real SQL on a real Postgres engine,
// and stand-ins only for the two outside services, answering the way their documentation says.

const env = {
  SUPABASE_URL: "https://db.test", SUPABASE_SECRET_KEY: "sb_secret_test", RAZORPAY_KEY_ID: "rzp_test_abc",
  RAZORPAY_KEY_SECRET: "keysecret", RAZORPAY_WEBHOOK_SECRET: "hooksecret", ORDER_LINK_SECRET: "linksecret",
};
const pg = new PGlite();
const stored = new Map<string, Uint8Array>();
type Pay = { id: string; order_id: string; amount: number; currency: string; status: string; method: string; error_description: string | null };
const pays = new Map<string, Pay>();
const razorOrders = new Map<string, number>();
let captures = 0;

before(async () => {
  await pg.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);`);
  await pg.exec(readFileSync("supabase/migrations/20261231031535_orders.sql", "utf8"));
  await pg.exec("set role service_role");
});

globalThis.fetch = (async (url: string, init: RequestInit) => {
  const { hostname, pathname } = new URL(url);
  const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
  if (hostname === "db.test") {
    assert.equal((init.headers as Record<string, string>).apikey, env.SUPABASE_SECRET_KEY);
    if (pathname.startsWith("/storage/")) {
      const key = pathname.split("/order-artwork/")[1]!;
      if (init.method === "POST") { stored.set(key, body); return Response.json({}); }
      return stored.has(key) ? new Response(stored.get(key) as BodyInit) : new Response("", { status: 404 });
    }
    const args = Object.entries(body as Record<string, unknown>);
    const sql = `select public.${pathname.split("/").pop()}(${args.map(([k], i) => `${k} => $${i + 1}`).join(", ")}) as r`;
    try { return Response.json(((await pg.query(sql, args.map(([, v]) => v))).rows[0] as { r: unknown }).r); }
    catch (e) { return Response.json({ message: String(e) }, { status: 400 }); }
  }
  assert.equal(hostname, "api.razorpay.com");
  const [, , kind, id, act] = pathname.split("/");
  if (kind === "orders" && !id) { const made = `order_${razorOrders.size + 1}`; razorOrders.set(made, body.amount); return Response.json({ id: made }); }
  if (kind === "orders") return Response.json({ items: [...pays.values()].filter((p) => p.order_id === id) });
  const pay = pays.get(id!);
  if (!pay) return new Response("{}", { status: 400 });
  if (act === "capture") {
    if (pay.status !== "authorized") return new Response("{}", { status: 400 });
    captures++; pay.status = "captured";
  }
  return Response.json(pay);
}) as typeof fetch;

const tee = getProduct("classic-t-shirt")!;
const ART = "11111111-1111-4111-8111-111111111111";
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const contact = { name: "Asha Rao", phone: "+91 98765 43210", email: "asha@example.com", pin: "560001", address: "12 MG Road", area: "", city: "Bengaluru", state: "Karnataka" };
const text = artToLayer({ type: "text", text: "Hi", font: "space", color: "auto", aspect: 2 }, tee.areas.front!);
const picture = artToLayer({ type: "image", artworkId: ART, removeBg: false, aspect: 1 }, tee.areas.front!);
const line = (over: Partial<OrderLine> = {}): OrderLine => ({ slug: tee.slug, colour: "white", options: { quality: "180", method: "dtf" }, design: { front: [text], back: [] }, sizes: { M: 1 }, ...over });
// One T-shirt with one large print: 349 + 200, and 79 for delivery.
const request = (over: Record<string, unknown> = {}): OrderRequest & Record<string, unknown> => ({ requestId: crypto.randomUUID(), contact, lines: [line()], files: [], total: 62800, ...over });

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const answer = await handle(new Request(`https://shop.test/api/${path}`, {
    method, headers, ...(body !== undefined && { body: body instanceof Uint8Array || typeof body === "string" ? (body as BodyInit) : JSON.stringify(body) }),
  }), depsFrom(env));
  return { status: answer.status, body: (await answer.json()) as { order: OrderView; token: string; error?: string; providerOrderId: string; key: string; amount: number; total?: number; fields?: Record<string, string>; message: string } };
}
async function placed(over: Record<string, unknown> = {}) {
  const made = await call("POST", "orders", request(over));
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const { number } = made.body.order;
  const auth = { Authorization: `Bearer ${made.body.token}` };
  return { number, auth, order: made.body.order };
}
async function paying(over = {}) {
  const p = await placed(over);
  const start = await call("POST", `orders/${p.number}/pay`, {}, p.auth);
  assert.equal(start.status, 200);
  return { ...p, orderId: start.body.providerOrderId, start: start.body };
}
let n = 0;
const pay = (order_id: string, status: string, over: Partial<Pay> = {}) => {
  const p: Pay = { id: `pay_${++n}`, order_id, amount: razorOrders.get(order_id)!, currency: "INR", status, method: "upi", error_description: status === "failed" ? "Bank declined" : null, ...over };
  pays.set(p.id, p);
  return p;
};
const hook = async (p: Pay, secret = env.RAZORPAY_WEBHOOK_SECRET) => {
  const body = JSON.stringify({ event: `payment.${p.status}`, payload: { payment: { entity: p } } });
  return call("POST", "webhooks/razorpay", body, { "X-Razorpay-Signature": await hmac(secret, body) });
};

test("an order is saved with our own prices and can only be opened with its private link", async () => {
  const { number, auth, order } = await placed();
  assert.match(number, /^GMM-[2-9A-Z]{7}$/);
  assert.deepEqual([order.subtotal, order.delivery, order.total, order.status, order.test], [54900, 7900, 62800, "pending_payment", true]);
  assert.equal(order.contact.phone, "9876543210");
  assert.equal(order.items[0]!.optionNames, "180 gsm Everyday, DTF print");
  assert.ok(!("providerOrderId" in order));
  assert.equal((await call("GET", `orders/${number}`, undefined, auth)).status, 200);
  for (const wrong of [{}, { Authorization: "Bearer x" }, { Authorization: `Bearer ${"0".repeat(40)}` }] as Record<string, string>[])
    assert.equal((await call("GET", `orders/${number}`, undefined, wrong)).status, 404);
});

test("a price, a product or a field changed in the browser is refused", async () => {
  const refused = async (over: Record<string, unknown>, code: string) => {
    const r = await call("POST", "orders", request(over));
    assert.equal(r.body.error, code, JSON.stringify(r.body));
    return r.body;
  };
  assert.equal((await refused({ total: 100 }, "price_changed")).total, 62800);
  await refused({ lines: [] }, "empty_cart");
  await refused({ lines: [line({ slug: "gold-bar" })] }, "not_available");
  await refused({ lines: [line({ colour: "plaid" })] }, "not_available");
  await refused({ lines: [line({ options: { quality: "1", method: "dtf" } })] }, "not_available");
  await refused({ lines: [line({ options: { quality: "180", method: "uv" } })] }, "not_available");
  await refused({ lines: [line({ sizes: { M: -1 } })] }, "bad_order");
  await refused({ lines: [line({ sizes: { M: 1.5 } })] }, "bad_order");
  await refused({ lines: [line({ sizes: {} })] }, "no_quantity");
  await refused({ lines: [line({ sizes: { M: 101 } })] }, "over_limit");
  await refused({ lines: [line({ sizes: { M: 5 }, options: { quality: "180", method: "screen" } })] }, "under_minimum");
  await refused({ lines: [line({ design: { front: [], back: [] } })] }, "bad_order");
  await refused({ lines: [line({ design: { front: [{ ...text, x: 900 }], back: [] } })] }, "outside_print_area");
  await refused({ lines: [line({ design: { front: [{ ...text, w: NaN }], back: [] } })] }, "bad_order");
  await refused({ lines: [line({ design: { front: [picture], back: [] } })] }, "bad_order");
  await refused({ lines: [line({ names: { layerId: text.id, rows: [{ name: "A", size: "L" }] } })] }, "bad_order");
  assert.deepEqual(Object.keys((await refused({ contact: { ...contact, pin: "012345", phone: "12345" } }, "check_address")).fields!).sort(), ["phone", "pin"]);
  assert.equal((await call("POST", "orders", "{not json")).status, 400);
  assert.equal((await call("POST", "orders", "null")).status, 400);
});

test("splitting one design over two lines cannot be used to lose or gain a quantity price", async () => {
  const lines = [line({ sizes: { M: 6 } }), line({ colour: "black", sizes: { L: 4 }, key: "made-up" } as Partial<OrderLine>)];
  const { order } = await placed({ lines, total: 10 * 38900 });
  assert.deepEqual(order.items.map((i) => i.unit), [38900, 38900]);
  assert.equal(order.delivery, 0);
});

test("sending the same order twice makes one order; a changed cart with the same id is refused", async () => {
  const r = request();
  const [a, b] = await Promise.all([call("POST", "orders", r), call("POST", "orders", r)]);
  assert.equal(a.body.order.number, b.body.order.number);
  assert.equal(a.body.token, b.body.token);
  assert.equal((await call("POST", "orders", { ...r, contact: { ...contact, name: "Other" } })).body.error, "request_reused");
});

test("pictures must arrive, and be pictures, before payment starts", async () => {
  const files = [{ id: ART, name: "logo.png", w: 900, h: 900, original: true }, { id: crypto.randomUUID(), name: "unused.png", w: 1, h: 1, original: true }];
  const p = await placed({ lines: [line({ design: { front: [picture], back: [] } })], files });
  assert.equal(p.order.files.length, 1);
  assert.equal((await call("POST", `orders/${p.number}/pay`, {}, p.auth)).body.error, "files_missing");
  const put = (body: Uint8Array, id = ART) => call("PUT", `orders/${p.number}/files/${id}`, body, p.auth);
  assert.equal((await put(new TextEncoder().encode("<html><script>"))).body.error, "bad_file");
  assert.equal((await put(PNG, crypto.randomUUID())).status, 404);
  assert.equal((await put(PNG)).body.order.files[0]!.uploaded, true);
  assert.equal((await call("POST", `orders/${p.number}/pay`, {}, p.auth)).status, 200);
  const back = await handle(new Request(`https://shop.test/api/orders/${p.number}/files/${ART}`, { headers: p.auth }), depsFrom(env));
  assert.deepEqual(new Uint8Array(await back.arrayBuffer()), PNG);
  assert.equal(back.headers.get("Content-Disposition"), "attachment");
});

test("a signed payment marks the order paid, and money held by the bank is captured", async () => {
  const p = await paying();
  assert.deepEqual([p.start.key, p.start.amount], ["rzp_test_abc", 62800]);
  const again = await call("POST", `orders/${p.number}/pay`, {}, p.auth);
  assert.equal(again.body.providerOrderId, p.orderId);
  const money = pay(p.orderId, "authorized");
  const confirm = (signature: string) => call("POST", `orders/${p.number}/confirm`, { paymentId: money.id, signature }, p.auth);
  assert.equal((await confirm("f".repeat(64))).body.error, "bad_signature");
  const done = await confirm(await hmac(env.RAZORPAY_KEY_SECRET, `${p.orderId}|${money.id}`));
  assert.equal(done.body.order.status, "paid");
  assert.ok(done.body.order.paidAt);
  assert.equal(captures, 1);
  assert.equal((await call("POST", `orders/${p.number}/pay`, {}, p.auth)).body.error, "already_paid");
});

test("a failed attempt is explained, can be tried again, and never undoes a payment", async () => {
  const p = await paying();
  const failed = pay(p.orderId, "failed");
  await hook(failed);
  const seen = await call("GET", `orders/${p.number}`, undefined, p.auth);
  assert.deepEqual([seen.body.order.status, seen.body.order.paymentProblem], ["pending_payment", "Bank declined"]);
  await hook(pay(p.orderId, "captured"));
  await hook(failed);
  const after = await call("GET", `orders/${p.number}`, undefined, p.auth);
  assert.deepEqual([after.body.order.status, after.body.order.paymentProblem], ["paid", null]);
});

test("payment is found when the browser closed before answering", async () => {
  const p = await paying();
  const ask = () => call("POST", `orders/${p.number}/confirm`, {}, p.auth);
  assert.equal((await ask()).body.order.status, "pending_payment");
  pay(p.orderId, "failed");
  pay(p.orderId, "captured");
  assert.equal((await ask()).body.order.status, "paid");
});

test("webhooks are checked, repeatable, and cannot pay for another order", async () => {
  const p = await paying();
  const money = pay(p.orderId, "captured");
  assert.equal((await hook(money, "guess")).status, 400);
  assert.deepEqual([(await hook(money)).status, (await hook(money)).status], [200, 200]);
  const { rows } = await pg.query("select count(*)::int as n from public.payments where id = $1", [money.id]);
  assert.equal((rows[0] as { n: number }).n, 1);
  assert.equal((await hook({ ...money, id: "pay_x", order_id: "order_unknown" })).status, 200);

  const other = await paying();
  const signature = await hmac(env.RAZORPAY_KEY_SECRET, `${p.orderId}|${money.id}`);
  assert.equal((await call("POST", `orders/${other.number}/confirm`, { paymentId: money.id, signature }, other.auth)).status, 400);
  const short = pay(other.orderId, "captured", { amount: 100 });
  await hook(short);
  assert.equal((await call("GET", `orders/${other.number}`, undefined, other.auth)).body.order.status, "pending_payment");
});

test("the public database roles can read and call nothing", async () => {
  await pg.exec("reset role");
  for (const role of ["anon", "authenticated"])
    for (const sql of ["select * from public.orders", "select * from public.payments", "select * from public.order_files", "select public.get_order('x')", "select public.record_payment('x', '{}')"]) {
      await pg.exec(`set role ${role}`);
      await assert.rejects(pg.query(sql), /permission denied/, `${role}: ${sql}`);
      await pg.exec("reset role");
    }
  await pg.exec("set role service_role");
});

test("payment stays closed without the accounts, and live keys need a separate switch", async () => {
  assert.equal(depsFrom({ ...env, RAZORPAY_KEY_SECRET: undefined }), null);
  assert.equal(depsFrom({ ...env, RAZORPAY_KEY_ID: "rzp_live_abc" }), null);
  assert.equal(depsFrom({ ...env, RAZORPAY_KEY_ID: "rzp_live_abc", ALLOW_LIVE_PAYMENTS: "yes" })!.payments.test, false);
  const closed = await handle(new Request("https://shop.test/api/checkout"), null);
  assert.deepEqual(await closed.json(), { open: false, test: true });
});

test("addresses are tidied, and delivery is free from the set amount", () => {
  for (const phone of ["9876543210", "+91 98765-43210", "098765 43210"]) assert.equal(checkContact({ ...contact, phone }).contact.phone, "9876543210");
  assert.equal(checkContact({ ...contact, pin: "560 001" }).ok, true);
  assert.equal(checkContact(null).ok, false);
  assert.deepEqual([deliveryFor(149899), deliveryFor(149900)], [7900, 0]);
  assert.equal(new Set(Array.from({ length: 500 }, orderNumber)).size, 500);
});
