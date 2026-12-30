"use client";

import { useEffect, useRef } from "react";

const LEVELS = [
  { dpi: 300, title: "Great print quality", text: "200 dots per inch or more. Edges stay sharp up close." },
  { dpi: 26, title: "May look slightly soft", text: "120 to 199. Fine from a distance. We show the largest size that stays sharp." },
  { dpi: 11, title: "Too small to print well", text: "Under 120. We tell you before you order, so you can resize it or swap the file." },
];

/** The same mark drawn with fewer and fewer pixels. */
function Mark({ pixels }: { pixels: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const img = new Image();
    img.onload = () => {
      if (!canvas) return;
      canvas.width = pixels;
      canvas.height = Math.round((pixels * 360) / 290);
      // The emblem is the left 29% of the primary logo. The icon-only file clips its lower curve.
      canvas.getContext("2d")!.drawImage(img, 0, 0, img.naturalWidth * 0.29, img.naturalHeight, 0, 0, canvas.width, canvas.height);
    };
    img.src = "/brand/logo/getmymerch-logo.svg";
  }, [pixels]);
  return <canvas ref={ref} aria-hidden className="h-56 w-auto" />;
}

export function PrintQuality() {
  return (
    <section id="print-quality" className="wrap py-20 md:py-28">
      <h2 className="max-w-[20ch]">Find out if a logo is too small before it is printed</h2>
      <p className="mt-4 max-w-[60ch] text-lg text-quiet">
        The studio measures your file against its real printed size and tells you what to expect.
      </p>
      <ul className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
        {LEVELS.map(({ dpi, title, text }) => (
          <li key={title}>
            <div className="grid place-items-center rounded-panel bg-soft py-10"><Mark pixels={dpi * 2} /></div>
            <h3 className="mt-4 text-xl">{title}</h3>
            <p className="mt-1.5 max-w-[38ch] text-quiet">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
