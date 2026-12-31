"use client";

import Link from "next/link";
import { ViewTransition } from "react";
import type { Product } from "@/lib/catalog";
import type { Art } from "@/lib/design";
import { formatPrice, lowestPrice } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import { ProductPreview } from "./ProductPreview";

const SHOWN = 5;

export function ProductCard({ product, art, colour }: { product: Product; art?: Art | null; colour?: string }) {
  const chosen = useStore((s) => s.colours[product.slug]);
  const shown = colour ?? chosen ?? product.colours[0]!.id;
  return (
    <article data-rise data-tilt className="group relative transition-transform duration-150 active:scale-[0.97]">
      {/* The picture grows into the one on the product page, and glides when the shop is filtered. */}
      <ViewTransition name={`picture-${product.slug}`} share="picture" update="picture" default="none">
        <div className="tilt overflow-hidden rounded-panel bg-soft p-2 md:p-4">
          <ProductPreview small lazy product={product} colour={shown} art={art} className="aspect-square w-full transition-transform duration-300 ease-out group-hover:scale-[1.04]" />
        </div>
      </ViewTransition>
      <h3 className="mt-3 text-base leading-snug md:text-lg">
        <Link href={`/products/${product.slug}/`} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">
          {product.name}
        </Link>
      </h3>
      <p className="mt-0.5 text-[0.9375rem] text-quiet">
        From <span className="font-semibold text-ink">{formatPrice(lowestPrice(product, 1))}</span> for one
        <span className="block">From {formatPrice(lowestPrice(product, 50))} each for 50</span>
      </p>
      <ul className="mt-2 flex items-center gap-1" aria-label={`${product.colours.length} colours`}>
        {product.colours.slice(0, SHOWN).map((c) => (
          <li key={c.id} className="size-3.5 rounded-full border border-black/25" style={{ background: c.hex }} />
        ))}
        {product.colours.length > SHOWN && <li className="ml-0.5 text-sm text-quiet">+{product.colours.length - SHOWN}</li>}
      </ul>
    </article>
  );
}
