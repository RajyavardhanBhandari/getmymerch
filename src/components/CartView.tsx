"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";
import { getColour, inSentence, type Product } from "@/lib/catalog";
import { priceCart, type PricedLine } from "@/lib/cart";
import { deliveryFor } from "@/lib/checkout";
import { printSizes } from "@/lib/design";
import { MAX_DIRECT_QTY, formatPrice } from "@/lib/pricing";
import { getState, update, useStore } from "@/lib/store";
import { BuyMore, biggestSize } from "./BuyMore";
import { describeOptions } from "./OptionCards";
import { ProductPreview } from "./ProductPreview";
import { SizeGrid } from "./SizeGrid";

/** Puts the extra pieces in the line and size that already has the most. */
function Nudge({ next, product, lines }: { next: ComponentProps<typeof BuyMore>["next"]; product: Product; lines: PricedLine[] }) {
  const line = lines.toSorted((a, b) => b.qty - a.qty)[0];
  const size = line && biggestSize(line.sizes, product.sizes);
  return (
    <BuyMore
      className="mt-4 bg-lime" next={next} of={inSentence(product.name)}
      size={line && [lines.length > 1 && getColour(product, line.colour).name.toLowerCase(), product.sizes.length > 1 && size].filter(Boolean).join(", ")}
      onAdd={line && size ? () => update((s) => ({ cart: s.cart.map((l) => (l.id === line.id ? { ...l, sizes: { ...l.sizes, [size]: (l.sizes[size] ?? 0) + next.add } } : l)) })) : undefined}
    />
  );
}

export function CartView() {
  const ready = useStore((s) => s.ready);
  const cart = useStore((s) => s.cart);
  const [removed, setRemoved] = useState<typeof cart | null>(null);
  const { lines, groups, pieces, total } = priceCart(cart);

  const canPay = !groups.some((g) => g.overLimit || g.qty < g.min) && lines.every((l) => l.qty > 0);

  const undo = removed && (
    <p role="status" className="mt-6 flex flex-wrap items-center gap-x-4 rounded-control bg-soft px-4 py-2">
      Item removed.
      <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => { update(() => ({ cart: removed })); setRemoved(null); }}>Undo</button>
    </p>
  );

  if (!ready) return <div className="wrap min-h-[60vh] py-14"><h1>Your cart</h1><p className="mt-4 text-quiet">Loading your cart…</p></div>;

  if (!lines.length)
    return (
      <div className="wrap min-h-[60vh] py-14">
        <h1>Your cart is empty</h1>
        {undo}
        <p className="mt-4 text-lg text-quiet">Design something and it will wait for you here.</p>
        <Link href="/shop/" className="btn btn-primary mt-7">Shop products</Link>
        <Link href="/account/" className="mt-3 flex min-h-11 w-fit items-center font-semibold underline underline-offset-4">Your designs and orders</Link>
      </div>
    );

  return (
    <div className="wrap grid gap-12 pt-10 pb-20 md:pt-14 lg:grid-cols-[1.7fr_1fr] lg:gap-16">
      <div>
        <h1>Your cart</h1>
        {undo}
        <ul className="mt-8 border-t border-line">
          {lines.map((line) => {
            const colour = getColour(line.product, line.colour);
            const sides = printSizes(line.design).length;
            return (
              <li key={line.id} className="grid gap-6 border-b border-line py-8 sm:grid-cols-[1fr_20rem]">
                <div>
                  <div className="flex gap-3">
                    {(["front", "back"] as const).filter((s) => line.design[s].length).map((s) => (
                      <div key={s} className="w-full max-w-44 rounded-panel bg-soft p-2">
                        <ProductPreview small method={line.options.method} product={line.product} colour={line.colour} side={s} layers={line.design[s]} className="aspect-square w-full" label={`${line.product.name}, ${s}`} />
                      </div>
                    ))}
                  </div>
                  <h2 className="mt-4 text-xl md:text-xl">{line.product.name}</h2>
                  <p className="text-quiet">{colour.name}, printed on {sides > 1 ? "front and back" : line.design.front.length ? "the front" : "the back"}</p>
                  <p className="text-quiet">{describeOptions(line.product, line.options)}</p>
                  <p className="mt-3"><span className="font-semibold">{formatPrice(line.total)}</span> <span className="text-quiet">for {line.qty}, {formatPrice(line.unit)} each</span></p>
                </div>
                <div>
                  {line.names ? (
                    <div>
                      <p className="font-semibold">A different name on each piece</p>
                      <ol className="mt-2 max-h-56 list-decimal space-y-1 overflow-y-auto pl-6">
                        {line.names.rows.map((n, i) => <li key={i}>{n.name}{line.product.sizes.length > 1 && <span className="text-quiet">, {n.size}</span>}</li>)}
                      </ol>
                    </div>
                  ) : (
                    <SizeGrid
                      sizes={line.product.sizes}
                      value={line.sizes}
                      onChange={(sizes) => update((s) => ({ cart: s.cart.map((l) => (l.id === line.id ? { ...l, sizes } : l)) }))}
                    />
                  )}
                  <button
                    type="button"
                    className="mt-2 min-h-11 font-medium underline underline-offset-4"
                    onClick={() => { setRemoved(getState().cart); update((s) => ({ cart: s.cart.filter((l) => l.id !== line.id) })); }}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="rounded-panel bg-soft p-6 md:p-8 lg:sticky lg:top-24 lg:self-start">
        <h2 className="md:text-2xl">Total</h2>
        <dl className="mt-5 space-y-2">
          <div className="flex justify-between"><dt>{pieces} {pieces === 1 ? "piece" : "pieces"}, GST included</dt><dd className="font-semibold">{formatPrice(total)}</dd></div>
          <div className="flex justify-between text-quiet"><dt>Delivery</dt><dd>{deliveryFor(total) ? formatPrice(deliveryFor(total)) : "Free"}</dd></div>
        </dl>
        {groups.map((g) =>
          g.overLimit ? (
            <p key={g.key} role="alert" className="mt-4 rounded-control border-l-4 border-orange bg-white p-3">
              {g.product.name}: orders above {MAX_DIRECT_QTY} pieces of one design need a quote. Reduce it to {MAX_DIRECT_QTY} to order online.
            </p>
          ) : g.qty > 0 && g.qty < g.min ? (
            <p key={g.key} role="alert" className="mt-4 rounded-control border-l-4 border-orange bg-white p-3">
              {g.product.name}: screen printing starts at {g.min} pieces of one design. Add {g.min - g.qty} more.
            </p>
          ) : (
            g.next && g.qty > 0 && (
              <Nudge key={g.key} next={g.next} product={g.product} lines={lines.filter((l) => l.key === g.key && !l.names)} />
            )
          ),
        )}
        {canPay ? <Link href="/checkout/" className="btn btn-primary mt-6 min-h-14 w-full text-lg">Check out</Link> : <button type="button" disabled className="btn mt-6 w-full border border-line !bg-white">Check out</button>}
        <p className="mt-3 text-sm text-quiet">{canPay ? "Your cart is saved in this browser." : "Fix the quantities above to check out."}</p>
      </aside>
    </div>
  );
}
