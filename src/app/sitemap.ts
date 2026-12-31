import type { MetadataRoute } from "next";
import { absolute, listedPaths } from "@/lib/search";

export const dynamic = "force-static";

/** Has no "last changed" dates, because Google ignores them unless they are always right. */
export default function sitemap(): MetadataRoute.Sitemap {
  return listedPaths().map(({ path, picture }) => ({ url: absolute(path), ...(picture && { images: [absolute(picture)] }) }));
}
