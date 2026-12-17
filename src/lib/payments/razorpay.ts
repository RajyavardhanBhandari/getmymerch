import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyHmac(payload: string, signature: string, secret: string) {
  const expected = createHmac("sha256", secret).update(payload).digest();
  let received: Buffer;
  try { received = Buffer.from(signature, "hex"); } catch { return false; }
  return received.length === expected.length && timingSafeEqual(received, expected);
}
export function razorpayAuthHeader(keyId: string, keySecret: string) {
  return "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64");
}
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
