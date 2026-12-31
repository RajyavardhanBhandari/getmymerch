const bytes = (s: string) => new TextEncoder().encode(s);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((n) => n.toString(16).padStart(2, "0")).join("");

export const sha256 = async (text: string) => hex(await crypto.subtle.digest("SHA-256", bytes(text)));

export async function hmac(secret: string, text: string) {
  const key = await crypto.subtle.importKey("raw", bytes(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, bytes(text)));
}

/** Compares without revealing, through timing, how much of a guess was right. */
export function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// No 0, 1, I, L, O or U, so a number can be read out over the phone.
const LETTERS = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export function orderNumber() {
  let out = "";
  // 240 is a multiple of 30, so dropping higher bytes keeps every letter equally likely.
  while (out.length < 7) for (const n of crypto.getRandomValues(new Uint8Array(16))) if (n < 240 && out.length < 7) out += LETTERS[n % 30];
  return `GMM-${out}`;
}
