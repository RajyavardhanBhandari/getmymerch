"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getProduct, type PrintArea } from "@/lib/catalog";
import { artToLayer, type Layer } from "@/lib/design";
import { TEMPLATES, buildTemplate } from "@/lib/templates";
import { ProductPreview } from "../ProductPreview";

const cap = getProduct("baseball-cap")!;
const bottle = getProduct("steel-bottle")!;
const badge = getProduct("magnetic-name-badge")!;
const tee = getProduct("classic-t-shirt")!;

const words = (text: string, font: string, aspect: number, area: PrintArea, color = "auto") =>
  [artToLayer({ type: "text", text, font, color, aspect }, area)];

const NAMES = [["Kavya Rao", 4.6, "white"], ["Imran Shaikh", 5.9, "navy"], ["Meera Iyer", 4.9, "orange"]] as const;

/** Four things the studio does, each shown with the real thing rather than a screenshot. */
export function StudioTour() {
  const [club, setClub] = useState<Layer[]>([]);
  useEffect(() => { void buildTemplate(TEMPLATES.find((t) => t.id === "club")!, tee.areas.front).then(setClub); }, []);
  const capArea = cap.areas.front!;
  const bottleArea = bottle.areas.front!;
  return (
    <section id="studio" className="wrap py-16 md:py-24">
      <h2 className="max-w-[18ch]">See the finish before you pay for it</h2>
      <p className="mt-3 max-w-[58ch] text-lg text-quiet">The studio works in real centimetres and shows each print method as it will look. No account or phone number needed.</p>
      <ul className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-6">
        <Tile className="md:col-span-4" title="Thread looks like thread" text="Choose embroidery and the preview shows stitches. The studio warns you when letters are too small to stitch.">
          <ProductPreview lazy product={cap} colour="red" method="embroidery" layers={words("NIGHT OWLS", "archivo", 6.3, capArea, "#FFFFFF")} viewBox="120 150 760 440" className="aspect-[1.727] w-full" label="Close-up of an embroidered cap" />
        </Tile>
        <Tile className="md:col-span-2" title="Engraving looks like metal" text="On bottles, pens and keychains.">
          <ProductPreview lazy product={bottle} colour="navy" method="engraving" layers={words("base\ncamp", "marker", 1.3, bottleArea)} viewBox="310 330 380 445" className="aspect-[0.854] w-full" label="Close-up of an engraved bottle" />
        </Tile>
        <Tile className="md:col-span-2" title="Start from a ready design" text="Change the words, curve them, swap the icon.">
          <ProductPreview lazy product={tee} colour="forest" layers={club} viewBox="210 210 580 680" className="aspect-[0.853] w-full" label="T-shirt with a ready-made club design" />
        </Tile>
        <Tile className="md:col-span-4" title="A different name on each piece" text="Paste a list from a sheet for name badges, jerseys and gifts. You see every name in place before you order.">
          <div className="grid aspect-[1.727] w-full grid-cols-3 items-center gap-1 px-4">
            {NAMES.map(([name, aspect, colour]) => (
              <ProductPreview lazy key={name} small product={badge} colour={colour} layers={words(name, "space", aspect, badge.areas.front!)} viewBox="60 300 880 400" className="aspect-[2.2] w-full" label={`Name badge for ${name}`} />
            ))}
          </div>
        </Tile>
      </ul>
      <Link href={`/studio/${tee.slug}/`} className="btn btn-primary mt-10">Open the studio</Link>
    </section>
  );
}

const Tile = ({ className, title, text, children }: { className: string; title: string; text: string; children: React.ReactNode }) => (
  <li data-rise className={className}>
    <div data-tilt className="tilt overflow-hidden rounded-panel bg-soft [--lean:7deg]">{children}</div>
    <h3 className="mt-4 text-xl">{title}</h3>
    <p className="mt-1 max-w-[52ch] text-quiet">{text}</p>
  </li>
);
