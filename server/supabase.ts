import type { AccountDatabase, Database, EmailCodes, Files, Order } from "./ports.ts";

// Supabase over plain HTTPS. The database is only reached through the functions in
// supabase/migrations, so each step of an order happens completely or not at all.

type Config = { url: string; secretKey: string; fetch?: typeof fetch };
export const BUCKET = "order-artwork";

const caller = ({ url, secretKey, fetch: call = (...a) => fetch(...a) }: Config) =>
  (path: string, init: RequestInit) =>
    call(`${url.replace(/\/$/, "")}${path}`, {
      ...init, headers: { apikey: secretKey, ...init.headers }, signal: AbortSignal.timeout(30_000),
    });

const rpcOn = (config: Config) => {
  const call = caller(config);
  return async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
    const answer = await call(`/rest/v1/rpc/${name}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args) });
    if (!answer.ok) throw new Error(`Database ${name} ${answer.status}: ${(await answer.text()).slice(0, 300)}`);
    return answer.json() as Promise<T>;
  };
};

export function supabaseAccounts(config: Config): AccountDatabase {
  const rpc = rpcOn(config);
  return {
    allowSignInTry: (hash, kind, max) => rpc("allow_sign_in_try", { p_email_hash: hash, p_kind: kind, p_max: max }),
    startSession: (id, email, hash, days) => rpc("start_session", { p_id: id, p_email: email, p_token_hash: hash, p_days: days }),
    getSession: (hash) => rpc("get_session", { p_token_hash: hash }),
    endSession: (hash) => rpc("end_session", { p_token_hash: hash }),
    claimOrder: (customer, number) => rpc("claim_order", { p_customer: customer, p_number: number }),
    orders: (customer) => rpc("customer_orders", { p_customer: customer }),
    designs: (customer) => rpc("customer_designs", { p_customer: customer }),
    saveDesign: async (customer, design, max) => {
      const done = await rpc<string[] | { refused: "full" }>("save_design", { p_customer: customer, p_design: design, p_max: max });
      return "refused" in done ? done.refused : done;
    },
    deleteDesign: (customer, id) => rpc("delete_design", { p_customer: customer, p_id: id }),
    designFile: (customer, id) => rpc("get_design_file", { p_customer: customer, p_file: id }),
    designFileUploaded: (customer, id, type, bytes) => rpc("mark_design_file", { p_customer: customer, p_file: id, p_type: type, p_bytes: bytes }),
  };
}

/** Supabase Auth sends the code and checks it. Its own session is closed at once, because ours is used instead. */
export function supabaseCodes(config: Config): EmailCodes {
  const call = caller(config);
  const post = (path: string, body: unknown, headers = {}) =>
    call(`/auth/v1/${path}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  return {
    async send(email) {
      const answer = await post("otp", { email, create_user: true });
      if (answer.ok) return "sent";
      const why = (await answer.text()).slice(0, 300);
      if (answer.status === 429 && !why.includes("over_email_send_rate_limit")) return "wait";
      console.error("sign-in email", answer.status, why);
      return why.includes("over_email_send_rate_limit") && /after \d+ seconds/.test(why) ? "wait" : "unavailable";
    },
    async check(email, code) {
      const answer = await post("verify", { type: "email", email, token: code });
      if (answer.status >= 500) throw new Error(`Sign-in ${answer.status}: ${(await answer.text()).slice(0, 300)}`);
      if (!answer.ok) return null;
      const { access_token, user } = (await answer.json()) as { access_token: string; user: { id: string; email: string } };
      await post("logout?scope=local", {}, { Authorization: `Bearer ${access_token}` }).catch(() => undefined);
      return { id: user.id, email: user.email };
    },
  };
}

export function supabaseDatabase(config: Config): Database {
  const rpc = rpcOn(config);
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
    async remove(paths) {
      if (!paths.length) return;
      const answer = await call(`/storage/v1/object/${BUCKET}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: paths }) });
      if (!answer.ok) throw new Error(`Storage ${answer.status}: ${(await answer.text()).slice(0, 300)}`);
    },
  };
}
