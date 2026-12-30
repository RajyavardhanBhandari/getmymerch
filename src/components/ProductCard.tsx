"use client";

import Link from "next/link";
import type { Product } from "@/lib/catalog";
import type { Art } from "@/lib/design";
import { formatPrice, lowestPrice } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import { ProductPreview } from "./ProductPreview";

export function ProductCard({ product, art, colour }: { product: Product; art?: Art | null; colour?: string }) {
  const chosen = useStore((s) => s.colours[product.slug]);
  const shown = colour ?? chosen ?? product.colours[0]!.id;
  return (
    <article className="group relative">
      <div className="rounded-panel bg-soft p-5 md:p-7">
        <ProductPreview product={product} colour={shown} art={art} className="aspect-square w-full" />
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <h3 className="text-lg md:text-xl">
          <Link href={`/products/${product.slug}/`} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>
        <ul className="mt-1.5 flex gap-1" aria-label={`${product.colours.length} colours`}>
          {product.colours.map((c) => (
            <li key={c.id} className="size-3.5 rounded-full border border-black/25" style={{ background: c.hex }} />
          ))}
        </ul>
      </div>
      <p className="mt-1 text-quiet">
        <span className="font-semibold text-ink">From {formatPrice(lowestPrice(product, 1))}</span> for one, {formatPrice(lowestPrice(product, 50))} each for 50
      </p>
    </article>
  );
}
