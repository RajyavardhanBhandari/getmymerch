"use client";

import Link from "next/link";
import { CATEGORIES, PRODUCTS, categoryAnchor, getProduct } from "@/lib/catalog";
import { SAMPLES } from "@/lib/samples";
import { update, useStore } from "@/lib/store";
import { ProductCard } from "../ProductCard";
import { ProductPreview } from "../ProductPreview";

const FACES: Record<string, [slug: string, colour: string]> = {
  "T-shirts and polos": ["polo-t-shirt", "sky"],
  "Hoodies and sweatshirts": ["pullover-hoodie", "maroon"],
  "Caps and aprons": ["baseball-cap", "black"],
  Bags: ["cotton-tote-bag", "natural"],
  Drinkware: ["ceramic-mug", "blue"],
  "Desk and stationery": ["hardcover-notebook", "orange"],
  "Badges and keychains": ["metal-keychain", "red"],
  Tech: ["wireless-charger", "sky"],
  "Home and gifts": ["cushion", "yellow"],
};

const FEATURED = [
  "classic-t-shirt", "pullover-hoodie", "ceramic-mug", "baseball-cap",
  "backpack", "polo-t-shirt", "steel-bottle", "joining-kit",
];

export function Categories() {
  return (
    <nav aria-label="Product types" className="wrap pt-10 md:pt-14">
      <ul data-near className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-9 md:gap-4 md:overflow-visible md:px-0">
        {CATEGORIES.map((c) => {
          const [slug, colour] = FACES[c]!;
          return (
            <li key={c} className="w-28 shrink-0 md:w-auto">
              <Link href={`/shop/#${categoryAnchor(c)}`} className="group block text-center">
                <span className="block rounded-panel bg-soft p-2 transition-colors duration-200 group-hover:bg-line">
                  <ProductPreview small lazy product={getProduct(slug)!} colour={colour} className="aspect-square w-full" />
                </span>
                <span className="mt-2 block text-[0.9375rem] leading-tight font-medium underline-offset-4 group-hover:underline">{c}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Range() {
  const art = useStore((s) => s.art);
  return (
    <section className="wrap py-16 md:py-24">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <div>
          <h2>{art ? "Your artwork on everything" : "One design, the whole range"}</h2>
          <p className="mt-3 max-w-[56ch] text-lg text-quiet">
            {art ? "This is what you added. Open any product to change its size and place." : "These are sample designs. Add yours above and it appears on every product."}
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6">
          {art && <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => update(() => ({ art: null }))}>Remove it from all</button>}
          <Link href="/shop/" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">See all {PRODUCTS.length} products</Link>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-9 md:mt-10 md:grid-cols-4 md:gap-x-5 md:gap-y-12">
        {FEATURED.map((slug) => (
          <ProductCard key={slug} product={getProduct(slug)!} art={art ?? SAMPLES[slug]!.art} colour={art ? undefined : SAMPLES[slug]!.colour} />
        ))}
      </div>
    </section>
  );
}
