import Link from "next/link";
import { PRODUCTS } from "@/lib/catalog";
import { TabBar } from "./TabBar";

export function Footer() {
  return (
    <>
    <footer className="border-t border-line">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.2fr_1.4fr_0.8fr]">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimise */}
          <img src="/brand/logo/getmymerch-logo.svg" alt="GetMyMerch" width="1027" height="360" loading="lazy" className="-ml-1 h-20 w-auto" />
          <p className="mt-4 font-display text-lg font-medium">Your Merch. Your Identity. Your Rules.</p>
        </div>
        <nav aria-label="Products">
          <h2 className="text-lg md:text-lg">Products</h2>
          <ul className="mt-2 columns-2 gap-6">
            {PRODUCTS.map((p) => (
              <li key={p.slug}>
                <Link className="inline-flex min-h-9 items-center hover:underline" href={`/products/${p.slug}/`}>{p.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Help">
          <h2 className="text-lg md:text-lg">Help</h2>
          <ul className="mt-2">
            {[["/#how-it-works", "How it works"], ["/#print-quality", "Print quality"], ["/#team-prices", "Team prices"], ["/#questions", "Questions"]].map(([href, label]) => (
              <li key={href}>
                <Link className="inline-flex min-h-9 items-center hover:underline" href={href!}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
    <TabBar />
    </>
  );
}
