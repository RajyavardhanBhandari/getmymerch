import Link from "next/link";
import { breadcrumbData, type Crumb } from "@/lib/search";
import { Data } from "./Data";

/** The way back up, ending at the current page. Phones have a Back button in the header instead. */
export function Crumbs({ trail }: { trail: Crumb[] }) {
  return (
    <>
      <Data of={breadcrumbData(trail)} />
      <nav aria-label="Breadcrumb" className="wrap pt-5 text-[0.9375rem] text-quiet max-md:hidden">
        <ol className="flex flex-wrap gap-x-2">
          {trail.map((c, i) => (
            <li key={c.path} className="flex gap-2">
              {i > 0 && <span aria-hidden>/</span>}
              {i < trail.length - 1 ? <Link href={c.path} className="hover:underline">{c.name}</Link> : <span aria-current="page">{c.name}</span>}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
