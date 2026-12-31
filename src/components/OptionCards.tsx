"use client";

import { METHODS, type MethodId, type PrintSize } from "@/lib/price-list";
import type { Product } from "@/lib/catalog";
import { formatPrice, methodsOf, resolveOptions, unitPrice, type Options } from "@/lib/pricing";

/** Fabric quality and print method, each with the resulting price per piece. */
export function OptionCards({ product, value, onChange, qty = 1, prints, name }: {
  product: Product;
  value: Partial<Options> | undefined;
  onChange: (options: Options) => void;
  /** Quantity and prints the prices are shown for. */
  qty?: number;
  prints?: PrintSize[];
  name: string;
}) {
  const { quality, method } = resolveOptions(product, value);
  const current: Options = { quality: quality.id, method: method.id };
  const price = (o: Options) => formatPrice(unitPrice(product, o, qty, prints).unit);
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="font-semibold">Quality</legend>
        <div className="mt-2 grid gap-2">
          {product.qualities.map((x) => (
            <Option
              key={x.id} name={`${name}-quality`} checked={x.id === quality.id}
              onPick={() => onChange({ ...current, quality: x.id })}
              title={x.gsm ? `${x.gsm} gsm, ${x.name}` : x.name} note={x.note}
              price={price({ ...current, quality: x.id })}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-semibold">Print method</legend>
        <div className="mt-2 grid gap-2">
          {methodsOf(product).map((m) => (
            <Option
              key={m.id} name={`${name}-method`} checked={m.id === method.id}
              onPick={() => onChange({ ...current, method: m.id })}
              title={m.name} note={m.min > 1 ? `${m.note} From ${m.min} pieces.` : m.note}
              price={price({ ...current, method: m.id })}
            />
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function Option({ name, checked, onPick, title, note, price }: {
  name: string; checked: boolean; onPick: () => void; title: string; note: string; price: string;
}) {
  return (
    <label className="flex min-h-14 items-center gap-3 rounded-control border border-ink/25 px-3.5 py-2.5 hover:border-ink has-checked:border-ink has-checked:ring-1 has-checked:ring-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue">
      <input type="radio" name={name} checked={checked} onChange={onPick} className="size-4.5 shrink-0 accent-ink" />
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-quiet">{note}</span>
      </span>
      <span className="shrink-0 font-semibold tabular-nums">{price}</span>
    </label>
  );
}

export const describeOptions = (product: Product, picked: { quality: string; method: MethodId }) => {
  const { quality } = resolveOptions(product, picked);
  return `${quality.gsm ? `${quality.gsm} gsm ` : ""}${quality.name}, ${METHODS[picked.method].name}`;
};
