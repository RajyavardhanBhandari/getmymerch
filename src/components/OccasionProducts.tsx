"use client";

import { getProduct } from "@/lib/catalog";
import type { Occasion } from "@/lib/occasions";
import { SAMPLES } from "@/lib/samples";
import { useStore } from "@/lib/store";
import { ProductCard } from "./ProductCard";

/** Products with the reason each one suits the occasion. They wear the visitor's artwork once there is some. */
export function OccasionProducts({ picks }: { picks: Occasion["products"] }) {
  const art = useStore((s) => s.art);
  return (
    <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-3 md:gap-x-5 md:gap-y-12">
      {picks.map(({ slug, why }) => (
        <div key={slug}>
          <ProductCard product={getProduct(slug)!} art={art ?? SAMPLES[slug]!.art} colour={art ? undefined : SAMPLES[slug]!.colour} />
          <p className="mt-2 text-[0.9375rem]">{why}</p>
        </div>
      ))}
    </div>
  );
}
