import type { Database, Files, Order } from "./ports.ts";

// Supabase over plain HTTPS. The database is only reached through the functions in
// supabase/migrations, so each step of an order happens completely or not at all.

type Config = { url: string; secretKey: string; fetch?: typeof fetch };
export const BUCKET = "order-artwork";

const caller = ({ url, secretKey, fetch: call = (...a) => fetch(...a) }: Config) =>
  (path: string, init: RequestInit) =>
    call(`${url.replace(/\/$/, "")}${path}`, {
      ...init, headers: { apikey: secretKey, ...init.headers }, signal: AbortSignal.timeout(30_000),
    });

export function supabaseDatabase(config: Config): Database {
  const call = caller(config);
  const rpc = async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
    const answer = await call(`/rest/v1/rpc/${name}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args) });
    if (!answer.ok) throw new Error(`Database ${name} ${answer.status}: ${(await answer.text()).slice(0, 300)}`);
    return answer.json() as Promise<T>;
  };
  return {
    createOrder: async (order) => {
      const made = await rpc<Order | { refused: "reused" | "number_taken" }>("create_order", { p_order: order });
      return "refused" in made ? made.refused : made;
    },
    getOrder: (number) => rpc("get_order", { p_number: number }),
    findByProviderOrder: (id) => rpc("find_order_by_payment", { p_provider_order_id: id }),
    setProviderOrder: (number, id) => rpc("set_payment_order", { p_number: number, p_provider_order_id: id }),
    fileUploaded: (number, file, type, bytes) => rpc("mark_file_uploaded", { p_number: number, p_file_id: file, p_type: type, p_bytes: bytes }),
    recordPayment: (number, payment) => rpc("record_payment", { p_number: number, p_payment: payment }),
    quoteDiscount: (code, subtotal, who, order) => rpc("quote_discount", {
      p_code: code, p_subtotal: subtotal, ...(who && { p_phone: who.phone, p_email: who.email }), ...(order && { p_order: order }),
    }),
  };
}

export function supabaseFiles(config: Config): Files {
  const call = caller(config);
  return {
    async put(path, bytes, type) {
      const answer = await call(`/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: { "Content-Type": type, "x-upsert": "true" }, body: bytes });
      if (!answer.ok) throw new Error(`Storage ${answer.status}: ${(await answer.text()).slice(0, 300)}`);
    },
    async get(path) {
      const answer = await call(`/storage/v1/object/authenticated/${BUCKET}/${path}`, { method: "GET" });
      if (!answer.ok) await answer.body?.cancel();
      return answer.ok ? answer.body : null;
    },
  };
}
