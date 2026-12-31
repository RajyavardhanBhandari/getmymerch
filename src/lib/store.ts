"use client";

import { useSyncExternalStore } from "react";
import type { CartLine } from "./cart";
import type { Art, Artwork, Design } from "./design";
import type { Options } from "./pricing";
import { fromOlder, toSave } from "./saved";

// Everything a guest makes stays in this browser (IndexedDB, because artwork is too
// large for localStorage). Nothing is uploaded until accounts and orders exist.

type State = {
  /** False until saved work has been read back. */
  ready: boolean;
  /** Shown on every product during this visit. Not saved. */
  art: Art | null;
  artworks: Record<string, Artwork>;
  designs: Record<string, Design>;
  colours: Record<string, string>;
  options: Record<string, Options>;
  cart: CartLine[];
};

const EMPTY: State = { ready: false, art: null, artworks: {}, designs: {}, colours: {}, options: {}, cart: [] };

let state = EMPTY;
let started = false;
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let channel: BroadcastChannel | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

let dbPromise: Promise<IDBDatabase> | undefined;
const openDb = () =>
  (dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("getmymerch", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("state");
      request.result.createObjectStore("originals");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));

async function run<T>(store: string, mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = act(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

async function dropUnusedOriginals() {
  const keep = state.artworks;
  const ids = await run("originals", "readonly", (s) => s.getAllKeys());
  for (const id of ids) if (!keep[String(id)]) await run("originals", "readwrite", (s) => s.delete(id));
}

async function load(first = false) {
  try {
    let saved = (await run("state", "readonly", (s) => s.get("v2"))) as Partial<State> | undefined;
    if (!saved) {
      const old = (await run("state", "readonly", (s) => s.get("v1"))) as Partial<State> | undefined;
      if (old) {
        saved = fromOlder({ ...EMPTY, ...old });
        await run("state", "readwrite", (s) => s.put(saved, "v2"));
        await run("state", "readwrite", (s) => s.delete("v1"));
      }
    }
    // Artwork on show in this tab stays while saved work is read again.
    const { art, artworks } = state;
    state = { ...EMPTY, ...saved, art, artworks: { ...saved?.artworks, ...(art?.type === "image" && artworks[art.artworkId] && { [art.artworkId]: artworks[art.artworkId]! }) }, ready: true };
    if (first) void dropUnusedOriginals().catch(() => undefined);
  } catch {
    // Private windows can refuse storage. The shop still works for this visit.
    state = { ...state, ready: true };
  }
  emit();
}

async function save() {
  saveTimer = undefined;
  const { ready: _ready, ...rest } = state;
  void _ready;
  try {
    await run("state", "readwrite", (s) => s.put(toSave(rest), "v2"));
    channel?.postMessage("saved");
  } catch {
    // Storage is full or blocked; the current visit carries on.
  }
}

/** For just before leaving the page, when a save on the way out can be cut short. */
export async function saveNow() {
  clearTimeout(saveTimer);
  await save();
}

const saveSoon = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 250);
};

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  void load(true);
  if ("BroadcastChannel" in window) {
    channel = new BroadcastChannel("getmymerch");
    // Another tab changed the cart or a design; follow it unless this tab has unsaved work.
    channel.onmessage = () => { if (!saveTimer) void load(); };
  }
  addEventListener("pagehide", () => { if (saveTimer) { clearTimeout(saveTimer); void save(); } });
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  start();
  return () => void listeners.delete(fn);
};

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state), () => select(EMPTY));
}

export const getState = () => state;

export function update(change: (s: State) => Partial<State>) {
  state = { ...state, ...change(state) };
  emit();
  saveSoon();
}

export async function addArtwork(artwork: Artwork, original: File) {
  update((s) => ({ artworks: { ...s.artworks, [artwork.id]: artwork } }));
  await run("originals", "readwrite", (s) => s.put(original, artwork.id)).catch(() => undefined);
}

/** The untouched file behind an artwork, if this browser still has it. */
export const getOriginal = (id: string): Promise<File | undefined> =>
  run("originals", "readonly", (s) => s.get(id) as IDBRequest<File | undefined>).catch(() => undefined);
