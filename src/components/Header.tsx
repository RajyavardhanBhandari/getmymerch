"use client";

import { Menu, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { IS_SAMPLE_CATALOG } from "@/lib/catalog";
import { countPieces } from "@/lib/pricing";
import { useStore } from "@/lib/store";

const LINKS = [
  { href: "/shop/", label: "Shop" },
  { href: "/studio/classic-t-shirt/", label: "Customise" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#team-prices", label: "Team prices" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const pieces = useStore((s) => s.cart.reduce((sum, line) => sum + countPieces(line.sizes), 0));
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:p-3">
        Skip to content
      </a>
      {IS_SAMPLE_CATALOG && (
        <p className="bg-soft px-5 py-1.5 text-center text-sm text-quiet">
          Preview build. Products, prices and fabric details are samples, and no real orders are taken yet.
        </p>
      )}
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <span aria-hidden className="sewn" />
        <div className="wrap flex h-[68px] items-center gap-2">
          <button
            type="button"
            className="-ml-2.5 grid size-11 place-items-center md:hidden"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
          <Link href="/" aria-label="GetMyMerch home" className="mr-auto" onClick={() => setOpen(false)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
            <img src="/brand/logo/getmymerch-logo-compact.webp" alt="GetMyMerch" width="513" height="168" className="h-[56px] w-auto" />
          </Link>
          <nav
            id="menu"
            aria-label="Main"
            className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col border-b border-line bg-white px-5 pb-4 md:static md:flex md:flex-row md:gap-1 md:border-0 md:p-0`}
          >
            {LINKS.map(({ href, label }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-control px-1 font-medium hover:underline hover:underline-offset-4 md:px-4">
                {label}
              </Link>
            ))}
          </nav>
          <Link href="/cart/" aria-label={`Cart, ${pieces} ${pieces === 1 ? "piece" : "pieces"}`} className="relative -mr-2.5 grid size-11 place-items-center rounded-control hover:bg-soft md:ml-2">
            <ShoppingBag aria-hidden />
            {pieces > 0 && (
              <span className="absolute top-0 right-0 min-w-5 rounded-full bg-orange px-1.5 text-center text-xs leading-5 font-semibold">{pieces}</span>
            )}
          </Link>
        </div>
      </header>
    </>
  );
}
