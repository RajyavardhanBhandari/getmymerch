import { PRODUCTS } from "@/lib/catalog";
import { SAMPLES } from "@/lib/samples";
import { Marquee } from "../motion/Marquee";
import { ProductPreview } from "../ProductPreview";

const HALF = Math.ceil(PRODUCTS.length / 2);

/** The whole range drifting past in two directions. */
export function Drift() {
  return (
    <section aria-label="The range, with sample designs" className="overflow-hidden pt-16 md:pt-24">
      <Marquee name="products" seconds={56} rows={[PRODUCTS.slice(0, HALF), PRODUCTS.slice(HALF)].map((row) =>
        row.map((p) => (
          <li key={p.slug} className="mr-4 mb-4 w-40 shrink-0 rounded-panel bg-soft p-3 md:mr-5 md:mb-5 md:w-60 md:p-5">
            <ProductPreview small lazy product={p} colour={SAMPLES[p.slug]!.colour} art={SAMPLES[p.slug]!.art} className="aspect-square w-full" label={p.name} />
          </li>
        )),
      )} />
    </section>
  );
}
