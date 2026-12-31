"use client";

import type { Product } from "@/lib/catalog";

export function Swatches({ product, value, onChange, name }: {
  product: Product;
  value: string;
  onChange: (id: string) => void;
  name: string;
}) {
  return (
    <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-1">
      {product.colours.map((c) => (
        <label key={c.id} title={c.name} className="grid size-11 place-items-center rounded-full has-checked:ring-2 has-checked:ring-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue has-checked:ring-inset">
          <input type="radio" className="sr-only" name={name} checked={value === c.id} onChange={() => onChange(c.id)} aria-label={c.name} />
          <span className="size-7.5 rounded-full border border-black/25" style={{ background: c.hex }} />
        </label>
      ))}
    </div>
  );
}
