import type { NextConfig } from "next";

// Pages are built in advance so hosting stays on Cloudflare's free static tier.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default config;
