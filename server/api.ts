import { cleanCode, totalOf, type Contact, type Discount, type DiscountAnswer, type OrderView, type PaymentStart } from "../src/lib/checkout.ts";
import { MAX_FILE_BYTES, fileType } from "../src/lib/file-type.ts";
import { formatPrice } from "../src/lib/pricing.ts";
import { checkOrder } from "./check-order.ts";
import { hmac, orderNumber, same, sha256 } from "./crypto.ts";
import { ApiError } from "./errors.ts";
import type { Deps, Order } from "./ports.ts";

// The orders API. docs/checkout.md describes each address and the path of an order.

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const linkToken = async (deps: Deps, number: string) => (await hmac(deps.linkSecret, `order:${number}`)).slice(0, 40);
const filePath = (number: string, id: string) => `${number}/${id}`;

const view = ({ providerOrderId: _p, files, ...order }: Order): OrderView => {
  void _p;
  return { ...order, files: files.map(({ id, name, w, h, original, uploaded }) => ({ id, name, w, h, original, uploaded })) };
};

async function readJson(request: Request, max = 1_000_000): Promise<unknown> {
  const text = await request.text();
  if (text.length > max) throw new ApiError(413, "too_large", "This cart is too large to send.");
  try { return text ? JSON.parse(text) : {}; } catch { throw new ApiError(400, "bad_order", "The order could not be read. Try again."); }
}

/** Without the private link, an order looks as if it does not exist. */
async function openOrder(deps: Deps, request: Request, number: string) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
  const order = same(token, await linkToken(deps, number)) ? await deps.db.getOrder(number) : null;
  if (!order) throw new ApiError(404, "not_found", "We could not find that order. Check that you opened the whole link.");
  return order;
}

const refusedWords = (a: Extract<DiscountAnswer, { refused: string }>) => ({
  unknown: "That discount code is not valid.",
  ended: "That discount code has ended.",
  used_up: "That discount code has been used up.",
  already_used: "You have already used that discount code.",
  first_order_only: "That discount code is for a first order only.",
  too_small: `That discount code starts at ${formatPrice(a.minSubtotal ?? 0)} of products.`,
})[a.refused];

async function discountFor(deps: Deps, code: string, subtotal: number, who?: Contact, order?: string): Promise<Discount> {
  const answer = await deps.db.quoteDiscount(code, subtotal, who, order);
  if ("refused" in answer) throw new ApiError(422, "bad_discount", refusedWords(answer));
  return answer;
}

/** For showing on the checkout page only. The order works its own discount out again. */
async function quote(deps: Deps, request: Request) {
  const { code, subtotal } = (await readJson(request)) as { code?: unknown; subtotal?: unknown };
  if (typeof code !== "string" || !code || code.length > 40 || !Number.isSafeInteger(subtotal) || (subtotal as number) < 1 || (subtotal as number) > 1e9)
    throw new ApiError(400, "bad_discount", "Enter a discount code.");
  return json(await discountFor(deps, cleanCode(code), subtotal as number));
}

async function create(deps: Deps, request: Request) {
  const checked = checkOrder(await readJson(request));
  const { requestId, code, shownTotal, ...contents } = checked;
  const discount = code ? await discountFor(deps, code, checked.subtotal, checked.contact, requestId) : null;
  const total = totalOf(checked.subtotal, discount?.off);
  if (shownTotal !== total) throw new ApiError(409, "price_changed", "The price has changed. Refresh the page to see the new total.", { total });
  const fresh = { ...contents, discount: discount?.off ?? 0, discountCode: discount?.code ?? null, total };
  const requestHash = await sha256(JSON.stringify(fresh));
  for (let tries = 0; tries < 5; tries++) {
    const order = await deps.db.createOrder({ ...fresh, requestId, number: orderNumber(), requestHash, test: deps.payments.test });
    if (order === "number_taken") continue;
    if (order === "reused") throw new ApiError(409, "request_reused", "The cart changed while paying. Try again.");
    return json({ order: view(order), token: await linkToken(deps, order.number) }, 201);
  }
  throw new Error("No free order number");
}

async function upload(deps: Deps, request: Request, order: Order, id: string) {
  const file = order.files.find((f) => f.id === id);
  if (!file) throw new ApiError(404, "not_found", "That picture is not part of this order.");
  if (order.status === "paid" || file.uploaded) return json({ order: view(order) });
  const tooLarge = new ApiError(413, "too_large", `${file.name} is over 25 MB. Use a smaller file.`);
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_FILE_BYTES) throw tooLarge;
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_FILE_BYTES) throw tooLarge;
  const type = fileType(bytes, file.name);
  if (!type) throw new ApiError(415, "bad_file", `${file.name} is not a PNG, JPG, WebP or SVG picture.`);
  await deps.files.put(filePath(order.number, id), bytes, type);
  return json({ order: view(await deps.db.fileUploaded(order.number, id, type, bytes.length)) });
}

async function download(deps: Deps, order: Order, id: string) {
  const file = order.files.find((f) => f.id === id && f.uploaded);
  const body = file && (await deps.files.get(filePath(order.number, id)));
  if (!body) throw new ApiError(404, "not_found", "That picture is not available.");
  // Customers' SVG files can hold scripts, so nothing here may ever open as a page of ours.
  return new Response(body, {
    headers: {
      "Content-Type": "application/octet-stream", "Content-Disposition": "attachment", "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'", "Cache-Control": "private, max-age=3600",
    },
  });
}

