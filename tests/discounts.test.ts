import assert from "node:assert/strict";
import { before, test } from "node:test";
import { totalOf } from "../src/lib/checkout.ts";
import { call, contact, hook, pay, paying, pg, placed, request } from "./shop.ts";

before(async () => {
  await pg.exec(`insert into public.discount_codes (code, kind, value, max_off, min_subtotal, ends_at, max_uses, max_per_customer, first_order_only, active) values
    ('TEN', 'percent', 10, null, 0, null, null, 1, false, true),
    ('CAPPED', 'percent', 50, 10000, 0, null, null, null, false, true),
    ('FLAT', 'amount', 5000, null, 100000, null, null, null, false, true),
    ('ALLOFF', 'percent', 100, null, 0, null, null, null, false, true),
    ('ENDED', 'percent', 10, null, 0, now() - interval '1 day', null, null, false, true),
    ('OFFNOW', 'percent', 10, null, 0, null, null, null, false, false),
    ('ONCE', 'percent', 10, null, 0, null, 1, null, false, true),
    ('FIRST', 'percent', 10, null, 0, null, null, null, true, true);`);
});

let person = 0;
/** Somebody who has not ordered before. */
const someone = () => ({ ...contact, phone: `98${String(++person).padStart(8, "0")}`, email: `p${person}@example.com` });
const quote = (code: string, subtotal = 54900) => call("POST", "discount", { code, subtotal }) as Promise<{ status: number; body: { off?: number; code?: string; message: string } }>;
const refused = async (over: Record<string, unknown>) => (await call("POST", "orders", request(over))).body;
const paid = async (over: Record<string, unknown>) => { const p = await paying(over); await hook(pay(p.orderId, "captured")); return p; };

test("a code takes off whole rupees, up to its cap, and always leaves something to pay", async () => {
  assert.deepEqual((await quote(" ten ")).body, { code: "TEN", off: 5400 });
  assert.equal((await quote("CAPPED")).body.off, 10000);
  assert.equal((await quote("ALLOFF")).body.off, 54800);
  assert.match((await quote("FLAT")).body.message, /starts at ₹1,000/);
  assert.equal((await quote("FLAT", 100000)).body.off, 5000);
  for (const code of ["NOPE", "OFFNOW", "ENDED"]) assert.equal((await quote(code)).status, 422);
  for (const bad of [{}, { code: "TEN" }, { code: "TEN", subtotal: 1.5 }, { code: "", subtotal: 5 }]) assert.equal((await call("POST", "discount", bad)).status, 400);
});

test("an order works its discount out again, whatever the browser says", async () => {
  const { order } = await placed({ contact: someone(), discountCode: "ten", total: 62800 - 5400 });
  assert.deepEqual([order.subtotal, order.discount, order.discountCode, order.delivery, order.total], [54900, 5400, "TEN", 7900, 57400]);
  assert.equal((await refused({ contact: someone(), discountCode: "TEN", total: 100 })).error, "price_changed");
  assert.equal((await refused({ contact: someone(), discountCode: "NOPE", total: 62800 })).error, "bad_discount");
  assert.equal((await refused({ contact: someone(), total: 57400 })).error, "price_changed");
});

test("a discount never takes free delivery away", () => {
  assert.deepEqual([totalOf(149900, 10000), totalOf(149800)], [139900, 157700]);
});

test("one customer uses a code once, by phone or email, and an unpaid try does not count", async () => {
  const who = someone();
  const total = 57400;
  await placed({ contact: who, discountCode: "TEN", total });
  const first = request({ contact: who, discountCode: "TEN", total });
  const p = await paid(first);
  assert.equal((await call("POST", "orders", first)).body.order.number, p.number, "sending the paid order again finds it");
  assert.match((await refused({ contact: { ...someone(), phone: who.phone }, discountCode: "TEN", total })).message, /already used/);
  assert.match((await refused({ contact: { ...someone(), email: who.email.toUpperCase() }, discountCode: "TEN", total })).message, /already used/);
  assert.match((await refused({ contact: who, discountCode: "FIRST", total })).message, /first order/);
});

test("a code that ran out meanwhile cannot be paid with", async () => {
  const [a, b] = [await placed({ contact: someone(), discountCode: "ONCE", total: 57400 }), await placed({ contact: someone(), discountCode: "ONCE", total: 57400 })];
  const start = await call("POST", `orders/${a.number}/pay`, {}, a.auth);
  await hook(pay(start.body.providerOrderId, "captured"));
  assert.equal((await call("GET", `orders/${a.number}`, undefined, a.auth)).body.order.status, "paid");
  assert.equal((await call("POST", `orders/${b.number}/pay`, {}, b.auth)).body.error, "bad_discount");
  assert.match((await refused({ contact: someone(), discountCode: "ONCE", total: 57400 })).message, /used up/);
});
