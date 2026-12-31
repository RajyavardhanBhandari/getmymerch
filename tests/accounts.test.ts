import assert from "node:assert/strict";
import { test } from "node:test";
import { handle } from "../server/api.ts";
import { depsFrom } from "../server/worker.ts";
import type { Customer, OrderView, SavedDesign } from "../src/lib/checkout.ts";
import { ART, PNG, contact, env, mail, pg, picture, placed, request, stored, tee, text } from "./shop.ts";

type Answer = { customer: Customer | null; orders: { order: OrderView; token: string }[]; design: SavedDesign; designs: SavedDesign[]; claimed: number; error?: string; order: OrderView };

/** One browser, which keeps its cookie. */
function browser() {
  let cookie = "";
  const ask = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const answer = await handle(new Request(`https://shop.test/api/${path}`, {
      method, headers: { ...(cookie && { Cookie: cookie }), ...headers },
      ...(body !== undefined && { body: body instanceof Uint8Array ? (body as BodyInit) : JSON.stringify(body) }),
    }), depsFrom(env));
    const set = answer.headers.get("Set-Cookie");
    if (set) cookie = set.split(";")[0]!;
    return { status: answer.status, set, raw: answer, body: answer.headers.get("Content-Type")?.includes("json") ? ((await answer.json()) as Answer) : ({} as Answer) };
  };
  const signIn = async (email: string) => {
    assert.equal((await ask("POST", "account/code", { email })).status, 200);
    const done = await ask("POST", "account/session", { email, code: "123 456" });
    assert.equal(done.status, 200, JSON.stringify(done.body));
    return done;
  };
  return { ask, signIn, cookie: () => cookie };
}
const saved = (over: Record<string, unknown> = {}) => ({ name: " Team  tee ", slug: tee.slug, colour: "white", options: { quality: "180", method: "dtf" }, design: { front: [text], back: [] }, files: [], ...over });
const withPicture = (id = ART) => saved({ design: { front: [{ ...picture, artworkId: id }], back: [] }, files: [{ id, name: "logo.png", w: 9, h: 9, original: true }] });

test("the emailed code signs in, and signing out ends it on the server", async () => {
  const b = browser();
  assert.equal((await b.ask("GET", "account")).body.customer, null);
  const done = await b.signIn(" Asha@Example.com ");
  assert.deepEqual(done.body.customer, { email: "asha@example.com", contact: null });
  assert.match(done.set!, /^__Host-gmm=[0-9a-f]{64}; Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=5184000$/);
  assert.equal((await b.ask("GET", "account")).body.customer!.email, "asha@example.com");
  const token = b.cookie().split("=")[1]!;
  assert.equal((await pg.query("select 1 from public.customer_sessions where token_hash = $1", [token])).rows.length, 0, "only a hash is stored");
  const old = b.cookie();
  await b.ask("DELETE", "account/session");
  assert.equal((await browser().ask("GET", "account", undefined, { Cookie: old })).body.customer, null);
});

test("wrong codes, other sites and made-up cookies are refused", async () => {
  const b = browser();
  await b.ask("POST", "account/code", { email: "ravi@example.com" });
  assert.equal((await b.ask("POST", "account/session", { email: "ravi@example.com", code: "000000" })).body.error, "bad_code");
  assert.equal((await b.ask("POST", "account/session", { email: "ravi@example.com", code: { a: 1 } })).body.error, "bad_code");
  assert.equal((await b.ask("POST", "account/code", { email: "ravi" })).body.error, "bad_email");
  assert.equal((await b.ask("POST", "account/code", { email: "ravi@example.com" }, { Origin: "https://evil.test" })).status, 403);
  for (const path of ["account/orders", "account/designs", `account/files/${ART}`])
    assert.equal((await b.ask("GET", path, undefined, { Cookie: `__Host-gmm=${"0".repeat(64)}` })).status, 401);
});

test("a code cannot be guessed, even from many computers", async () => {
  const b = browser();
  await b.ask("POST", "account/code", { email: "target@example.com" });
  const errors = [];
  for (let i = 0; i < 22; i++) errors.push((await browser().ask("POST", "account/session", { email: "target@example.com", code: `9${String(i).padStart(5, "0")}` })).body.error);
  assert.deepEqual(errors.slice(19), ["bad_code", "too_many", "too_many"]);
  assert.equal((await b.ask("POST", "account/session", { email: "target@example.com", code: "123456" })).body.error, "too_many");
});

test("when sign-in emails cannot be sent, the customer hears it", async () => {
  mail.refuse = Response.json({ error_code: "email_address_not_authorized" }, { status: 400 });
  assert.equal((await browser().ask("POST", "account/code", { email: "new@example.com" })).body.error, "no_email");
  mail.refuse = Response.json({ error_code: "over_email_send_rate_limit", msg: "you can only request this after 42 seconds." }, { status: 429 });
  assert.equal((await browser().ask("POST", "account/code", { email: "new@example.com" })).body.error, "wait");
  mail.refuse = null;
});

