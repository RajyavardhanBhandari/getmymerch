"use client";

import Link from "next/link";
import { useState } from "react";
import { getProduct } from "@/lib/catalog";
import { EMPTY_DESIGN, artToLayer, type Art } from "@/lib/design";
import { getState, update, useStore } from "@/lib/store";
import { ArtworkField, artFromUpload, useUpload } from "../ArtworkField";
import { ProductPreview } from "../ProductPreview";
import { Swatches } from "../Swatches";

const tee = getProduct("classic-t-shirt")!;
const OPENING: Art = { type: "text", text: "yours.", font: "space", color: "auto", aspect: 2.78 };

/** Carries the hero artwork into the studio unless it is already on the saved design. */
function openInStudio() {
  const { art, designs } = getState();
  if (!art) return;
  const current = designs[tee.slug] ?? EMPTY_DESIGN;
  const there = current.front.some((l) =>
    art.type === "image" ? l.type === "image" && l.artworkId === art.artworkId : l.type === "text" && l.text === art.text,
  );
  if (there) return;
  const design = { ...current, front: [artToLayer(art, tee.areas.front!)] };
  update((s) => ({ designs: { ...s.designs, [tee.slug]: design } }));
}

export function Hero() {
  const art = useStore((s) => s.art);
  const colour = useStore((s) => s.colours[tee.slug]) ?? "orange";
  const upload = useUpload((artwork) => update(() => ({ art: artFromUpload(artwork) })));
  const [over, setOver] = useState(false);

  return (
    <section
      className={`overflow-hidden transition-colors duration-200 ${over ? "bg-blue/15" : "bg-soft"}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); void upload.add(e.dataTransfer.files[0]); }}
    >
      <div className="wrap grid items-center gap-x-10 pt-8 pb-10 md:min-h-[640px] md:grid-cols-[1fr_1.08fr] md:py-10">
        <div>
          <h1 className="md:text-7xl">Make it yours.</h1>
          <p className="mt-4 max-w-[40ch] text-lg md:mt-6 md:text-xl">
            Add your logo or type a name, and see it on the <span className="whitespace-nowrap">T-shirt</span> straight away.
          </p>
          <div className="mt-5 max-w-[520px] md:mt-8">
            <ArtworkField upload={upload} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={`/studio/${tee.slug}/`} onClick={openInStudio} className="btn btn-primary max-sm:w-full">
              Design this T-shirt
            </Link>
            <Link href="/shop/" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 max-sm:mx-auto">
              Shop products
            </Link>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[620px] max-md:mt-2">
          {/* The sweep from the brand emblem, drawn around the product. */}
          <svg viewBox="0 0 620 620" aria-hidden className="absolute inset-0 size-full overflow-visible" fill="none" strokeLinecap="round">
            <path d="M92 470C-4 330 30 150 180 62" stroke="#2563EB" strokeWidth="24" />
            <path d="M548 420C612 296 586 160 486 78" stroke="#2563EB" strokeWidth="24" />
            <path d="M112 548C232 640 420 634 536 516" stroke="#FF6B35" strokeWidth="24" />
          </svg>
          <ProductPreview
            product={tee}
            colour={colour}
            art={art ?? OPENING}
            settle={art?.type === "image" ? art.artworkId : "text"}
            className="relative aspect-square w-full"
            label={`T-shirt showing ${art ? "your artwork" : "the word “yours.”"}`}
          />
          <div className="relative mx-auto mt-5 w-fit rounded-full bg-white p-1">
            <Swatches product={tee} name="hero-colour" value={colour} onChange={(id) => update((s) => ({ colours: { ...s.colours, [tee.slug]: id } }))} />
          </div>
        </div>
      </div>
    </section>
  );
}
