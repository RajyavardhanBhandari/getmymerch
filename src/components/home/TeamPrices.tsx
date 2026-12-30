"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { PRODUCTS, getProduct } from "@/lib/catalog";
import { MAX_DIRECT_QTY, formatPrice, methodsOf, nextBreak, priceBands, resolveOptions, unitPrice, type Options } from "@/lib/pricing";
import { update } from "@/lib/store";

export function TeamPrices() {
  const [slug, setSlug] = useState(PRODUCTS[0]!.slug);
  const [qty, setQty] = useState(30);
  const product = getProduct(slug)!;
  const [picked, setPicked] = useState<Partial<Options>>({});
  const { quality, method } = resolveOptions(product, picked);
  const options: Options = { quality: quality.id, method: method.id };
  const { unit } = unitPrice(product, options, qty);
  const bands = priceBands(product, options);
  const next = nextBreak(product, options, qty);
  const top = bands[0]!.unit;
  const short = method.min - qty;
  return (
    <section id="team-prices" className="bg-ink py-20 text-white md:py-28">
      <div className="wrap grid gap-12 md:grid-cols-2 md:gap-20">
        <div>
          <h2>Ordering for a team? See the price now.</h2>
          <p className="mt-4 max-w-[46ch] text-lg text-white/75">
            Sizes and colours of the same design count together, so a mixed order still gets the lower price.
          </p>
          <label className="mt-9 block font-medium" htmlFor="team-product">Product</label>
          <select id="team-product" className="field mt-2 text-ink" value={slug} onChange={(e) => setSlug(e.target.value)}>
            {PRODUCTS.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="font-medium" htmlFor="team-quality">Quality</label>
              <select id="team-quality" className="field mt-2 text-ink" value={quality.id} onChange={(e) => setPicked({ ...options, quality: e.target.value })}>
                {product.qualities.map((x) => <option key={x.id} value={x.id}>{x.gsm ? `${x.gsm} gsm, ${x.name}` : x.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-medium" htmlFor="team-method">Print method</label>
              <select id="team-method" className="field mt-2 text-ink" value={method.id} onChange={(e) => setPicked({ ...options, method: e.target.value as Options["method"] })}>
                {methodsOf(product).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>
          <label className="mt-6 flex justify-between font-medium" htmlFor="team-qty">
            Pieces <output htmlFor="team-qty" className="font-display text-xl font-semibold">{qty}</output>
          </label>
          <input id="team-qty" type="range" min={1} max={MAX_DIRECT_QTY} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="mt-1" />
        </div>
        <div>
          <p aria-live="polite">
            <span className="block font-display text-6xl font-semibold tracking-tight md:text-7xl">{formatPrice(unit)}</span>
            <span className="mt-2 block text-lg text-white/75">{short > 0 ? `each, once you order ${method.min} or more` : `each, ${formatPrice(unit * qty)} for ${qty}, with GST and a small print`}</span>
          </p>
          <ul className="mt-8 space-y-2.5">
            {bands.map((band, i) => {
              const active = qty >= band.from && qty <= band.to;
              return (
                <li key={band.from} className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
                  <span className={active ? "font-semibold" : "text-white/75"}>{band.from} to {band.to}</span>
                  <span data-rise className={`grow flex h-10 items-center rounded-control px-3 font-semibold transition-colors duration-200 ${active ? "bg-orange text-ink" : "bg-white/12"}`} style={{ width: `${(band.unit / top) * 100}%`, "--i": i } as CSSProperties}>
                    {formatPrice(band.unit)}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-6 min-h-6 text-white/75">
            {short > 0 ? `${method.name} starts at ${method.min} pieces. Add ${short} more.` : next ? `Add ${next.add} more to save ${formatPrice(next.saving)} on each piece.` : "This is the lowest price online."}
          </p>
          <Link href={`/studio/${slug}/`} onClick={() => update((s) => ({ options: { ...s.options, [slug]: options } }))} className="btn mt-5 bg-white text-ink hover:bg-white/85">Design the {product.name.replace(/^./, (c) => c.toLowerCase())}</Link>
        </div>
      </div>
    </section>
  );
}
