import Link from "next/link";
import { CATEGORIES, categoryPath } from "@/lib/catalog";
import { OCCASIONS, occasionPath } from "@/lib/occasions";
import { TabBar } from "./TabBar";

const Links = ({ title, list }: { title: string; list: [href: string, label: string][] }) => (
  <nav aria-label={title}>
    <h2 className="text-lg md:text-lg">{title}</h2>
    <ul className="mt-2">
      {list.map(([href, label]) => (
        <li key={href}><Link className="inline-flex min-h-9 items-center hover:underline" href={href}>{label}</Link></li>
      ))}
    </ul>
  </nav>
);

export function Footer() {
  return (
    <>
    <footer className="border-t border-line">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1.2fr_0.8fr]">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
          <img src="/brand/logo/getmymerch-logo.webp" alt="GetMyMerch" width="920" height="300" loading="lazy" className="-ml-1 h-24 w-auto" />
          <p className="mt-4 font-display text-lg font-medium">Your Merch. Your Identity. Your Rules.</p>
        </div>
        <Links title="Products" list={CATEGORIES.map((c) => [categoryPath(c), c])} />
        <Links title="Ideas" list={OCCASIONS.map((o) => [occasionPath(o.slug), o.name])} />
        <Links title="Help" list={[["/#how-it-works", "How it works"], ["/#print-quality", "Print quality"], ["/#team-prices", "Team prices"], ["/#questions", "Questions"]]} />
      </div>
    </footer>
    <TabBar />
    </>
  );
}
