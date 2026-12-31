"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/assets";
import { TURN_FRAMES, frameAt, loadOrder } from "@/lib/turn";

const file = (i: number, small: boolean) => asset(`/spin/${String(i).padStart(2, "0")}${small ? "-sm" : ""}.webp`);

/** A printed T-shirt that turns with the scroll, or by hand. Frames load only when it is near. */
export function Turntable() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hand = useRef(0);
  const wake = useRef(() => {});
  const [ready, setReady] = useState(false);
  const [angle, setAngle] = useState(0);

  useEffect(() => {
    const el = section.current!, cv = canvas.current!, ctx = cv.getContext("2d")!;
    const small = innerWidth < 768;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pictures: (HTMLImageElement | undefined)[] = [];
    let gone = false, near = false, frame = 0, shown = 0, drawn = -1;

    const draw = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      const through = calm ? 0 : Math.min(1, Math.max(0, -top / Math.max(1, height - innerHeight)));
      const goal = through + hand.current;
      shown += (goal - shown) * (calm ? 1 : 0.16);
      if (Math.abs(goal - shown) < 0.0008) shown = goal;
      const i = frameAt(shown, (n) => !!pictures[n]);
      if (i >= 0 && i !== drawn) {
        const img = pictures[i]!;
        if (cv.width !== img.naturalWidth) cv.width = cv.height = img.naturalWidth;
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(img, 0, 0);
        drawn = i;
      }
      if (shown !== goal) ask();
    };
    const ask = () => { if (near) frame ||= requestAnimationFrame(draw); };
    wake.current = ask;

    const load = async () => {
      // A coarse turn arrives first, then the frames in between.
      const queue = loadOrder(TURN_FRAMES);
      await Promise.all(Array.from({ length: 6 }, async () => {
        for (let i = queue.shift(); i !== undefined && !gone; i = queue.shift()) {
          const img = new Image();
          img.src = file(i, small);
          try { await img.decode(); } catch { continue; }
          pictures[i] = img;
          setReady(true);
          ask();
        }
      }));
    };
    let asked = false;
    const watch = new IntersectionObserver(([e]) => {
      near = e!.isIntersecting;
      if (near && !asked) { asked = true; void load(); }
      ask();
    }, { rootMargin: "80% 0px" });
    watch.observe(el);
    addEventListener("scroll", ask, { passive: true });
    return () => { gone = true; watch.disconnect(); cancelAnimationFrame(frame); removeEventListener("scroll", ask); };
  }, []);

  const turnBy = (turns: number) => {
    hand.current += turns;
    setAngle(Math.round((((hand.current % 1) + 1) % 1) * 360));
    wake.current();
  };

  return (
    <section ref={section} data-scroll="pin" className="turn relative bg-orange">
      <div className="turn-stage flex flex-col overflow-hidden">
        <div aria-hidden className="turn-words font-display font-semibold">
          <span>Front, back, yours. Front, back, yours.</span>
          <span>Turn it round. Turn it round. Turn it round.</span>
        </div>
        <div className="wrap relative grid min-h-0 flex-1 items-center gap-x-8 max-md:grid-cols-1 max-md:grid-rows-[auto_minmax(0,1fr)] max-md:pt-8 max-md:pb-20 md:grid-cols-[1fr_1.5fr]">
          <div>
            <h2 className="max-w-[12ch]">Print the front. Print the back.</h2>
            <p className="mt-3 max-w-[32ch] text-lg md:mt-4">Design each side on its own. You pay for the second side only when you use it.</p>
            <Link href="/studio/classic-t-shirt/" className="btn mt-5 bg-ink text-white hover:bg-ink/85 md:mt-7">Design both sides</Link>
          </div>
          <div
            role="slider" tabIndex={0} aria-label="Turn the T-shirt" aria-valuemin={0} aria-valuemax={359} aria-valuenow={angle} aria-valuetext={`${angle} degrees`}
            className="relative mx-auto aspect-square h-full max-h-[760px] max-w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
              if (step) { e.preventDefault(); turnBy(step / 20); }
            }}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) turnBy(e.movementX / e.currentTarget.clientWidth / 1.4); }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- first frame, already sized and compressed */}
            <img src={asset("/spin/00-sm.webp")} alt="White T-shirt with the GetMyMerch emblem on the front and the logo on the back" width="480" height="480" loading="lazy" draggable={false} className={`absolute inset-0 size-full object-contain ${ready ? "invisible" : ""}`} />
            <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full object-contain" />
          </div>
        </div>
      </div>
    </section>
  );
}
