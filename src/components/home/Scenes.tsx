import Link from "next/link";
import { asset } from "@/lib/assets";
import { categoryAnchor } from "@/lib/catalog";

const Picture = ({ name, alt, className }: { name: string; alt: string; className: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- static export, already sized and compressed
  <img src={asset(`/scenes/${name}.webp`)} alt={alt} width="1600" height="1000" loading="lazy" className={className} />
);

/** The kit picture runs into a panel of the same blue, so both read as one banner. */
export function KitBanner() {
  return (
    <section className="grid overflow-hidden bg-blue text-white md:grid-cols-[1.5fr_1fr]">
      <div data-scroll className="overflow-hidden"><Picture name="flatlay" alt="A T-shirt, cap, notebook, bottle, keychain and name badge carrying the GetMyMerch logo" className="drift-y aspect-[1.6] size-full object-cover" /></div>
      <div className="self-center px-5 py-10 md:py-12 md:pr-12 md:pl-10 lg:pr-[max(3rem,calc((100vw-1240px)/2+2rem))]">
        <h2>One logo for the whole welcome kit</h2>
        <p className="mt-4 max-w-[40ch] text-lg">
          Design the first product, then carry it over to the next. Each one gets the right size and position by itself.
        </p>
        <Link href="/shop/" className="btn mt-7 bg-white text-ink hover:bg-white/85">Start a kit</Link>
      </div>
    </section>
  );
}

const TILES = [
  { name: "rail", alt: "T-shirts in five colours on a rail", title: "T-shirts in 14 colours", text: "Mix colours in one order and keep the lower price.", href: `/shop/#${categoryAnchor("T-shirts and polos")}`, action: "Shop T-shirts" },
  { name: "desk", alt: "A mug, a bottle and a notebook on an orange desk", title: "For the desk", text: "Mugs, bottles, notebooks and pens, from one piece.", href: `/shop/#${categoryAnchor("Drinkware")}`, action: "Shop drinkware" },
];

export function SceneTiles() {
  return (
    <section className="wrap grid gap-10 py-16 md:grid-cols-2 md:gap-6 md:py-24">
      {TILES.map((t) => (
        <div key={t.name} data-rise className="group relative">
          <div data-scroll className="overflow-hidden rounded-panel">
            <Picture name={t.name} alt={t.alt} className={`${t.name === "rail" ? "drift-x" : "drift-y"} aspect-[1.35] w-full object-cover`} />
          </div>
          <h2 className="mt-5 text-2xl md:text-3xl">{t.title}</h2>
          <p className="mt-1.5 text-lg text-quiet">{t.text}</p>
          <Link href={t.href} className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 after:absolute after:inset-0">{t.action}</Link>
        </div>
      ))}
    </section>
  );
}
