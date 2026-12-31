import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { handle } from "../server/api.ts";
import { hmac } from "../server/crypto.ts";
import { depsFrom } from "../server/worker.ts";
import { getProduct } from "../src/lib/catalog.ts";
import type { OrderLine, OrderRequest, OrderView } from "../src/lib/checkout.ts";
import { artToLayer } from "../src/lib/design.ts";

// What the API tests share. The whole path runs: the real API and Worker settings, the real SQL on a real Postgres engine,
// and stand-ins only for the two outside services, answering the way their documentation says.

export const env = {
  SUPABASE_URL: "https://db.test", SUPABASE_SECRET_KEY: "sb_secret_test", RAZORPAY_KEY_ID: "rzp_test_abc",
  RAZORPAY_KEY_SECRET: "keysecret", RAZORPAY_WEBHOOK_SECRET: "hooksecret", ORDER_LINK_SECRET: "linksecret",
};
export const pg = new PGlite();
export const stored = new Map<string, Uint8Array>();
export type Pay = { id: string; order_id: string; amount: number; currency: string; status: string; method: string; error_description: string | null };
export const pays = new Map<string, Pay>();
export const razorOrders = new Map<string, number>();
export const count = { captures: 0 };

await pg.exec(`create role anon; create role authenticated; create role service_role bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
  create schema auth; create table auth.users (id uuid primary key);
  grant usage on schema auth to service_role; grant select, insert on auth.users to service_role;`);
for (const file of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
await pg.exec("set role service_role");

/** Stands in for Supabase Auth: every address it sends to gets the code 123456. */
export const mail = { sent: [] as string[], people: new Map<string, string>(), refuse: null as Response | null };
async function mailbox(path: string, body: { email: string; token: string }) {
  if (path === "otp") {
    if (mail.refuse) return mail.refuse.clone();
    mail.sent.push(body.email);
    return Response.json({});
  }
  if (path !== "verify") return new Response(null, { status: 204 });
  if (body.token !== "123456" || !mail.sent.includes(body.email)) return Response.json({ error_code: "otp_expired" }, { status: 403 });
  const id = mail.people.get(body.email) ?? crypto.randomUUID();
  if (!mail.people.has(body.email)) await pg.query("insert into auth.users (id) values ($1)", [id]);
  mail.people.set(body.email, id);
  return Response.json({ access_token: "x", user: { id, email: body.email } });
}

globalThis.fetch = (async (url: string, init: RequestInit) => {
  const { hostname, pathname } = new URL(url);
  const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
  if (hostname === "db.test") {
    assert.equal((init.headers as Record<string, string>).apikey, env.SUPABASE_SECRET_KEY);
    if (pathname.startsWith("/auth/v1/")) return mailbox(pathname.slice(9), body);
    if (init.method === "DELETE") { for (const p of body.prefixes) stored.delete(p); return Response.json([]); }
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
    count.captures++; pay.status = "captured";
  }
  return Response.json(pay);
}) as typeof fetch;

export const tee = getProduct("classic-t-shirt")!;
export const ART = "11111111-1111-4111-8111-111111111111";
export const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
export const contact = { name: "Asha Rao", phone: "+91 98765 43210", email: "asha@example.com", pin: "560001", address: "12 MG Road", area: "", city: "Bengaluru", state: "Karnataka" };
export const text = artToLayer({ type: "text", text: "Hi", font: "space", color: "auto", aspect: 2 }, tee.areas.front!);
export const picture = artToLayer({ type: "image", artworkId: ART, removeBg: false, aspect: 1 }, tee.areas.front!);
export const line = (over: Partial<OrderLine> = {}): OrderLine => ({ slug: tee.slug, colour: "white", options: { quality: "180", method: "dtf" }, design: { front: [text], back: [] }, sizes: { M: 1 }, ...over });
// One T-shirt with one large print: 349 + 200, and 79 for delivery.
export const request = (over: Record<string, unknown> = {}): OrderRequest & Record<string, unknown> => ({ requestId: crypto.randomUUID(), contact, lines: [line()], files: [], total: 62800, ...over });

export async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const answer = await handle(new Request(`https://shop.test/api/${path}`, {
    method, headers, ...(body !== undefined && { body: body instanceof Uint8Array || typeof body === "string" ? (body as BodyInit) : JSON.stringify(body) }),
  }), depsFrom(env));
  return { status: answer.status, body: (await answer.json()) as { order: OrderView; token: string; error?: string; providerOrderId: string; key: string; amount: number; total?: number; fields?: Record<string, string>; message: string } };
}
export async function placed(over: Record<string, unknown> = {}) {
  const made = await call("POST", "orders", request(over));
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const { number } = made.body.order;
  const auth = { Authorization: `Bearer ${made.body.token}` };
  return { number, auth, order: made.body.order };
}
export async function paying(over = {}) {
  const p = await placed(over);
  const start = await call("POST", `orders/${p.number}/pay`, {}, p.auth);
  assert.equal(start.status, 200);
  return { ...p, orderId: start.body.providerOrderId, start: start.body };
}
export let n = 0;
export const pay = (order_id: string, status: string, over: Partial<Pay> = {}) => {
  const p: Pay = { id: `pay_${++n}`, order_id, amount: razorOrders.get(order_id)!, currency: "INR", status, method: "upi", error_description: status === "failed" ? "Bank declined" : null, ...over };
  pays.set(p.id, p);
  return p;
};
export const hook = async (p: Pay, secret = env.RAZORPAY_WEBHOOK_SECRET) => {
  const body = JSON.stringify({ event: `payment.${p.status}`, payload: { payment: { entity: p } } });
  return call("POST", "webhooks/razorpay", body, { "X-Razorpay-Signature": await hmac(secret, body) });
};
