import { hmac, same } from "./crypto.ts";
import type { Payment, Payments } from "./ports.ts";

// Razorpay's REST API, called directly: five small requests do not need its Node package.
// https://razorpay.com/docs/api/orders/ and https://razorpay.com/docs/webhooks/validate-test/

type Entity = { id: string; order_id: string; amount: number; currency: string; status: Payment["status"]; method: string | null; error_description: string | null };

const read = (p: Entity): Payment => ({
  id: p.id, providerOrderId: p.order_id, amount: p.amount, currency: p.currency, status: p.status,
  method: p.method ?? null, problem: p.status === "failed" ? (p.error_description ?? "The payment did not go through.") : null,
});

export function razorpay({ keyId, keySecret, webhookSecret, fetch: call = (...a) => fetch(...a) }: {
  keyId: string; keySecret: string; webhookSecret: string; fetch?: typeof fetch;
}): Payments {
  const ask = async <T>(path: string, body?: unknown): Promise<T> => {
    const answer = await call(`https://api.razorpay.com/v1/${path}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`, ...(body !== undefined && { "Content-Type": "application/json" }) },
      ...(body !== undefined && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!answer.ok) throw new Error(`Razorpay ${path.split("/")[0]} ${answer.status}: ${(await answer.text()).slice(0, 300)}`);
    return answer.json() as Promise<T>;
  };
  const id = encodeURIComponent;
  return {
    provider: "razorpay",
    key: keyId,
    test: !keyId.startsWith("rzp_live_"),
    createOrder: async (amount, number) => (await ask<{ id: string }>("orders", { amount, currency: "INR", receipt: number, notes: { order: number } })).id,
    payment: async (p) => read(await ask<Entity>(`payments/${id(p)}`)),
    paymentsFor: async (order) => (await ask<{ items: Entity[] }>(`orders/${id(order)}/payments`)).items.map(read),
    capture: async (p) => read(await ask<Entity>(`payments/${id(p.id)}/capture`, { amount: p.amount, currency: p.currency })),
    signedByProvider: async (order, payment, signature) => same(signature, await hmac(keySecret, `${order}|${payment}`)),
    webhookIsGenuine: async (body, signature) => same(signature, await hmac(webhookSecret, body)),
  };
}
