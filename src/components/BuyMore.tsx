"use client";

import { useState } from "react";
import { formatPrice, type Sizes, type nextBreak, type priceBands } from "@/lib/pricing";

type Next = NonNullable<ReturnType<typeof nextBreak>>;
type Band = ReturnType<typeof priceBands>[number];

const percent = (from: number, to: number) => Math.floor((1 - to / from) * 100);

/** The size most people in this order wear, where extra pieces go. */
export const biggestSize = (sizes: Sizes, all: string[]) => all.reduce((best, s) => ((sizes[s] ?? 0) > (sizes[best] ?? 0) ? s : best), all[0]!);

/** The next quantity price, worked out from the price list, with a button that gets there. */
export function BuyMore({ next, of, size, onAdd, className = "bg-lime" }: { next: Next; of?: string; size?: string; onAdd?: () => void; className?: string }) {
  return (
    <div className={`rounded-control p-3.5 text-ink ${className}`}>
      <p className="font-semibold">Add {next.add} more{of ? ` of the ${of} design` : ""} and pay {formatPrice(next.unit)} each, not {formatPrice(next.unit + next.saving)}</p>
      <p className="text-[0.9375rem]">
        {next.extra > 0
          ? `${next.add === 1 ? "The extra piece adds" : `The ${next.add} extra pieces add`} ${formatPrice(next.extra)} to the total.`
          : next.extra === 0 ? `All ${next.to} cost the same as you pay now.` : `All ${next.to} cost ${formatPrice(-next.extra)} less than you pay now.`}
        {of && " Any size or colour counts."}
      </p>
      {onAdd && <button type="button" onClick={onAdd} className="mt-2.5 min-h-11 rounded-control bg-ink px-4 font-semibold text-white transition-transform duration-150 active:scale-[0.97]">Add {next.add} more{size ? ` in ${size}` : ""}</button>}
    </div>
  );
}

/** Price per piece at every quantity. Tapping one shows what it comes to. With `qty`, it follows the order instead. */
export function PriceLadder({ bands, qty }: { bands: Band[]; qty?: number }) {
  const first = bands[0]!;
  const [picked, setPicked] = useState(2);
  const follows = qty !== undefined;
  const shown = follows ? bands.findLastIndex((b) => qty >= b.from) : Math.min(picked, bands.length - 1);
  const band = bands[shown];
  return (
    <div>
      <div role="group" aria-label="Price per piece by quantity" className="grid auto-cols-fr grid-flow-col gap-1.5">
        {bands.map((b, i) => {
          const inside = (
            <>
              <span className="block text-sm">{b.from}–{b.to}</span>
              <span className="mt-0.5 block text-[0.9375rem] font-semibold tabular-nums">{formatPrice(b.unit)}</span>
              <span className={`mx-0.5 mt-1 block rounded-[4px] py-0.5 text-xs font-semibold whitespace-nowrap ${i ? "bg-lime text-ink" : "invisible"}`}>{percent(first.unit, b.unit)}% less</span>
            </>
          );
          const look = `rounded-control border-2 px-0 pt-2.5 pb-1.5 text-center transition-colors duration-200 ${i === shown ? "border-ink" : "border-line"}`;
          return follows
            ? <div key={b.from} aria-current={i === shown || undefined} className={look}>{inside}</div>
            : <button key={b.from} type="button" aria-pressed={i === shown} onClick={() => setPicked(i)} className={`${look} hover:border-ink`}>{inside}</button>;
        })}
      </div>
      {!follows && band && (
        <p aria-live="polite" className="mt-3">
          {shown === 0
            ? `${band.from === 1 ? "One piece costs" : `${band.from} pieces cost`} ${formatPrice(band.unit * band.from)}. Order more and every piece costs less.`
            : <><strong>Order {band.from} and save {formatPrice((first.unit - band.unit) * band.from)}.</strong> Each one costs {formatPrice(band.unit)} instead of {formatPrice(first.unit)}, {formatPrice(band.unit * band.from)} in all.</>}
        </p>
      )}
    </div>
  );
}
