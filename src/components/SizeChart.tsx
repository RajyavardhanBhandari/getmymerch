"use client";

import { Ruler } from "lucide-react";
import { useState } from "react";
import type { Product } from "@/lib/catalog";
import { Sheet } from "./app/Sheet";

/** Closed until it is tapped. */
export function SizeChart({ product, className = "" }: { product: Product; className?: string }) {
  const [open, setOpen] = useState(false);
  const [inches, setInches] = useState(false);
  const chart = product.sizeChart;
  if (!chart) return null;
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={`inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4 ${className}`}>
        <Ruler size={19} aria-hidden /> Size chart
      </button>
      {open && (
        <Sheet title="Size chart" onClose={() => setOpen(false)}>
          <div className="flex items-center justify-between gap-4">
            <p className="text-quiet">{product.name}</p>
            <div role="group" aria-label="Units" className="flex rounded-control border border-ink/25 p-0.5">
              {([["cm", false], ["inches", true]] as const).map(([label, value]) => (
                <button key={label} type="button" aria-pressed={inches === value} onClick={() => setInches(value)} className="min-h-10 rounded-[6px] px-3 font-medium aria-pressed:bg-ink aria-pressed:text-white">{label}</button>
              ))}
            </div>
          </div>
          <table className="mt-4 w-full border-t border-line text-left tabular-nums">
            <thead>
              <tr className="border-b border-line text-quiet">
                <th scope="col" className="py-3 font-normal">Size</th>
                {chart.columns.map((c) => <th key={c} scope="col" className="font-normal">{c}, {inches ? "in" : "cm"}</th>)}
              </tr>
            </thead>
            <tbody>
              {Object.entries(chart.rows).map(([size, row]) => (
                <tr key={size} className="border-b border-line">
                  <th scope="row" className="py-2.5 font-semibold">{size}</th>
                  {row.map((n, i) => <td key={i}>{inches ? (n / 2.54).toFixed(1) : n}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-quiet">Measured around the garment and from the shoulder to the hem.</p>
        </Sheet>
      )}
    </>
  );
}
