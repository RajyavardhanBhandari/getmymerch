import Link from "next/link";
import { Page } from "@/components/app/Page";
import { Keep } from "@/components/Keep";
import { ProductPreview } from "@/components/ProductPreview";
import { getColour, getProduct } from "@/lib/catalog";
import { OCCASIONS, occasionPath } from "@/lib/occasions";
import { OCCASION_INDEX, pageMeta } from "@/lib/search";

export const metadata = pageMeta(OCCASION_INDEX);

export default function Route() {
  return (
    <Page>
      <div className="wrap pt-6 pb-20 md:pt-14 md:pb-28">
        <h1 className="max-w-[18ch]">Custom merchandise for every occasion</h1>
        <p className="mt-4 max-w-[56ch] text-lg text-quiet">What to order, how to design it and what it costs, for the things people make most.</p>
        <ul className="mt-10 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {OCCASIONS.map((o) => {
            const product = getProduct(o.products[0]!.slug)!;
            return (
              <li key={o.slug} className="group relative flex items-center gap-4">
                <div className="w-28 shrink-0 rounded-panel bg-soft p-2">
                  <ProductPreview small lazy product={product} colour={getColour(product, o.sample.colour).id} art={o.sample.art} className="aspect-square w-full" />
                </div>
                <div>
                  <h2 className="text-xl md:text-xl"><Link href={occasionPath(o.slug)} className="underline-offset-4 group-hover:underline after:absolute after:inset-0"><Keep text={o.name} /></Link></h2>
                  <p className="mt-1 text-[0.9375rem] text-quiet">{o.products.slice(0, 3).map((p) => getProduct(p.slug)!.name).join(", ")}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
