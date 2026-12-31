import Link from "next/link";
import { occasionPath, type Occasion } from "@/lib/occasions";

/** Links to pages about one use, such as events or welcome kits. */
export const OccasionLinks = ({ list }: { list: Occasion[] }) => (
  <ul className="flex flex-wrap gap-2.5">
    {list.map((o) => (
      <li key={o.slug}>
        <Link href={occasionPath(o.slug)} className="inline-flex min-h-11 items-center rounded-full border border-ink/25 px-4 font-medium hover:border-ink">{o.name}</Link>
      </li>
    ))}
  </ul>
);
