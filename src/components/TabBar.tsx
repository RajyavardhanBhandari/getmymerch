"use client";

import { Ellipsis, House, LayoutGrid, Shirt, ShoppingBag, SquareArrowUp } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CATEGORIES, categoryAnchor } from "@/lib/catalog";
import { install, useInstall } from "@/lib/install";
import { countPieces } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import { Sheet } from "./app/Sheet";

const TABS = [
  { href: "/", label: "Home", Icon: House },
  { href: "/shop/", label: "Shop", Icon: LayoutGrid },
  { href: "/studio/classic-t-shirt/", label: "Design", Icon: Shirt },
  { href: "/cart/", label: "Cart", Icon: ShoppingBag },
];
const MORE = [
  ["/account/", "Your designs and orders"], ["/#how-it-works", "How it works"], ["/#team-prices", "Team prices"], ["/#print-quality", "Print quality"], ["/#questions", "Questions"],
] as const;
const TAB = "relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs text-quiet transition-transform duration-150 active:scale-90 aria-[current=page]:font-semibold aria-[current=page]:text-ink";

/** Thumb-height navigation on phones. Product pages use that space for the price and the design button. */
export function TabBar() {
  const path = usePathname();
  const pieces = useStore((s) => s.cart.reduce((sum, line) => sum + countPieces(line.sizes), 0));
  const [more, setMore] = useState(false);
  if (path.startsWith("/products/")) return null;
  const at = TABS.findIndex(({ href }) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, ""))));
  return (
    <>
      <div className="h-16 md:hidden" />
      <nav aria-label="Quick" className="tab-bar fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {at >= 0 && <span aria-hidden className="tab-mark" style={{ transform: `translateX(${at * 100}%)` }}><span /></span>}
        {TABS.map(({ href, label, Icon }, i) => (
          <Link key={href} href={href} aria-current={i === at ? "page" : undefined} className={TAB}>
            <Icon size={23} aria-hidden />
            {label}
            {label === "Cart" && pieces > 0 && <span key={pieces} className="pop absolute top-1.5 left-1/2 ml-1.5 min-w-5 rounded-full bg-orange px-1.5 text-center text-xs leading-5 font-semibold text-ink">{pieces}</span>}
          </Link>
        ))}
        <button type="button" aria-haspopup="dialog" onClick={() => setMore(true)} className={TAB}><Ellipsis size={23} aria-hidden /> More</button>
      </nav>
      {more && (
        <Sheet title="More" onClose={() => setMore(false)}>
          <ul className="grid grid-cols-2 gap-2 pt-2">
            {CATEGORIES.map((c) => (
              <li key={c}><Link href={`/shop/#${categoryAnchor(c)}`} onClick={() => setMore(false)} className="flex h-full min-h-14 items-center rounded-control bg-soft px-3.5 leading-tight font-medium active:bg-line">{c}</Link></li>
            ))}
          </ul>
          <ul className="mt-5 border-t border-line">
            {MORE.map(([href, label]) => (
              <li key={href}><Link href={href} onClick={() => setMore(false)} className="flex min-h-13 items-center border-b border-line text-lg">{label}</Link></li>
            ))}
          </ul>
          <InstallNote />
        </Sheet>
      )}
    </>
  );
}

function InstallNote() {
  const state = useInstall();
  if (state === "ready") return <button type="button" onClick={install} className="btn btn-primary mt-6 w-full">Add to home screen</button>;
  if (state !== "safari") return null;
  return (
    <p className="mt-6 flex items-start gap-3 rounded-control bg-soft p-4">
      <SquareArrowUp aria-hidden className="shrink-0" />
      <span><strong className="block font-semibold">Keep us on your home screen</strong>Tap Share in Safari, then “Add to Home Screen”. We open full screen, like an app.</span>
    </p>
  );
}
