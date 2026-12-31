import type { MetadataRoute } from "next";
import { LISTED, absolute } from "@/lib/search";

export const dynamic = "force-static";

/**
 * Pages that must stay out of Google say so themselves with "noindex". They are not blocked here, because a
 * crawler that cannot open a page never sees that. Only the orders API has nothing to read.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, ...(LISTED && { sitemap: absolute("/sitemap.xml") }) };
}
