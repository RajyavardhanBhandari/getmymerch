import type { Customer, SavedDesign } from "../checkout";
import type { AccountDatabase, DesignToSave, EmailCodes, Files, Order, SessionKeeper } from "../../../server/ports.ts";

// Accounts in previews: kept in this browser, and every emailed code is DEMO_CODE because no email is sent.

export const DEMO_CODE = "123456";
const KEY = "getmymerch-demo-account";
const SESSION = "getmymerch-demo-session";

type Design = SavedDesign;
type Saved = { customers: Record<string, Customer>; owners: Record<string, string>; designs: Record<string, Design[]>; sessions: Record<string, string> };
let memory: Saved = { customers: {}, owners: {}, designs: {}, sessions: {} };
const read = (): Saved => {
  try { memory = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? memory; } catch { /* storage is blocked, so this visit only */ }
  return memory;
};
const change = <T>(act: (s: Saved) => T): T => {
  const saved = read();
  const answer = act(saved);
  memory = saved;
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* as above */ }
  return answer;
};

const signedIn = (s: Saved, id: string | undefined) => (id && s.customers[id] ? { id, ...s.customers[id] } : null);
/** Pictures of `before` that no design of this customer uses now. */
const unused = (before: Design[], now: Design[]) => {
  const kept = new Set(now.flatMap((d) => d.files.map((f) => f.id)));
  return [...new Set(before.flatMap((d) => d.files.map((f) => f.id)))].filter((id) => !kept.has(id));
};

export const demoAccounts = (order: (number: string) => Order | null): AccountDatabase => ({
  allowSignInTry: async () => true,
  startSession: async (id, email, hash) => change((s) => { s.customers[id] ??= { email, contact: null }; s.sessions[hash] = id; return signedIn(s, id)!; }),
  getSession: async (hash) => { const s = read(); return signedIn(s, s.sessions[hash]); },
  endSession: async (hash) => change((s) => { delete s.sessions[hash]; }),
  claimOrder: async (customer, number) => change((s) => {
    if (s.owners[number] || !order(number)) return false;
    s.owners[number] = customer;
    s.customers[customer]!.contact = order(number)!.contact;
    return true;
  }),
  orders: async (customer) => Object.entries(read().owners).filter(([, who]) => who === customer).flatMap(([n]) => order(n) ?? []).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  designs: async (customer) => read().designs[customer] ?? [],
  saveDesign: async (customer, { details, ...design }: DesignToSave, max) => change((s) => {
    const before = s.designs[customer] ?? [];
    const others = before.filter((d) => d.id !== design.id);
    if (others.length >= max) return "full";
    const had = new Set(before.flatMap((d) => d.files).filter((f) => f.uploaded).map((f) => f.id));
    s.designs[customer] = [{ ...design, ...details, updatedAt: new Date().toISOString(), files: design.files.map((f) => ({ ...f, uploaded: had.has(f.id) })) }, ...others];
    return unused(before, s.designs[customer]);
  }),
  deleteDesign: async (customer, id) => change((s) => {
    const before = s.designs[customer] ?? [];
    s.designs[customer] = before.filter((d) => d.id !== id);
    return unused(before, s.designs[customer]);
  }),
  designFile: async (customer, id) => {
    const file = read().designs[customer]?.flatMap((d) => d.files).find((f) => f.id === id);
    return file ? { id, name: file.name, uploaded: file.uploaded, stored: 0 } : null;
  },
  designFileUploaded: async (customer, id) => change((s) => { for (const f of s.designs[customer]?.flatMap((d) => d.files) ?? []) if (f.id === id) f.uploaded = true; }),
});

export const demoCodes: EmailCodes = {
  send: async () => "sent",
  check: async (email, code) => (code === DEMO_CODE ? { id: email, email } : null),
};

let session: string | null = null;
export const demoSession: SessionKeeper = {
  read: () => { try { return localStorage.getItem(SESSION) ?? session; } catch { return session; } },
  write: (_headers, token) => {
    session = token;
    try { if (token) localStorage.setItem(SESSION, token); else localStorage.removeItem(SESSION); } catch { /* this visit only */ }
  },
};

// Pictures go into their own IndexedDB, because localStorage is too small for them.
const kept = new Map<string, Blob>();
let opening: Promise<IDBDatabase> | undefined;
const open = () => (opening ??= new Promise((resolve, reject) => {
  const request = indexedDB.open("getmymerch-demo", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("files");
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
}));
const run = async <T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>) => {
  const request = act((await open()).transaction("files", mode).objectStore("files"));
  return new Promise<T>((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
};
export const demoFiles: Files = {
  put: async (path, bytes, type) => {
    const blob = new Blob([bytes], { type });
    kept.set(path, blob);
    await run("readwrite", (s) => s.put(blob, path)).catch(() => undefined);
  },
  get: async (path) => kept.get(path) ?? (await run<Blob | undefined>("readonly", (s) => s.get(path)).catch(() => undefined)) ?? null,
  remove: async (paths) => { for (const p of paths) { kept.delete(p); await run("readwrite", (s) => s.delete(p)).catch(() => undefined); } },
};
