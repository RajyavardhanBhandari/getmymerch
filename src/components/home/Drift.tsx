import { PRODUCTS } from "@/lib/catalog";
import { SAMPLES } from "@/lib/samples";
import { Marquee } from "../motion/Marquee";
import { ProductPreview } from "../ProductPreview";

// Two in five, so the rows stay light on phones.
const DRIFTING = PRODUCTS.filter((_, i) => i % 5 < 2);
const HALF = Math.ceil(DRIFTING.length / 2);

/** Part of the range drifting past in two directions. */
export function Drift() {
  return (
    <section aria-label="The range, with sample designs" className="overflow-hidden pt-16 md:pt-24">
      <Marquee name="products" seconds={56} rows={[DRIFTING.slice(0, HALF), DRIFTING.slice(HALF)].map((row) =>
        row.map((p) => (
          <li key={p.slug} className="mr-4 mb-4 w-40 shrink-0 rounded-panel bg-soft p-3 md:mr-5 md:mb-5 md:w-60 md:p-5">
            <ProductPreview small lazy product={p} colour={SAMPLES[p.slug]!.colour} art={SAMPLES[p.slug]!.art} className="aspect-square w-full" label={p.name} />
          </li>
        )),
      )} />
    </section>
  );
}
