import type { NextConfig } from "next";

// Pages are built in advance so hosting stays on Cloudflare's free static tier.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  // One request fewer before the first paint.
  experimental: { inlineCss: true },
  images: { unoptimized: true },
};

export default config;