async function startPayment(deps: Deps, order: Order) {
  if (order.status === "paid") throw new ApiError(409, "already_paid", "This order is already paid.");
  // Taking money before the pictures arrive would leave an order nobody can print.
  if (order.files.some((f) => !f.uploaded)) throw new ApiError(409, "files_missing", "Your pictures have not finished uploading. Try again.");
  if (order.test !== deps.payments.test) throw new ApiError(409, "order_expired", "This order is out of date. Go back to your cart and check out again.");
  if (order.discountCode) {
    // Limits count paid orders, so they are looked at again at the last moment.
    const now = await deps.db.quoteDiscount(order.discountCode, order.subtotal, order.contact, order.number);
    if ("refused" in now || now.off !== order.discount) throw new ApiError(409, "bad_discount", "The discount code on this order can no longer be used. Go back to your cart and check out again.");
  }
  const ready = order.providerOrderId ? order : await deps.db.setProviderOrder(order.number, await deps.payments.createOrder(order.total, order.number));
  const start: PaymentStart = { provider: deps.payments.provider, key: deps.payments.key, providerOrderId: ready.providerOrderId!, amount: order.total };
  return json(start);
}

/**
 * The only way an order becomes paid. The payment is read back from the payment company,
 * so neither the browser nor a webhook's contents can say that money arrived.
 */
async function settle(deps: Deps, order: Order, paymentId: string): Promise<Order> {
  let payment = await deps.payments.payment(paymentId);
  if (payment.providerOrderId !== order.providerOrderId || payment.amount !== order.total || payment.currency !== "INR")
    throw new Error(`Payment ${paymentId} does not match order ${order.number}`);
  if (payment.status === "authorized") {
    // The webhook and the browser can both get here at once, and only one capture succeeds.
    payment = await deps.payments.capture(payment).catch(() => deps.payments.payment(paymentId));
  }
  return deps.db.recordPayment(order.number, payment);
}

async function confirm(deps: Deps, request: Request, order: Order) {
  if (order.status === "paid" || !order.providerOrderId) return json({ order: view(order) });
  const { paymentId, signature } = (await readJson(request)) as { paymentId?: unknown; signature?: unknown };
  if (typeof paymentId === "string" && typeof signature === "string") {
    if (!(await deps.payments.signedByProvider(order.providerOrderId, paymentId, signature)))
      throw new ApiError(400, "bad_signature", "We could not confirm this payment. If money left your account, keep your order number.");
    return json({ order: view(await settle(deps, order, paymentId)) });
  }
  // No answer reached the browser: it was closed, or lost its connection. Ask the payment company.
  const found = await deps.payments.paymentsFor(order.providerOrderId);
  const best = (["captured", "authorized", "failed"] as const).map((s) => found.find((p) => p.status === s)).find(Boolean);
  return json({ order: view(best ? await settle(deps, order, best.id) : order) });
}

async function webhook(deps: Deps, request: Request) {
  const body = await request.text();
  if (!(await deps.payments.webhookIsGenuine(body, request.headers.get("X-Razorpay-Signature") ?? ""))) throw new ApiError(400, "bad_signature", "Bad signature.");
  const event = JSON.parse(body) as { payload?: { payment?: { entity?: { id?: string; order_id?: string } } } };
  const sent = event.payload?.payment?.entity;
  const order = sent?.order_id ? await deps.db.findByProviderOrder(sent.order_id) : null;
  // Repeated and out-of-order events are harmless: each one only asks for the payment's state now.
  if (order && sent?.id && order.status !== "paid") await settle(deps, order, sent.id);
  return json({ ok: true });
}

/** `deps` is null until the accounts are connected. The shop then says that payment is not open. */
export async function handle(request: Request, deps: Deps | null): Promise<Response> {
  const path = new URL(request.url).pathname.replace(/^\/api\//, "").replace(/\/$/, "").split("/");
  const route = `${request.method} ${path[0]}${path.length > 2 ? `/:id/${path.slice(2, 3)}${path[3] ? "/:file" : ""}` : path[1] ? "/:id" : ""}`;
  try {
    if (route === "GET checkout") return json({ open: !!deps, test: deps?.payments.test ?? true });
    if (!deps) throw new ApiError(503, "closed", "Online payment is not open yet.");
    if (route === "POST discount") return await quote(deps, request);
    if (route === "POST orders") return await create(deps, request);
    if (route === "POST webhooks/:id" && path[1] === "razorpay") return await webhook(deps, request);
    if (path[0] === "orders" && path[1] && path.length <= 4) {
      const order = await openOrder(deps, request, path[1]);
      if (route === "GET orders/:id") return json({ order: view(order) });
      if (route === "PUT orders/:id/files/:file") return await upload(deps, request, order, path[3]!);
      if (route === "GET orders/:id/files/:file") return await download(deps, order, path[3]!);
      if (route === "POST orders/:id/pay") return await startPayment(deps, order);
      if (route === "POST orders/:id/confirm") return await confirm(deps, request, order);
    }
    throw new ApiError(404, "not_found", "There is nothing at this address.");
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.code, message: e.message, ...e.extra }, e.status);
    // The reason goes to the logs. It can name internals, so the customer gets a plain message.
    console.error(route, e instanceof Error ? e.message : e);
    return json({ error: "server", message: "Something went wrong on our side. Try again in a minute." }, 500);
  }
}
