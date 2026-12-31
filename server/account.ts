import { linkToken, view } from "./api.ts";
import { checkDesign } from "./check-order.ts";
import { same, sha256 } from "./crypto.ts";
import { ApiError } from "./errors.ts";
import { asDownload, json, readJson, readPicture } from "./http.ts";
import type { Deps, SessionKeeper, SignedIn } from "./ports.ts";

// Everything under /api/account. docs/accounts-and-discounts.md describes each address.

const DAYS = 60;
const MAX_DESIGNS = 100;
/** Room for one customer's saved pictures. */
const MAX_STORED = 250 * 1024 * 1024;
/** The screen copies of one picture, as text. */
const MAX_SCREEN = 16_000_000;
/** In an hour, for one address. A six-digit code then takes years to guess. */
const MAX_SENDS = 6;
const MAX_CHECKS = 20;

const COOKIE = "__Host-gmm";
export const cookieSession: SessionKeeper = {
  read: (request) => new RegExp(`(?:^|; )${COOKIE}=([0-9a-f]{64})(?:;|$)`).exec(request.headers.get("Cookie") ?? "")?.[1] ?? null,
  write: (headers, token, days) =>
    headers.append("Set-Cookie", `${COOKIE}=${token ?? ""}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${token ? days * 86400 : 0}`),
};

export async function whoIs(deps: Deps, request: Request): Promise<SignedIn | null> {
  const token = deps.session.read(request);
  return token ? deps.accounts.getSession(await sha256(token)) : null;
}

const publicView = ({ email, contact }: SignedIn) => ({ email, contact });
const newToken = () => [...crypto.getRandomValues(new Uint8Array(32))].map((n) => n.toString(16).padStart(2, "0")).join("");
const filePath = (customer: string, id: string) => `customers/${customer}/${id}`;
const screenPath = (customer: string, id: string) => `${filePath(customer, id)}.screen`;

function emailIn(body: unknown) {
  const raw = (body as { email?: unknown }).email;
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new ApiError(422, "bad_email", "Enter an email address, like name@example.com.");
  return email;
}
const tooMany = () => new ApiError(429, "too_many", "Too many tries for this address. Wait an hour and try again.");

async function sendCode(deps: Deps, request: Request) {
  const email = emailIn(await readJson(request));
  if (!(await deps.accounts.allowSignInTry(await sha256(email), "send", MAX_SENDS))) throw tooMany();
  const answer = await deps.codes.send(email);
  if (answer === "wait") throw new ApiError(429, "wait", "We sent a code a moment ago. Wait a minute before asking for another.");
  if (answer === "unavailable") throw new ApiError(503, "no_email", "We cannot send sign-in emails right now. You can still order without an account.");
  return json({ sent: true });
}

async function signIn(deps: Deps, request: Request) {
  const body = await readJson(request);
  const email = emailIn(body);
  const raw = (body as { code?: unknown }).code;
  const code = typeof raw === "string" ? raw.replace(/\s/g, "") : "";
  const wrong = new ApiError(422, "bad_code", "That code is wrong or too old. Check the newest email, or ask for a new code.");
  if (!/^\d{6,10}$/.test(code)) throw wrong;
  if (!(await deps.accounts.allowSignInTry(await sha256(email), "check", MAX_CHECKS))) throw tooMany();
  const person = await deps.codes.check(email, code);
  if (!person) throw wrong;
  const token = newToken();
  const customer = await deps.accounts.startSession(person.id, person.email, await sha256(token), DAYS);
  const answer = json({ customer: publicView(customer) });
  deps.session.write(answer.headers, token, DAYS);
  return answer;
}

async function signOut(deps: Deps, request: Request) {
  const token = deps.session.read(request);
  if (token) await deps.accounts.endSession(await sha256(token));
  const answer = json({ customer: null });
  deps.session.write(answer.headers, null, 0);
  return answer;
}

async function orders(deps: Deps, customer: SignedIn) {
  const found = await deps.accounts.orders(customer.id);
  return json({ orders: await Promise.all(found.map(async (o) => ({ order: view(o), token: await linkToken(deps, o.number) }))) });
}

