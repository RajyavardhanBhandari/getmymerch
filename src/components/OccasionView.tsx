import Link from "next/link";
import { preload } from "react-dom";
import { getColour, getProduct, inSentence, type Product } from "@/lib/catalog";
import { getOccasion, type Occasion } from "@/lib/occasions";
import { formatPrice, resolveOptions, unitPrice } from "@/lib/pricing";
import { SAMPLES } from "@/lib/samples";
import { productImage } from "@/lib/product-image";
import { Keep } from "./Keep";
import { OccasionLinks } from "./OccasionLinks";
import { OccasionProducts } from "./OccasionProducts";
import { ProductPreview } from "./ProductPreview";

function Prices({ products, quantities }: { products: Product[]; quantities: number[] }) {
  return (
    <table className="w-full border-t border-line text-left tabular-nums">
      <caption className="sr-only">Price per piece by quantity</caption>
      <thead>
        <tr className="border-b border-line text-quiet">
          <th scope="col" className="py-3 font-normal">Price each for</th>
          {quantities.map((n) => <th key={n} scope="col" className="py-3 pl-2 text-right font-normal whitespace-nowrap">{n}<span className="max-md:sr-only">{n === 1 ? " piece" : " pieces"}</span></th>)}
        </tr>
      </thead>
      <tbody>
        {products.map((p) => {
          const { quality, method } = resolveOptions(p);
          return (
            <tr key={p.slug} className="border-b border-line">
              <th scope="row" className="py-3.5 font-semibold">
                <Link href={`/products/${p.slug}/`} className="hover:underline">{p.name}</Link>
                <span className="block text-sm font-normal text-quiet">{quality.gsm ? `${quality.gsm} gsm` : quality.name}, {inSentence(method.name)}</span>
              </th>
              {quantities.map((n) => <td key={n} className="pl-2 text-right font-semibold">{formatPrice(unitPrice(p, undefined, n).unit)}</td>)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function OccasionView({ occasion }: { occasion: Occasion }) {
  const products = occasion.products.map(({ slug }) => getProduct(slug)!);
  const [first, second, third] = products as [Product, Product, Product];
  const colour = getColour(first, occasion.sample.colour).id;
  // The picture is the largest thing on a phone, so the browser should fetch it first.
  preload(productImage(first.kind, "front", "shade", true), { as: "image", fetchPriority: "high" });
  return (
    <>
      <section className="wrap grid items-center gap-8 pt-6 pb-14 md:grid-cols-2 md:gap-14 md:pt-8 md:pb-20">
        <div>
          <h1><Keep text={occasion.heading} /></h1>
          <p className="mt-5 max-w-[52ch] text-lg text-quiet">{occasion.lead}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={`/studio/${first.slug}/`} className="btn btn-primary">Design the {inSentence(first.name)}</Link>
            <a href="#prices" className="btn btn-quiet">See prices</a>
          </div>
        </div>
        <div className="grid grid-cols-3 grid-rows-2 gap-2.5 md:gap-4">
          <div className="col-span-2 row-span-2 rounded-panel bg-soft p-3 md:p-6">
            <ProductPreview small product={first} colour={colour} art={occasion.sample.art} label={`${getColour(first, colour).name} ${inSentence(first.name)} with a sample design`} className="aspect-square w-full" />
          </div>
          {[second, third].map((p) => (
            <div key={p.slug} className="grid place-items-center rounded-panel bg-soft p-2 md:p-4">
              <ProductPreview small product={p} colour={SAMPLES[p.slug]!.colour} art={SAMPLES[p.slug]!.art} className="aspect-square w-full" />
            </div>
          ))}
        </div>
      </section>

      <section id="prices" className="wrap pb-16 md:pb-24">
        <h2>What it costs</h2>
        <p className="mt-3 mb-6 max-w-[62ch] text-quiet">With GST and one small print included. Sizes and colours of the same design count together.</p>
        <Prices products={[first, second, third]} quantities={occasion.quantities} />
      </section>

      <section className="wrap pb-16 md:pb-24">
        <h2>What to order</h2>
        <OccasionProducts picks={occasion.products} />
      </section>

      <section className="bg-soft py-16 md:py-24">
        <div className="wrap">
          <h2>Before you design</h2>
          <div className="mt-8 grid gap-x-14 gap-y-9 md:grid-cols-2">
            {occasion.advice.map(({ title, text }) => (
              <div key={title}><h3 className="text-xl">{title}</h3><p className="mt-2 max-w-[58ch]">{text}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap grid gap-8 py-16 md:grid-cols-[1fr_1.6fr] md:py-24">
        <h2>Questions</h2>
        <dl className="border-t border-line">
          {occasion.questions.map(({ q, a }) => (
            <div key={q} className="border-b border-line py-5">
              <dt className="text-lg font-semibold">{q}</dt>
              <dd className="mt-1.5 max-w-[62ch] text-quiet">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap pb-20 md:pb-28">
        <h2 className="md:text-3xl">Related ideas</h2>
        <div className="mt-6"><OccasionLinks list={occasion.related.map((slug) => getOccasion(slug)!)} /></div>
      </section>
    </>
  );
}
