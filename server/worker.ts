import { handle } from "./api.ts";
import { cookieSession } from "./account.ts";
import type { Deps } from "./ports.ts";
import { razorpay } from "./razorpay.ts";
import { supabaseAccounts, supabaseCodes, supabaseDatabase, supabaseFiles } from "./supabase.ts";

// The entry point on Cloudflare. Pages are served as plain files; only /api/ comes here.

export type Env = {
  SUPABASE_URL?: string; SUPABASE_SECRET_KEY?: string;
  RAZORPAY_KEY_ID?: string; RAZORPAY_KEY_SECRET?: string; RAZORPAY_WEBHOOK_SECRET?: string;
  ORDER_LINK_SECRET?: string;
  /** Real money stays impossible until this is exactly "yes". */
  ALLOW_LIVE_PAYMENTS?: string;
  ORDER_LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
};

export function depsFrom(env: Env): Deps | null {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, ORDER_LINK_SECRET } = env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET || !RAZORPAY_WEBHOOK_SECRET || !ORDER_LINK_SECRET) return null;
  const payments = razorpay({ keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET, webhookSecret: RAZORPAY_WEBHOOK_SECRET });
  if (!payments.test && env.ALLOW_LIVE_PAYMENTS !== "yes") return null;
  const config = { url: SUPABASE_URL, secretKey: SUPABASE_SECRET_KEY };
  return {
    db: supabaseDatabase(config), accounts: supabaseAccounts(config), codes: supabaseCodes(config), session: cookieSession,
    files: supabaseFiles(config), payments, linkSecret: ORDER_LINK_SECRET,
  };
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    // Razorpay's own calls are signed, and must never be turned away for being frequent.
    if (request.method !== "GET" && !pathname.startsWith("/api/webhooks/") && env.ORDER_LIMIT) {
      const { success } = await env.ORDER_LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") ?? "unknown" });
      if (!success) return Response.json({ error: "too_many", message: "Too many tries. Wait a minute and try again." }, { status: 429 });
    }
    return handle(request, depsFrom(env));
  },
};
export default worker;