test("orders join the account by their private link, or by being signed in, and only once", async () => {
  const guest = await placed();
  const token = guest.auth.Authorization.slice(7);
  const a = browser();
  await a.signIn("orders@example.com");
  assert.equal((await a.ask("POST", "account/orders", { orders: [{ number: guest.number, token: "0".repeat(40) }, null, { number: 5 }] })).body.claimed, 0);
  assert.equal((await a.ask("POST", "account/orders", { orders: [{ number: guest.number, token }] })).body.claimed, 1);
  assert.equal((await a.ask("GET", "account")).body.customer!.contact!.city, "Bengaluru");
  const made = await a.ask("POST", "orders", request({ contact: { ...contact, city: "Mysuru" } }));
  const mine = (await a.ask("GET", "account/orders")).body.orders;
  assert.deepEqual(mine.map((o) => o.order.number), [made.body.order.number, guest.number]);
  assert.equal(mine[1]!.token, token);
  assert.ok(!("providerOrderId" in mine[0]!.order));
  assert.equal((await a.ask("GET", "account")).body.customer!.contact!.city, "Mysuru");

  const other = browser();
  await other.signIn("other@example.com");
  assert.equal((await other.ask("POST", "account/orders", { orders: [{ number: guest.number, token }] })).body.claimed, 0);
  assert.deepEqual((await other.ask("GET", "account/orders")).body.orders, []);
});

test("designs keep their pictures, and nobody else can reach either", async () => {
  const a = browser();
  await a.signIn("maker@example.com");
  const id = crypto.randomUUID();
  const first = await a.ask("PUT", `account/designs/${id}`, withPicture());
  assert.deepEqual([first.body.design.name, first.body.design.files], ["Team tee", [{ id: ART, name: "logo.png", original: true, uploaded: false }]]);
  const screen = { id: ART, src: "data:image/png;base64,AA", cutout: "kept as it is" };
  assert.equal((await a.ask("PUT", `account/files/${ART}/screen`, screen)).status, 200);
  assert.equal((await a.ask("PUT", `account/files/${ART}`, new TextEncoder().encode("<html>"))).body.error, "bad_file");
  assert.equal((await a.ask("PUT", `account/files/${ART}`, PNG)).status, 200);
  assert.equal((await a.ask("GET", "account/designs")).body.designs[0]!.files[0]!.uploaded, true);
  const back = await a.ask("GET", `account/files/${ART}`);
  assert.deepEqual(new Uint8Array(await back.raw.arrayBuffer()), PNG);
  assert.equal(back.raw.headers.get("Content-Disposition"), "attachment");
  assert.deepEqual(JSON.parse(await (await a.ask("GET", `account/files/${ART}/screen`)).raw.text()), screen);

  const b = browser();
  await b.signIn("nosy@example.com");
  assert.equal((await b.ask("GET", `account/files/${ART}`)).status, 404);
  assert.equal((await b.ask("DELETE", `account/designs/${id}`)).status, 200);
  assert.equal((await b.ask("PUT", `account/designs/${id}`, saved({ name: "Mine" }))).status, 200);
  assert.equal((await a.ask("GET", "account/designs")).body.designs[0]!.name, "Team tee");

  const second = crypto.randomUUID();
  await a.ask("PUT", `account/designs/${second}`, withPicture());
  await a.ask("DELETE", `account/designs/${id}`);
  assert.equal([...stored.keys()].filter((k) => k.startsWith("customers/")).length, 2, "still used by the second design");
  await a.ask("PUT", `account/designs/${second}`, saved());
  assert.equal([...stored.keys()].filter((k) => k.startsWith("customers/")).length, 0);
});

test("a design is checked like a cart item, and there is a limit", async () => {
  const a = browser();
  await a.signIn("many@example.com");
  const put = async (body: unknown, id: string = crypto.randomUUID()) => (await a.ask("PUT", `account/designs/${id}`, body)).body.error;
  assert.equal(await put(saved({ slug: "gold-bar" })), "not_available");
  assert.equal(await put(saved({ design: { front: [picture], back: [] } })), "bad_order");
  assert.equal(await put(saved(), "../../x"), "not_found");
  assert.equal(await put(saved(), "abc"), "bad_order");
  const { rows } = await pg.query<{ id: string }>("select id from public.customers where email = 'many@example.com'");
  await pg.query("insert into public.saved_designs (customer_id, id, name, slug, details) select $1, gen_random_uuid(), 'x', 'x', '{}' from generate_series(1, 99)", [rows[0]!.id]);
  const last = crypto.randomUUID();
  assert.equal(await put(saved(), last), undefined);
  assert.equal(await put(saved()), "full");
  assert.equal(await put(saved({ name: "Renamed" }), last), undefined);
});
