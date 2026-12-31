"use client";

import { useEffect, useState } from "react";
import type { PrintArea } from "@/lib/catalog";
import type { Layer } from "@/lib/design";
import { SHAPES } from "@/lib/shapes";
import { buildTemplate, templatesFor, type Template } from "@/lib/templates";
import { LayerShape } from "../ProductPreview";

/** Ready-made designs, drawn on the chosen product colour so they show how they will print. */
export function DesignPanel({ area, hex, onPick }: { area: PrintArea; hex: string; onPick: (t: Template) => void }) {
  const [drawn, setDrawn] = useState<Record<string, Layer[]>>({});
  const list = templatesFor(area);
  useEffect(() => {
    let live = true;
    for (const t of templatesFor(area)) void buildTemplate(t).then((layers) => live && setDrawn((d) => ({ ...d, [t.id]: layers })));
    return () => { live = false; };
  }, [area]);
  return (
    <ul className="grid grid-cols-3 gap-2">
      {list.map((t) => (
        <li key={t.id}>
          <button type="button" onClick={() => onPick(t)} className="w-full rounded-control border border-ink/20 p-1 text-left hover:border-ink">
            <span className="block aspect-square overflow-hidden rounded-[5px]" style={{ background: hex }}>
              <svg viewBox="-8 -4 116 116" className="size-full" aria-hidden>
                {drawn[t.id]?.map((l) => (
                  <g key={l.id} transform={`translate(${l.x} ${l.y})`}><LayerShape layer={l} hex={hex} /></g>
                ))}
              </svg>
            </span>
            <span className="block px-1 py-1.5 text-sm leading-tight">{t.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ShapePanel({ onPick }: { onPick: (id: string) => void }) {
  return (
    <ul className="grid grid-cols-6 gap-1.5">
      {SHAPES.map((s) => (
        <li key={s.id}>
          <button type="button" aria-label={`Add ${s.name.toLowerCase()}`} title={s.name} onClick={() => onPick(s.id)} className="grid aspect-square w-full place-items-center rounded-control border border-ink/20 hover:border-ink">
            <svg viewBox={`-${50 - 50} -${(100 * s.aspect - 100) / 2} ${100 * s.aspect} ${100 * s.aspect}`} className="size-7" aria-hidden>
              <g transform={`scale(${s.aspect} 1)`}>{s.draw("#111111", false)}</g>
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}
