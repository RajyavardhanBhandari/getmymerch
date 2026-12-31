"use client";

import { getColour, getProduct } from "@/lib/catalog";
import type { OrderItem } from "@/lib/checkout";
import { formatPrice } from "@/lib/pricing";
import { ProductPreview } from "../ProductPreview";

export const sizesInWords = (sizes: Record<string, number>) =>
  Object.entries(sizes).filter(([, n]) => n).map(([size, n]) => (size === "One size" ? `${n}` : `${size} × ${n}`)).join(", ");

export type SummaryItem = Pick<OrderItem, "slug" | "product" | "colour" | "optionNames" | "design" | "sizes" | "names" | "options" | "qty" | "total">;

export function Items({ items }: { items: SummaryItem[] }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((item, i) => {
        const product = getProduct(item.slug);
        const sides = (["front", "back"] as const).filter((s) => item.design[s].length);
        return (
          <li key={i} className="flex gap-4 py-4 first:pt-0 last:pb-0">
            {product && (
              <span className="flex shrink-0 flex-col gap-2">
                {sides.map((s) => (
                  <span key={s} className="block size-20 rounded-control bg-white p-1">
                    <ProductPreview small method={item.options.method} product={product} colour={item.colour} side={s} layers={item.design[s]} className="size-full" label={`${item.product}, ${s}`} />
                  </span>
                ))}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex justify-between gap-3 font-semibold"><span>{item.product}</span><span className="tabular-nums">{formatPrice(item.total)}</span></p>
              <p className="text-sm text-quiet">{product ? `${getColour(product, item.colour).name}, ` : ""}{item.optionNames}</p>
              <p className="text-sm text-quiet">{item.qty} {item.qty === 1 ? "piece" : "pieces"}{product && product.sizes.length > 1 ? `: ${sizesInWords(item.sizes)}` : ""}</p>
              {item.names && <p className="text-sm text-quiet">Names: {item.names.rows.map((r) => r.name).join(", ")}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

type Sums = { subtotal: number; delivery: number; total: number; discount?: number; discountCode?: string | null };
export function Totals({ subtotal, delivery, total, discount, discountCode }: Sums) {
  return (
    <dl className="space-y-2 tabular-nums">
      <div className="flex justify-between"><dt>Items</dt><dd>{formatPrice(subtotal)}</dd></div>
      {!!discount && <div className="flex justify-between"><dt>Discount {discountCode}</dt><dd>−{formatPrice(discount)}</dd></div>}
      <div className="flex justify-between"><dt>Delivery</dt><dd>{delivery ? formatPrice(delivery) : "Free"}</dd></div>
      <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold"><dt>Total, GST included</dt><dd>{formatPrice(total)}</dd></div>
    </dl>
  );
}
