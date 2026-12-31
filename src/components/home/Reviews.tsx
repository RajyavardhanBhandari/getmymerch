import { REVIEWS, reviewsToShow } from "@/lib/reviews";
import { Marquee } from "../motion/Marquee";

export function Reviews() {
  const { list, sample } = reviewsToShow(REVIEWS, process.env.NEXT_PUBLIC_SAMPLE_REVIEWS === "1");
  if (!list.length) return null;
  // Short lists repeat so the row is always wider than the screen.
  const cards = Array.from({ length: Math.ceil(8 / list.length) }, () => list).flat();
  return (
    <section id="reviews" className="overflow-hidden bg-soft py-16 md:py-24">
      <div className="wrap">
        <h2>What customers say</h2>
        {sample && <p className="mt-3 max-w-[56ch] text-lg text-quiet">These are sample cards for this preview. Real reviews will replace them, and the live site hides this section until then.</p>}
      </div>
      <Marquee name="reviews" seconds={70} className="mt-10" rows={[
        cards.map((r, i) => (
          <li key={i} aria-hidden={i >= list.length || undefined} className={`mr-5 flex w-[300px] shrink-0 flex-col justify-between rounded-panel bg-white p-6 md:w-[380px] md:p-8 ${sample ? "border-2 border-dashed border-ink/25" : ""}`}>
            <p className="font-display text-xl leading-snug font-medium md:text-2xl">{r.words}</p>
            <p className="mt-8"><span className="block font-semibold">{r.name}</span><span className="text-quiet">{r.about}</span></p>
          </li>
        )),
      ]} />
    </section>
  );
}
