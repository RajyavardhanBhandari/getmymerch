"use client";

import { LayoutGrid } from "lucide-react";
import { useState } from "react";
import { CATEGORIES, PRODUCTS, type Product } from "@/lib/catalog";
import { fitLayers, type Layer } from "@/lib/design";
import { Sheet } from "../app/Sheet";
import { ProductPreview } from "../ProductPreview";

const BOX = "w-full rounded-control border border-ink/20 p-1 transition-transform duration-150 hover:border-ink active:scale-95 aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink";

/** Changes the product under the design. A short row of similar ones, and every product in a panel. */
export function ProductPicker({ product, layers, onPick }: { product: Product; layers: Layer[]; onPick: (slug: string) => void }) {
  const [all, setAll] = useState(false);
  const near = [product, ...PRODUCTS.filter((p) => p !== product && p.category === product.category), ...PRODUCTS.filter((p) => p.category !== product.category)].slice(0, 11);
  const card = (p: Product) => (
    <button type="button" aria-pressed={p === product} onClick={() => { setAll(false); if (p !== product) onPick(p.slug); }} className={BOX}>
      <ProductPreview small lazy product={p} colour={p.colours[0]!.id} layers={p === product ? layers : fitLayers(layers, p.areas.front!, false)} className="aspect-square w-full rounded-[5px] bg-soft" />
      <span className="block truncate px-0.5 py-1 text-xs">{p.name}</span>
    </button>
  );
  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base tracking-normal md:text-base">Product</h2>
        <button type="button" aria-haspopup="dialog" onClick={() => setAll(true)} className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4"><LayoutGrid size={18} aria-hidden /> All {PRODUCTS.length}</button>
      </div>
      <ul className="-mx-5 mt-1 grid snap-x auto-cols-[6.25rem] grid-flow-col gap-2 scroll-px-5 overflow-x-auto px-5 pb-2 md:-mx-6 md:scroll-px-6 md:grid-rows-2 md:px-6">
        {near.map((p) => <li key={p.slug} className="snap-start">{card(p)}</li>)}
      </ul>
      {all && (
        <Sheet title="Change product" onClose={() => setAll(false)}>
          {CATEGORIES.map((c) => (
            <section key={c} className="mb-6">
              <h3 className="font-sans text-base tracking-normal text-quiet">{c}</h3>
              <ul className="mt-2 grid grid-cols-3 gap-2">{PRODUCTS.filter((p) => p.category === c).map((p) => <li key={p.slug}>{card(p)}</li>)}</ul>
            </section>
          ))}
        </Sheet>
      )}
    </div>
  );
}
