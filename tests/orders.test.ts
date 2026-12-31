import assert from "node:assert/strict";
import { test } from "node:test";
import { handle } from "../server/api.ts";
import { hmac, orderNumber } from "../server/crypto.ts";
import { depsFrom } from "../server/worker.ts";
import { checkContact, deliveryFor, type OrderLine } from "../src/lib/checkout.ts";
import { PRODUCTS } from "../src/lib/catalog.ts";
import { priceCart } from "../src/lib/cart.ts";
import { ART, PNG, call, contact, count, env, hook, line, pay, paying, pg, picture, placed, request, text } from "./shop.ts";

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
  const huge = { ...text, x: 140, y: 250, w: 340, h: 480 };
  await refused({ lines: [line({ design: { front: [], back: [huge] }, options: { quality: "180", method: "embroidery" }, sizes: { M: 20 } })] }, "print_too_big");
  await refused({ lines: [line({ design: { front: [{ ...text, w: NaN }], back: [] } })] }, "bad_order");
  await refused({ lines: [line({ design: { front: [picture], back: [] } })] }, "bad_order");
  await refused({ lines: [line({ names: { layerId: text.id, rows: [{ name: "A", size: "L" }] } })] }, "bad_order");
  assert.deepEqual(Object.keys((await refused({ contact: { ...contact, pin: "012345", phone: "12345" } }, "check_address")).fields!).sort(), ["phone", "pin"]);
  assert.equal((await call("POST", "orders", "{not json")).status, 400);
  assert.equal((await call("POST", "orders", "null")).status, 400);
});

test("an order can be printed on both sides, right to the edges, and stopped just past them", async () => {
  const polo = PRODUCTS.find((p) => p.slug === "polo-t-shirt")!;
  const corner = (side: "front" | "back", out = 0) => {
    const s = polo.areas[side]!.full!;
    return { ...text, id: side, x: s.x + 40 - out, y: s.y + s.h - 20, w: 80, h: 40 };
  };
  const send = (out: number) => {
    const lines = [line({ slug: polo.slug, colour: polo.colours[0]!.id, options: { quality: polo.qualities[0]!.id, method: "dtf" }, sizes: { M: 1 }, design: { front: [corner("front")], back: [corner("back", out)] } })];
    const subtotal = priceCart(lines as never).total;
    return call("POST", "orders", request({ lines, total: subtotal + deliveryFor(subtotal) }));
  };
  assert.ok(corner("front").x < 0, "this corner lies outside the usual print area");
  const good = await send(0);
  assert.equal(good.status, 201, JSON.stringify(good.body));
  const saved = good.body.order.items[0]!.design;
  assert.deepEqual([saved.front.length, saved.back.length], [1, 1]);
  assert.equal((await send(5)).body.error, "outside_print_area");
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
  assert.equal(count.captures, 1);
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
  const names = async (sql: string) => (await pg.query<{ name: string }>(sql)).rows.map((r) => r.name);
  const tables = await names("select oid::regclass::text as name from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'");
  const functions = await names("select oid::regprocedure::text as name from pg_proc where pronamespace = 'public'::regnamespace");
  assert.ok(tables.length >= 10 && functions.length >= 19);
  for (const role of ["anon", "authenticated"]) {
    for (const t of tables) assert.deepEqual(await names(`select p as name from unnest(array['select', 'insert', 'update', 'delete']) p where has_table_privilege('${role}', '${t}', p)`), [], `${role}: ${t}`);
    for (const f of functions) assert.equal((await pg.query<{ ok: boolean }>("select has_function_privilege($1, $2, 'execute') as ok", [role, f])).rows[0]!.ok, false, `${role}: ${f}`);
    await pg.exec(`set role ${role}`);
    await assert.rejects(pg.query("select * from public.customers"), /permission denied/);
    await pg.exec("reset role");
  }
  assert.deepEqual(await names("select oid::regclass::text as name from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity"), []);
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
