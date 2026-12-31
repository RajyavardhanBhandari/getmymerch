"use client";

import { ChevronLeft, ShoppingBag, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IS_SAMPLE_CATALOG } from "@/lib/catalog";
import { countPieces } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import { useTrail } from "@/lib/trail";

const LINKS = [
  { href: "/shop/", label: "Shop" },
  { href: "/studio/classic-t-shirt/", label: "Customise" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#team-prices", label: "Team prices" },
];

export function Header() {
  const path = usePathname();
  const router = useRouter();
  const back = useTrail(path, router);
  const pieces = useStore((s) => s.cart.reduce((sum, line) => sum + countPieces(line.sizes), 0));
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:p-3">
        Skip to content
      </a>
      {IS_SAMPLE_CATALOG && (
        <p className="bg-soft px-5 py-1.5 text-center text-sm text-quiet">
          <span className="md:hidden">Preview with sample prices. No real orders yet.</span>
          <span className="max-md:hidden">Preview build. Products, prices and fabric details are samples, and no real orders are taken yet.</span>
        </p>
      )}
      <header className="site-header sticky top-0 z-40 border-b border-line bg-white">
        <span aria-hidden className="sewn" />
        <div className="wrap flex h-14 items-center gap-2 md:h-[68px]">
          {path !== "/" && (
            <button type="button" aria-label="Back" onClick={back} className="-ml-3 grid size-11 place-items-center rounded-full active:bg-soft md:hidden">
              <ChevronLeft size={26} aria-hidden />
            </button>
          )}
          <Link href="/" aria-label="GetMyMerch home" className="mr-auto">
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
            <img src="/brand/logo/getmymerch-logo-compact.webp" alt="GetMyMerch" width="513" height="168" className="h-[46px] w-auto md:h-[56px]" />
          </Link>
          <nav aria-label="Main" className="flex gap-1 max-md:hidden">
            {LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className="flex min-h-12 items-center rounded-control px-4 font-medium hover:underline hover:underline-offset-4">
                {label}
              </Link>
            ))}
          </nav>
          <Link href="/account/" aria-label="Your account" className="grid size-11 place-items-center rounded-control hover:bg-soft md:ml-2"><UserRound aria-hidden /></Link>
          <Link href="/cart/" aria-label={`Cart, ${pieces} ${pieces === 1 ? "piece" : "pieces"}`} className="relative -mr-2.5 grid size-11 place-items-center rounded-control hover:bg-soft">
            <ShoppingBag aria-hidden />
            {pieces > 0 && (
              <span key={pieces} className="pop absolute top-0 right-0 min-w-5 rounded-full bg-orange px-1.5 text-center text-xs leading-5 font-semibold">{pieces}</span>
            )}
          </Link>
        </div>
      </header>
    </>
  );
}
