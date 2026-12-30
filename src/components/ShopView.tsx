"use client";

import { useState } from "react";
import { CATEGORIES, PRODUCTS, categoryAnchor } from "@/lib/catalog";
import { useHash } from "@/lib/nav";
import { lowestPrice } from "@/lib/pricing";
import { SAMPLES } from "@/lib/samples";
import { update, useStore } from "@/lib/store";
import { ArtworkField, artFromUpload, useUpload } from "./ArtworkField";
import { ProductCard } from "./ProductCard";

const anchor = categoryAnchor;
const ALL_COLOURS = [...new Map(PRODUCTS.flatMap((p) => p.colours).map((c) => [c.id, c])).values()];

export function ShopView() {
  const hash = useHash();
  const [picked, setPicked] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [colour, setColour] = useState("");
  const [sort, setSort] = useState("featured");
  const [showArt, setShowArt] = useState(true);
  const art = useStore((s) => s.art);
  const upload = useUpload((artwork) => update(() => ({ art: artFromUpload(artwork) })));

  const category = picked ?? CATEGORIES.find((c) => anchor(c) === hash) ?? "All";
  const words = query.trim().toLowerCase();
  const found = PRODUCTS.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      (!colour || p.colours.some((c) => c.id === colour)) &&
      `${p.name} ${p.category} ${p.line} ${[...p.details.map((d) => d.value), ...p.qualities.map((x) => `${x.name} ${x.gsm ?? ""} gsm`)].join(" ")}`.toLowerCase().includes(words),
  );
  const price = (i: number) => lowestPrice(found[i]!, 1);
  const order = found.map((_, i) => i);
  if (sort !== "featured") order.sort((a, b) => (sort === "low" ? price(a) - price(b) : price(b) - price(a)));

  const reset = () => { setPicked("All"); setQuery(""); setColour(""); };

  return (
    <div className="wrap pt-10 pb-20 md:pt-14 md:pb-28">
      <div className="grid items-end gap-6 md:grid-cols-2 md:gap-12">
        <div>
          <h1>Shop</h1>
          <p className="mt-3 text-lg text-quiet">{art ? "Your artwork is on every product below." : "These show sample words. Add your artwork once and see it on every product."}</p>
        </div>
        <div>
          <ArtworkField upload={upload} />
          {art && (
            <label className="mt-3 flex min-h-11 w-fit items-center gap-3 font-medium">
              <input type="checkbox" checked={showArt} onChange={(e) => setShowArt(e.target.checked)} />
              Show my artwork
            </label>
          )}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3 border-y border-line py-4">
        <div role="group" aria-label="Product type" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 max-md:w-screen md:mx-0 md:mr-auto md:px-0">
          {["All", ...CATEGORIES].map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setPicked(c)} className="min-h-11 shrink-0 rounded-control border border-ink/25 px-4 font-medium hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">
              {c}
            </button>
          ))}
        </div>
        <input type="search" aria-label="Search products" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} className="field md:w-36" />
        <select aria-label="Colour" value={colour} onChange={(e) => setColour(e.target.value)} className="field flex-1 md:w-36 md:flex-none">
          <option value="">Any colour</option>
          {ALL_COLOURS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className="field flex-1 md:w-44 md:flex-none">
          <option value="featured">Featured first</option>
          <option value="low">Lowest price first</option>
          <option value="high">Highest price first</option>
        </select>
      </div>

      <p role="status" className="mt-5 text-quiet">{found.length} {found.length === 1 ? "product" : "products"}</p>
      {found.length ? (
        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-3 md:gap-x-5 md:gap-y-12 lg:grid-cols-4">
          {order.map((i) => {
            const p = found[i]!;
            return <ProductCard key={p.slug} product={p} art={art ? (showArt ? art : null) : SAMPLES[p.slug]?.art} colour={p.colours.some((c) => c.id === colour) ? colour : art ? undefined : SAMPLES[p.slug]?.colour} />;
          })}
        </div>
      ) : (
        <div className="mt-6 rounded-panel bg-soft p-8">
          <p className="font-display text-xl font-semibold">No products match those choices.</p>
          <button type="button" onClick={reset} className="btn btn-quiet mt-4">Show all products</button>
        </div>
      )}
    </div>
  );
}
