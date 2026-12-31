"use client";

import Link from "next/link";
import { useRef, type CSSProperties, type PointerEvent } from "react";
import { PRODUCTS, getProduct } from "@/lib/catalog";
import { SAMPLES } from "@/lib/samples";
import { useStore } from "@/lib/store";
import { ProductPreview } from "../ProductPreview";

const ON_RING = [
  "umbrella", "ceramic-mug", "backpack", "knitted-beanie", "cushion", "sports-sipper", "oversized-t-shirt",
  "wall-clock", "bucket-hat", "joining-kit", "zip-hoodie", "power-bank", "work-apron", "award-disc",
];

/** Products on a drum that rolls with the scroll. It can be dragged, and each card opens its product. */
export function Ring() {
  const art = useStore((s) => s.art);
  const drum = useRef<HTMLUListElement>(null);
  const hand = useRef({ turned: 0, moved: 0, speed: 0, frame: 0 });

  const turn = (by: number) => {
    hand.current.turned += by;
    drum.current!.style.setProperty("--hand", `${hand.current.turned.toFixed(2)}deg`);
  };
  /** Keeps rolling for a moment after it is let go. */
  const coast = () => {
    const h = hand.current;
    h.speed *= 0.94;
    if (Math.abs(h.speed) < 0.05) return;
    turn(h.speed);
    h.frame = requestAnimationFrame(coast);
  };
  const drag = {
    onPointerDown: () => { cancelAnimationFrame(hand.current.frame); hand.current.moved = 0; hand.current.speed = 0; },
    onPointerMove: (e: PointerEvent) => {
      if (!e.buttons) return;
      const by = (e.movementX / innerWidth) * (innerWidth < 768 ? 150 : 100);
      hand.current.moved += Math.abs(e.movementX);
      hand.current.speed = by;
      if (hand.current.moved > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
      turn(by);
    },
    onPointerUp: () => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) coast(); },
    // A drag that ends on a card must not open it.
    onClickCapture: (e: React.MouseEvent) => { if (hand.current.moved > 6) { e.preventDefault(); e.stopPropagation(); } },
  };

  return (
    <section data-scroll className="ring-room relative overflow-hidden bg-lime pt-14 md:pt-20">
      <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <h2 className="max-w-[16ch] md:text-6xl">{PRODUCTS.length} products to put your name on</h2>
        <Link href="/shop/" className="btn bg-ink text-white hover:bg-ink/85">Browse them all</Link>
      </div>
      <div data-near {...drag} className="ring-stage cursor-grab touch-pan-y select-none active:cursor-grabbing">
        <ul ref={drum} className="ring-drum" style={{ "--n": ON_RING.length } as CSSProperties}>
          {ON_RING.map((slug, i) => {
            const product = getProduct(slug)!;
            return (
              <li key={slug} className="ring-item" style={{ "--i": i } as CSSProperties}>
                <Link href={`/products/${slug}/`} draggable={false} className="block rounded-panel bg-white p-3 text-center font-medium md:p-5">
                  <ProductPreview small lazy product={product} colour={SAMPLES[slug]!.colour} art={art ?? SAMPLES[slug]!.art} className="aspect-square w-full" />
                  <span className="mt-2 block truncate max-md:text-sm">{product.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
