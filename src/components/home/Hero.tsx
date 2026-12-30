"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { preload } from "react-dom";
import { getProduct } from "@/lib/catalog";
import { EMPTY_DESIGN, artToLayer, type Art } from "@/lib/design";
import { getState, update, useStore } from "@/lib/store";
import { ArtworkField, artFromUpload, useUpload } from "../ArtworkField";
import { productImage } from "../Garment";
import { ProductPreview } from "../ProductPreview";
import { Swatches } from "../Swatches";

const tee = getProduct("classic-t-shirt")!;
const LAYERS = ["shadow", "mask", "shade"] as const;
const OPENING: Art = { type: "text", text: "yours.", font: "space", color: "auto", aspect: 2.78 };

/** The rest of the range, standing around the T-shirt with the same artwork. */
const AROUND = [
  { slug: "baseball-cap", colour: "navy", from: "90%, 90%", at: "top-[1%] left-[-3%] w-[33%]" },
  { slug: "magnetic-name-badge", colour: "white", from: "-120%, 130%", at: "top-[3%] right-[-1%] w-[24%]" },
  { slug: "ceramic-mug", colour: "white", from: "90%, -90%", at: "bottom-[1%] left-[0%] w-[31%]" },
  { slug: "steel-bottle", colour: "black", from: "-60%, -50%", at: "right-[-7%] bottom-[0%] w-[46%]" },
];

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
  const shown = art ?? OPENING;

  // The light pictures come with the page. Sharper ones replace them afterwards.
  LAYERS.forEach((l) => preload(productImage(tee.kind, "front", l, true), { as: "image", fetchPriority: "high" }));
  const [sharp, setSharp] = useState(false);
  useEffect(() => {
    let gone = false;
    const fetchSharp = () => void Promise.all((["mask", "shade"] as const).map((l) => {
      const img = new Image();
      img.src = productImage(tee.kind, "front", l);
      return img.decode();
    })).then(() => { if (!gone) setSharp(true); }, () => {});
    // Phones wait for the first scroll, which keeps mobile data for what people look at.
    const when = innerWidth < 768 ? "scroll" : "load";
    if (when === "load" && document.readyState === "complete") fetchSharp();
    else addEventListener(when, fetchSharp, { once: true, passive: true });
    return () => { gone = true; removeEventListener(when, fetchSharp); };
  }, []);

  return (
    <section
      className={`overflow-hidden transition-colors duration-200 ${over ? "bg-blue/15" : "bg-soft"}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); void upload.add(e.dataTransfer.files[0]); }}
    >
      <div className="wrap grid items-center gap-x-12 pt-8 pb-10 md:min-h-[660px] md:grid-cols-[1fr_1.15fr] md:py-10">
        <div>
          <h1 className="md:text-7xl lg:text-[5.25rem]">Make it yours.</h1>
          <p className="mt-4 max-w-[38ch] text-lg md:mt-6 md:text-xl">
            Add your logo or type a name. See it on everything we print, straight away.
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
        <div className="mx-auto w-full max-w-[640px] max-md:mt-4">
          <div data-scroll="leave" data-tilt className="tilt relative aspect-square [--lean:16deg] max-md:[--sweep:44deg]">
            {/* The sweep from the brand emblem, drawn around the product. */}
            <svg viewBox="0 0 620 620" aria-hidden className="sweep orbit absolute inset-0 size-full overflow-visible" fill="none" strokeLinecap="round">
              <path d="M92 470C-4 330 30 150 180 62" pathLength="1" stroke="#2563EB" strokeWidth="22" />
              <path d="M548 420C612 296 586 160 486 78" pathLength="1" stroke="#2563EB" strokeWidth="22" />
              <path d="M112 548C232 640 420 634 536 516" pathLength="1" stroke="#FF6B35" strokeWidth="22" />
            </svg>
            <ProductPreview
              small={!sharp}
              product={tee}
              colour={colour}
              art={shown}
              settle={art?.type === "image" ? art.artworkId : "text"}
              className="absolute top-[7%] left-[10%] aspect-square w-[80%]"
              label={`T-shirt showing ${art ? "your artwork" : "the word “yours.”"}`}
            />
            <div className="orbit pointer-events-none absolute inset-0">
              {AROUND.map(({ slug, colour: c, at, from }, i) => (
                <div key={slug} className={`orbit-item absolute aspect-square ${at}`}>
                  <div className="fly-out" style={{ "--from": from, animationDelay: `${120 + i * 90}ms` } as CSSProperties}>
                    <ProductPreview small product={getProduct(slug)!} colour={c} art={shown} className="size-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative mx-auto mt-3 w-fit max-w-full rounded-[28px] bg-white p-1 [&>div]:justify-center">
            <Swatches product={{ ...tee, colours: tee.colours.slice(0, 7) }} name="hero-colour" value={colour} onChange={(id) => update((s) => ({ colours: { ...s.colours, [tee.slug]: id } }))} />
          </div>
        </div>
      </div>
    </section>
  );
}
