"use client";

import Link from "next/link";
import { ViewTransition, useRef, useState, type ReactNode } from "react";
import { PRODUCTS, getColour, inSentence, sidesOf, type Product, type Side } from "@/lib/catalog";
import { surfaceOf } from "@/lib/design";
import { LARGE_PRINT_CM2, SMALL_PRINT_CM2 } from "@/lib/price-list";
import { MAX_DIRECT_QTY, formatPrice, priceBands, resolveOptions, unitPrice } from "@/lib/pricing";
import { update, useStore } from "@/lib/store";
import { OptionCards } from "./OptionCards";
import { ProductCard } from "./ProductCard";
import { ProductPreview } from "./ProductPreview";
import { Swatches } from "./Swatches";

type View = Side | "close";

const cm = (mm: number) => (mm < 100 ? Math.round(mm) / 10 : Math.round(mm / 10));

export function ProductView({ product, children }: { product: Product; /** Shown before the other products. */ children?: ReactNode }) {
  const art = useStore((s) => s.art);
  const design = useStore((s) => s.designs[product.slug]);
  const colour = useStore((s) => s.colours[product.slug]) ?? product.colours[0]!.id;
  const options = useStore((s) => s.options[product.slug]);
  const [view, setView] = useState<View>("front");
  const strip = useRef<HTMLDivElement>(null);
  const [inches, setInches] = useState(false);

  const hasDesign = !!design && design.front.length + design.back.length > 0;
  const area = product.areas.front!;
  const close = `${area.cx - 210} ${area.top + Math.min(200, (area.h * area.scale) / 2) - 210} 420 420`;
  const views: { id: View; label: string }[] = [
    ...sidesOf(product).map((s) => ({ id: s, label: s === "front" ? "Front" : "Back" })),
    { id: "close", label: "Close up" },
  ];
  const preview = (v: View, label?: string) => (
    <ProductPreview
      small={!label}
      product={product}
      colour={colour}
      side={v === "back" ? "back" : "front"}
      layers={hasDesign ? design[v === "back" ? "back" : "front"] : []}
      art={hasDesign ? null : art}
      viewBox={v === "close" ? close : undefined}
      label={label}
      className="aspect-square w-full"
    />
  );
  const name = (v: { label: string }) => `${getColour(product, colour).name} ${product.name}, ${v.label.toLowerCase()}`;
  const related = [
    ...PRODUCTS.filter((p) => p.category === product.category && p.slug !== product.slug),
    ...PRODUCTS.filter((p) => p.category !== product.category),
  ].slice(0, 4);
  const action = hasDesign ? "Continue your design" : "Design it";
  const { quality, method } = resolveOptions(product, options);
  const bands = priceBands(product, options);
  const first = bands[0]!;
  const lowest = bands.at(-1)!;
  const secondSide = unitPrice(product, options, first.from, ["small", "small"]).unit - first.unit;
  const most = Math.max(...sidesOf(product).map((s) => { const { w, h } = surfaceOf(product.areas[s]!); return w * h; }));
  const fullSize = unitPrice(product, options, first.from, ["full"]).unit - first.unit;
  const larger = unitPrice(product, options, first.from, ["large"]).unit - first.unit;

  return (
    <div className="pb-24 md:pb-0">
      <div className="wrap grid gap-8 pb-16 max-md:gap-6 md:grid-cols-[1.25fr_1fr] md:gap-14 md:pt-10 md:pb-24">
        <div>
          <ViewTransition name={`picture-${product.slug}`} share="picture" default="none">
            <div>
              {/* Phones swipe between the views. */}
              <div ref={strip} onScroll={(e) => setView(views[Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth)]!.id)} className="-mx-5 flex snap-x snap-mandatory overflow-x-auto bg-soft [scrollbar-width:none] md:hidden">
                {views.map((v) => (
                  <div key={v.id} className={`w-full shrink-0 snap-center snap-always ${v.id === "close" ? "overflow-hidden" : "p-3"}`}>{preview(v.id, name(v))}</div>
                ))}
              </div>
              <div data-tilt className="max-md:hidden">
                <div className={`tilt rounded-panel bg-soft [--lean:7deg] ${view === "close" ? "overflow-hidden" : "p-6"}`}>{preview(view, name(views.find((v) => v.id === view)!))}</div>
              </div>
            </div>
          </ViewTransition>
          <div role="group" aria-label="Views" className="mt-3 flex gap-3 max-md:justify-center">
            {views.map((v, i) => (
              <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => { setView(v.id); strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: "smooth" }); }} className="w-16 rounded-control border-2 border-transparent text-sm transition-transform duration-150 active:scale-95 aria-pressed:border-ink md:w-24">
                <span className={`block overflow-hidden rounded-[6px] bg-soft ${v.id === "close" ? "" : "p-1.5"}`}>{preview(v.id)}</span>
                <span className="block py-1 max-md:sr-only">{v.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="self-start">
          <h1 className="md:text-5xl">{product.name}</h1>
          <p className="mt-3 text-lg text-quiet">{product.line}</p>
          <p className="mt-5">
            <span className="font-display text-3xl font-semibold">{formatPrice(first.unit)}</span>{" "}
            <span className="text-quiet">{first.from === 1 ? "for one" : `each for ${first.from}`}, GST and a small print included</span>
          </p>

          <p className="mt-6 font-semibold">Colour: <span className="font-normal">{getColour(product, colour).name}</span></p>
          <div className="mt-1 -ml-1.5">
            <Swatches product={product} name="colour" value={colour} onChange={(id) => update((s) => ({ colours: { ...s.colours, [product.slug]: id } }))} />
          </div>

          <div className="mt-5">
            <OptionCards product={product} name="product" value={options} onChange={(o) => update((s) => ({ options: { ...s.options, [product.slug]: o } }))} />
          </div>

          <h2 className="mt-6 font-sans text-base tracking-normal md:text-base">Price per piece</h2>
          <dl className="mt-2 grid auto-cols-fr grid-flow-col divide-x divide-line rounded-control border border-line text-center">
            {bands.map((b) => (
              <div key={b.from} className="py-3">
                <dt className="text-sm text-quiet">{b.from} to {b.to}</dt>
                <dd className="mt-0.5 text-[0.9375rem] font-semibold tabular-nums">{formatPrice(b.unit)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-sm text-quiet">
            {quality.gsm ? `${quality.gsm} gsm` : quality.name} with {inSentence(method.name)}, up to {MAX_DIRECT_QTY} pieces of one design.
            {sidesOf(product).length > 1 && ` A small print on the back adds ${formatPrice(secondSide)}.`}
            {most > SMALL_PRINT_CM2 * 100 && ` A print larger than 10 × 10 cm adds ${formatPrice(larger)}.`}{most > LARGE_PRINT_CM2 * 100 && ` One larger than 30 × 50 cm adds ${formatPrice(fullSize)}.`}
          </p>

          <Link href={`/studio/${product.slug}/`} className="btn btn-primary mt-7 w-full max-md:hidden">{action}</Link>
          <p className="mt-3 text-sm text-quiet max-md:hidden">No account needed. You choose how many after placing your artwork.</p>
        </div>
      </div>

      <div className="wrap grid gap-12 pb-16 md:grid-cols-2 md:gap-14 md:pb-24">
        <section>
          <h2 className="md:text-3xl">{product.sizeChart ? "Fabric and care" : "Details"}</h2>
          <dl className="mt-5 border-t border-line">
            {[...product.details, ...(quality.gsm ? [{ label: product.sizeChart ? "Weight" : "Material weight", value: product.qualities.map((x) => x.gsm).join(", ") + " gsm" }] : []), { label: "Largest print", value: sidesOf(product).map((s) => { const { w, h } = surfaceOf(product.areas[s]!); return `${s === "front" ? "Front" : "Back"} ${cm(w)} × ${cm(h)} cm`; }).join(", ") }].map((d) => (
              <div key={d.label} className="grid grid-cols-[7rem_1fr] gap-4 border-b border-line py-3.5">
                <dt className="text-quiet">{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        {product.sizeChart && (
          <section>
            <div className="flex items-end justify-between">
              <h2 className="md:text-3xl">Size chart</h2>
              <div role="group" aria-label="Units" className="flex rounded-control border border-ink/25 p-0.5">
                {[["cm", false], ["inches", true]].map(([label, value]) => (
                  <button key={String(label)} type="button" aria-pressed={inches === value} onClick={() => setInches(Boolean(value))} className="min-h-10 rounded-[6px] px-3 font-medium aria-pressed:bg-ink aria-pressed:text-white">{label}</button>
                ))}
              </div>
            </div>
            <table className="mt-5 w-full border-t border-line text-left tabular-nums">
              <thead>
                <tr className="border-b border-line text-quiet">
                  <th scope="col" className="py-3 font-normal">Size</th>
                  {product.sizeChart.columns.map((c) => <th key={c} scope="col" className="font-normal">{c}, {inches ? "in" : "cm"}</th>)}
                </tr>
              </thead>
              <tbody>
                {Object.entries(product.sizeChart.rows).map(([size, row]) => (
                  <tr key={size} className="border-b border-line">
                    <th scope="row" className="py-2.5 font-semibold">{size}</th>
                    {row.map((cm, i) => <td key={i}>{inches ? (cm / 2.54).toFixed(1) : cm}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm text-quiet">Measured around the garment and from the shoulder to the hem.</p>
          </section>
        )}
      </div>

      {children}

      <section className="wrap pb-20 md:pb-28">
        <h2 className="md:text-3xl">{art ? "Your artwork on other products" : "Other products"}</h2>
        <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-4 md:gap-x-5">
          {related.map((p) => <ProductCard key={p.slug} product={p} art={art} />)}
        </div>
      </section>

      <div className="tab-bar fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-white px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden">
        <p className="leading-tight">
          <span className="block font-display text-lg font-semibold">{formatPrice(first.unit)}</span>
          <span className="text-sm text-quiet">{formatPrice(lowest.unit)} each for {lowest.from}</span>
        </p>
        <Link href={`/studio/${product.slug}/`} className="btn btn-primary flex-1">{action}</Link>
      </div>
    </div>
  );
}
