"use client";

import { Minus, Plus } from "lucide-react";
import type { Sizes } from "@/lib/pricing";

export function SizeGrid({ sizes, value, onChange }: { sizes: string[]; value: Sizes; onChange: (v: Sizes) => void }) {
  const set = (size: string, n: number) =>
    onChange({ ...value, [size]: Math.min(999, Math.max(0, Math.floor(n) || 0)) });
  return (
    <ul className={`grid gap-x-6 gap-y-2 ${sizes.length > 1 ? "grid-cols-2" : ""}`}>
      {sizes.map((size) => {
        const n = value[size] ?? 0;
        return (
          <li key={size} className="flex items-center justify-between gap-3">
            <span className="font-semibold">{size}</span>
            <span className="flex items-center rounded-control border border-ink/30">
              <button type="button" aria-label={`One fewer ${size}`} disabled={!n} onClick={() => set(size, n - 1)} className="grid h-11 w-10 place-items-center disabled:text-ink/30"><Minus size={18} aria-hidden /></button>
              <input
                inputMode="numeric"
                aria-label={`Pieces in ${size}`}
                value={n || ""}
                placeholder="0"
                onChange={(e) => set(size, Number(e.target.value.replace(/\D/g, "")))}
                className="h-11 w-10 text-center text-base font-semibold tabular-nums placeholder:font-normal placeholder:text-quiet"
              />
              <button type="button" aria-label={`One more ${size}`} onClick={() => set(size, n + 1)} className="grid h-11 w-10 place-items-center"><Plus size={18} aria-hidden /></button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
