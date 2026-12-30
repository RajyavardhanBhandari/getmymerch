"use client";

import Link from "next/link";
import { CATEGORIES, PRODUCTS } from "@/lib/catalog";
import type { Art } from "@/lib/design";
import { useStore } from "@/lib/store";
import { ProductCard } from "../ProductCard";

const sample = (text: string, font: string, aspect: number, color = "auto"): Art => ({ type: "text", text, font, color, aspect });

const SAMPLES: Record<string, { art: Art; colour: string }> = {
  "classic-t-shirt": { colour: "blue", art: sample("BATCH OF\n2027", "anton", 1.62, "#B7F34A") },
  "polo-t-shirt": { colour: "maroon", art: sample("Café\nMonsoon", "lobster", 1.55) },
  "pullover-hoodie": { colour: "black", art: sample("chai first,\ncode later", "space", 2.4, "#FF6B35") },
  "crew-sweatshirt": { colour: "grey", art: sample("SUNDAY\nRUN CLUB", "archivo", 2.4) },
  "baseball-cap": { colour: "white", art: sample("NIGHT OWLS", "bebas", 3.5, "#2563EB") },
  "cotton-tote-bag": { colour: "natural", art: sample("more books,\nplease", "playfair", 2.5) },
};

export function Range() {
  const art = useStore((s) => s.art);
  return (
    <section className="wrap py-20 md:py-28">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <h2>{art ? "Your artwork on everything" : "One design, the whole range"}</h2>
          <p className="mt-3 text-lg text-quiet">
            {art ? "This is what you added, on all six products." : "These are sample designs. Add yours above and it appears on all six products."}
          </p>
        </div>
        <ul className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <li key={c}>
              <Link href={`/shop/#${c.split(" ")[0]!.toLowerCase()}`} className="inline-flex min-h-11 items-center rounded-control border border-ink/25 px-4 font-medium hover:border-ink">{c}</Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS.map((p) => (
          <ProductCard key={p.slug} product={p} art={art ?? SAMPLES[p.slug]?.art} colour={art ? undefined : SAMPLES[p.slug]?.colour} />
        ))}
      </div>
    </section>
  );
}
