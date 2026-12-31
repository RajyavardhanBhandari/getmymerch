"use client";

import { ImageUp, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { startTransition, useDeferredValue, useEffect, useState } from "react";
import { CATEGORIES, PRODUCTS, categoryAnchor, categoryPath, type Category } from "@/lib/catalog";
import { useHash } from "@/lib/nav";
import { lowestPrice } from "@/lib/pricing";
import { SAMPLES } from "@/lib/samples";
import { update, useStore } from "@/lib/store";
import { Sheet } from "./app/Sheet";
import { ArtworkField, artFromUpload, useUpload } from "./ArtworkField";
import { Keep } from "./Keep";
import { ProductCard } from "./ProductCard";

const ALL_COLOURS = [...new Map(PRODUCTS.flatMap((p) => p.colours).map((c) => [c.id, c])).values()];
const SORTS = [["featured", "Featured first"], ["low", "Lowest price first"], ["high", "Highest price first"]] as const;
const CHIP = "min-h-11 shrink-0 rounded-full border border-ink/25 px-4 font-medium transition-transform duration-150 hover:border-ink active:scale-95 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white aria-[current]:border-ink aria-[current]:bg-ink aria-[current]:text-white";

/** The choices made here, so coming back from a product finds the shop as it was left. */
const FRESH = { picked: null as { hash: string; name: string } | null, typed: "", colour: "", sort: "featured" };
const keptFor: Record<string, typeof FRESH> = {};

/** The whole shop, or the page of one product type when `only` is given. */
export function ShopView({ only }: { only?: { category: Category; heading: string; intro: string } }) {
  const hash = useHash();
  const place = only?.category ?? "All";
  const kept = keptFor[place] ?? FRESH;
  const [picked, setPicked] = useState(kept.picked);
  const [typed, setQuery] = useState(kept.typed);
  const [colour, setColour] = useState(kept.colour);
  const [sort, setSort] = useState(kept.sort);
  useEffect(() => { keptFor[place] = { picked, typed, colour, sort }; }, [place, picked, typed, colour, sort]);
  const [showArt, setShowArt] = useState(true);
  const [open, setOpen] = useState<"filter" | "art" | null>(null);
  const art = useStore((s) => s.art);
  const upload = useUpload((artwork) => update(() => ({ art: artFromUpload(artwork) })));
  // Typing stays instant; the products follow, and glide to their new places.
  const query = useDeferredValue(typed);

  // A choice made here lasts until a link opens another product type.
  const category = only?.category ?? (picked?.hash === hash ? picked.name : undefined) ?? CATEGORIES.find((c) => categoryAnchor(c) === hash) ?? "All";
  const words = query.trim().toLowerCase();
  const found = PRODUCTS.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      (!colour || p.colours.some((c) => c.id === colour)) &&
      `${p.name} ${p.category} ${p.line} ${[...p.details.map((d) => d.value), ...p.qualities.map((x) => `${x.name} ${x.gsm ?? ""} gsm`)].join(" ")}`.toLowerCase().includes(words),
  );
  if (sort !== "featured") {
    const price = new Map(found.map((p) => [p, lowestPrice(p, 1)]));
    found.sort((a, b) => (price.get(a)! - price.get(b)!) * (sort === "low" ? 1 : -1));
  }

  const pick = (name: string) => startTransition(() => setPicked({ hash, name }));
  const paint = (id: string) => startTransition(() => setColour(id));
  const order = (id: string) => startTransition(() => setSort(id));
  const reset = () => { setQuery(""); startTransition(() => { setPicked({ hash, name: "All" }); setColour(""); }); };
  const active = Number(!!colour) + Number(sort !== "featured");

  const artField = (
    <>
      <ArtworkField upload={upload} />
      {art && (
        <label className="mt-3 flex min-h-11 w-fit items-center gap-3 font-medium">
          <input type="checkbox" checked={showArt} onChange={(e) => setShowArt(e.target.checked)} />
          Show my artwork
        </label>
      )}
    </>
  );

  return (
    <div className="wrap pt-5 pb-20 md:pt-14 md:pb-28">
      <div className="grid items-end gap-6 md:grid-cols-2 md:gap-12">
        <div className={`flex justify-between gap-4 md:block ${only ? "flex-col items-start" : "items-center"}`}>
          <h1 className={only && "max-md:text-3xl"}><Keep text={only?.heading ?? "Shop"} /></h1>
          {only && <p className="text-lg text-quiet md:hidden">{only.intro}</p>}
          <button type="button" onClick={() => setOpen("art")} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-blue px-4 font-semibold text-white active:bg-blue-deep md:hidden">
            <ImageUp size={18} aria-hidden /> {art ? "Your artwork" : "Add your logo"}
          </button>
          <p className="mt-3 text-lg text-quiet max-md:hidden">{only && `${only.intro} `}{art ? "Your artwork is on every product below." : "These show sample words. Add your artwork once and see it on every product."}</p>
        </div>
        <div className="max-md:hidden">{artField}</div>
      </div>

      <div className="shop-bar sticky top-14 z-20 -mx-5 mt-4 border-b border-line bg-white px-5 pt-1 pb-3 md:static md:mx-0 md:mt-8 md:flex md:flex-wrap md:items-center md:gap-3 md:border-t md:px-0 md:py-4">
        <div className="flex gap-2 md:order-2">
          <label className="relative flex-1">
            <Search size={19} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-quiet" />
            <input type="search" aria-label="Search products" placeholder={`Search ${only ? PRODUCTS.filter((p) => p.category === category).length : PRODUCTS.length} products`} value={typed} onChange={(e) => setQuery(e.target.value)} className="field !pl-11 md:w-56" />
          </label>
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen("filter")} className="relative grid size-12 shrink-0 place-items-center rounded-control border border-ink/30 active:bg-soft md:hidden">
            <SlidersHorizontal size={21} aria-hidden /><span className="sr-only">Colour and order</span>
            {active > 0 && <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-orange text-xs font-semibold">{active}</span>}
          </button>
        </div>
        <div role="group" aria-label="Product type" className="-mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:mt-0 md:w-full md:flex-wrap md:px-0">
          {(["All", ...CATEGORIES] as const).map((c) => (
            // Real links, so each type can be opened in a tab and found by Google. In the shop a plain tap filters in place.
            <Link
              key={c}
              href={c === "All" ? "/shop/" : categoryPath(c)}
              aria-current={category === c ? (only ? "page" : "true") : undefined}
              onClick={(e) => { if (!only && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); pick(c); } }}
              className={`${CHIP} inline-flex items-center`}
            >
              {c}
            </Link>
          ))}
        </div>
        <select aria-label="Colour" value={colour} onChange={(e) => paint(e.target.value)} className="field order-2 !w-40 max-md:hidden">
          <option value="">Any colour</option>
          {ALL_COLOURS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => order(e.target.value)} className="field order-2 !w-48 max-md:hidden">
          {SORTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>

      <p role="status" className="mt-4 text-quiet md:mt-5">{found.length} {found.length === 1 ? "product" : "products"}</p>
      {found.length ? (
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-9 md:mt-5 md:grid-cols-3 md:gap-x-5 md:gap-y-12 lg:grid-cols-4">
          {found.map((p) => (
            <ProductCard key={p.slug} product={p} art={art ? (showArt ? art : null) : SAMPLES[p.slug]?.art} colour={p.colours.some((c) => c.id === colour) ? colour : art ? undefined : SAMPLES[p.slug]?.colour} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-panel bg-soft p-8">
          <p className="font-display text-xl font-semibold">No products match those choices.</p>
          <button type="button" onClick={reset} className="btn btn-quiet mt-4">Show all products</button>
        </div>
      )}

      {open === "art" && (
        <Sheet title="Put your artwork on everything" onClose={() => setOpen(null)}>
          <p className="mb-4 text-quiet">Add it once and see it on every product in the shop.</p>
          {artField}
        </Sheet>
      )}
      {open === "filter" && (
        <Sheet title="Colour and order" onClose={() => setOpen(null)}>
          <div role="group" aria-label="Colour" className="grid grid-cols-5 gap-x-1 gap-y-3 pt-1">
            {ALL_COLOURS.map((c) => (
              <button key={c.id} type="button" aria-pressed={colour === c.id} onClick={() => paint(colour === c.id ? "" : c.id)} className="group flex flex-col items-center gap-1 text-xs">
                <span className="grid size-12 place-items-center rounded-full ring-ink group-aria-pressed:ring-2"><span className="size-9 rounded-full border border-black/25" style={{ background: c.hex }} /></span>
                {c.name}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Order" className="mt-6 grid gap-2">
            {SORTS.map(([id, label]) => <button key={id} type="button" aria-pressed={sort === id} onClick={() => order(id)} className={CHIP}>{label}</button>)}
          </div>
          <button type="button" onClick={() => setOpen(null)} className="btn btn-primary mt-6 w-full">Show {found.length} {found.length === 1 ? "product" : "products"}</button>
        </Sheet>
      )}
    </div>
  );
}
