import type { CSSProperties } from "react";
import { Drift } from "./home/Drift";
import { Hero } from "./home/Hero";
import { Methods } from "./home/Methods";
import { PrintQuality } from "./home/PrintQuality";
import { Categories, Range } from "./home/Range";
import { Reviews } from "./home/Reviews";
import { Ring } from "./home/Ring";
import { KitBanner, SceneTiles } from "./home/Scenes";
import { StudioTour } from "./home/StudioTour";
import { TeamPrices } from "./home/TeamPrices";
import { Turntable } from "./home/Turntable";
import { OccasionLinks } from "./OccasionLinks";
import { OCCASIONS } from "@/lib/occasions";

const FACTS = [
  ["Order from one piece", "No minimum on most print methods"],
  ["Prices up front", "They drop at 5, 10, 25 and 50 pieces"],
  ["Checked by a person", "Before anything is printed"],
  ["No sign-up to design", "Your work is saved in this browser"],
] as const;

const STEPS = [
  { title: "Choose", text: "Pick a product, its fabric weight and a print method. The price updates as you go." },
  { title: "Customise", text: "Add a logo or some words, then drag them into place on the front and back." },
  { title: "We check", text: "A person looks at your artwork before anything is printed." },
  { title: "Delivered", text: "We print, inspect and pack your order, then send it to your door." },
];

const QUESTIONS = [
  ["Can I order just one?", "Yes. Every method except screen print starts at one piece. A single piece costs more, and the price per piece drops at 5, 10, 25 and 50."],
  ["What changes the price?", "The product, its fabric weight, the print method, the size of the print and how many you order. Printing a second side adds to it too."],
  ["Which files can I use?", "PDF, SVG, PNG, JPG or WebP, up to 25 MB. PDF and SVG logos print sharp at any size. White backgrounds come off by themselves, and photos can be cut out in the studio."],
  ["My logo has a white box around it. Is that a problem?", "No. Switch on “Remove plain background” in the studio. Your original file is kept as it was."],
  ["Will the print look exactly like the preview?", "It will be close. Position and size come from real measurements, but colours on a screen always differ a little from ink on fabric."],
  ["Do I need an account?", "No. You can browse, design and fill a cart as a guest. Your work is saved in this browser."],
  ["When can I pay and order?", "Checkout is still being tested, so no real orders are taken yet. You can design products and see prices now, and your cart will stay on this device."],
] as const;

export function HomeView() {
  return (
    <>
      <Hero />
      <div className="border-b border-line">
        <ul className="wrap grid grid-cols-2 gap-x-6 gap-y-4 py-5 md:grid-cols-4">
          {FACTS.map(([title, text]) => (
            <li key={title}><p className="font-semibold">{title}</p><p className="text-[0.9375rem] text-quiet">{text}</p></li>
          ))}
        </ul>
      </div>
      <Categories />
      <Range />
      <Ring />
      <KitBanner />
      <Turntable />
      <StudioTour />
      <section id="how-it-works" className="wrap pb-16 md:pb-24">
        <h2>How it works</h2>
        <ol data-scroll className="mt-10 grid gap-8 md:grid-cols-4 md:gap-6">
          {STEPS.map(({ title, text }, i) => (
            <li key={title}>
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink font-display font-semibold text-white">{i + 1}</span>
                {i < STEPS.length - 1 && <span aria-hidden className="stitch sew-in hidden flex-1 md:block" style={{ "--i": i } as CSSProperties} />}
              </div>
              <h3 className="mt-4 text-xl">{title}</h3>
              <p className="mt-1.5 max-w-[34ch] text-quiet">{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <Methods />
      <TeamPrices />
      <Drift />
      <SceneTiles />
      <Reviews />
      <PrintQuality />
      <section className="wrap pb-16 md:pb-24">
        <h2>What are you making it for?</h2>
        <p className="mt-3 mb-6 max-w-[56ch] text-lg text-quiet">What to order, how to design it and what it costs.</p>
        <OccasionLinks list={OCCASIONS} />
      </section>
      <section id="questions" className="wrap grid gap-8 pb-20 md:grid-cols-[1fr_1.6fr] md:pb-28">
        <h2>Questions people ask first</h2>
        <div className="border-t border-line">
          {QUESTIONS.map(([q, a]) => (
            <details key={q} className="group border-b border-line">
              <summary className="flex min-h-16 list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden className="text-2xl font-normal transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p className="max-w-[62ch] pb-5 text-quiet">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
