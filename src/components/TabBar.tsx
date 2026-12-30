"use client";

import { House, LayoutGrid, Shirt, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { countPieces } from "@/lib/pricing";
import { useStore } from "@/lib/store";

const TABS = [
  { href: "/", label: "Home", Icon: House },
  { href: "/shop/", label: "Shop", Icon: LayoutGrid },
  { href: "/studio/classic-t-shirt/", label: "Design", Icon: Shirt },
  { href: "/cart/", label: "Cart", Icon: ShoppingBag },
];

/** Thumb-height navigation on phones. Product pages use that space for the price and the design button. */
export function TabBar() {
  const path = usePathname();
  const pieces = useStore((s) => s.cart.reduce((sum, line) => sum + countPieces(line.sizes), 0));
  if (path.startsWith("/products/")) return null;
  return (
    <>
      <div className="h-16 md:hidden" />
      <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {TABS.map(({ href, label, Icon }) => {
          const here = href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, ""));
          return (
            <Link key={href} href={href} aria-current={here ? "page" : undefined} className="relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm text-quiet aria-[current=page]:font-semibold aria-[current=page]:text-ink">
              <Icon size={22} aria-hidden />
              {label}
              {label === "Cart" && pieces > 0 && <span className="absolute top-1.5 left-1/2 ml-1.5 min-w-5 rounded-full bg-orange px-1.5 text-center text-xs leading-5 font-semibold text-ink">{pieces}</span>}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