/** Orders placed before signing in join the account. Having an order's private link is the proof. */
async function claim(deps: Deps, request: Request, customer: SignedIn) {
  const { orders: sent } = (await readJson(request)) as { orders?: unknown };
  let claimed = 0;
  for (const o of Array.isArray(sent) ? sent.slice(0, 20) : []) {
    const { number, token } = (o ?? {}) as { number?: unknown; token?: unknown };
    if (typeof number === "string" && typeof token === "string" && same(token, await linkToken(deps, number)) && (await deps.accounts.claimOrder(customer.id, number))) claimed++;
  }
  return json({ claimed });
}

/** A picture left behind costs a little space and nothing else, so it never fails the request. */
const tidy = (deps: Deps, customer: string, ids: string[]) =>
  ids.length ? deps.files.remove(ids.flatMap((id) => [filePath(customer, id), screenPath(customer, id)])).catch((e: unknown) => console.error("tidy", String(e))) : undefined;

async function saveDesign(deps: Deps, request: Request, customer: SignedIn, id: string) {
  const design = checkDesign(id, await readJson(request));
  const unused = await deps.accounts.saveDesign(customer.id, design, MAX_DESIGNS);
  if (unused === "full") throw new ApiError(409, "full", `You have ${MAX_DESIGNS} saved designs, which is the most we keep. Delete one to save another.`);
  await tidy(deps, customer.id, unused);
  return json({ design: (await deps.accounts.designs(customer.id)).find((d) => d.id === design.id) });
}

async function file(deps: Deps, request: Request, customer: SignedIn, id: string, screen: boolean) {
  const found = /^[0-9a-f-]{36}$/i.test(id) ? await deps.accounts.designFile(customer.id, id) : null;
  if (!found) throw new ApiError(404, "not_found", "That picture is not in your saved designs.");
  const path = screen ? screenPath(customer.id, id) : filePath(customer.id, id);
  if (request.method === "GET") {
    const body = await deps.files.get(path);
    if (!body) throw new ApiError(404, "not_found", "That picture is not available.");
    return asDownload(body);
  }
  if (screen) {
    // Only ever sent back to the same customer, whose browser checks it before drawing it.
    const copy = await readJson(request, MAX_SCREEN);
    await deps.files.put(path, new TextEncoder().encode(JSON.stringify(copy)), "application/json");
    return json({ saved: true });
  }
  if (found.uploaded) return json({ saved: true });
  const { bytes, type } = await readPicture(request, found.name);
  if (found.stored + bytes.length > MAX_STORED) throw new ApiError(413, "no_room", "Your saved pictures are using all their space. Delete a design you no longer need.");
  await deps.files.put(path, bytes, type);
  await deps.accounts.designFileUploaded(customer.id, id, type, bytes.length);
  return json({ saved: true });
}

export async function account(deps: Deps, request: Request, path: string[]): Promise<Response> {
  const [what, id, part] = path;
  const { method } = request;
  // The cookie is not sent with other sites' forms. This also stops their scripts.
  const from = request.headers.get("Origin");
  if (method !== "GET" && from && from !== new URL(request.url).origin) throw new ApiError(403, "elsewhere", "Open the store to do this.");

  if (path.length === 1 && what === "code" && method === "POST") return sendCode(deps, request);
  if (path.length === 1 && what === "session" && method === "POST") return signIn(deps, request);
  if (path.length === 1 && what === "session" && method === "DELETE") return signOut(deps, request);

  const customer = await whoIs(deps, request);
  if (!what && method === "GET") return json({ customer: customer && publicView(customer) });
  if (!customer) throw new ApiError(401, "signed_out", "Sign in to continue.");
  if (path.length === 1 && what === "orders" && method === "GET") return orders(deps, customer);
  if (path.length === 1 && what === "orders" && method === "POST") return claim(deps, request, customer);
  if (path.length === 1 && what === "designs" && method === "GET") return json({ designs: await deps.accounts.designs(customer.id) });
  if (path.length === 2 && what === "designs" && method === "PUT") return saveDesign(deps, request, customer, id!);
  if (path.length === 2 && what === "designs" && method === "DELETE") {
    if (/^[0-9a-f-]{36}$/i.test(id!)) await tidy(deps, customer.id, await deps.accounts.deleteDesign(customer.id, id!));
    return json({ deleted: true });
  }
  if (what === "files" && id && (path.length === 2 || (path.length === 3 && part === "screen")) && (method === "GET" || method === "PUT"))
    return file(deps, request, customer, id, part === "screen");
  throw new ApiError(404, "not_found", "There is nothing at this address.");
}
