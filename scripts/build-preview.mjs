// Builds the shareable preview: payments, sign-in and orders are pretend and stay in the visitor's browser.
// Vercel runs this (see vercel.json and docs/preview.md). The real store is built with "npm run build".
import { spawnSync } from "node:child_process";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const env = {
  ...process.env,
  NEXT_PUBLIC_DEMO_CHECKOUT: "1",
  // The public address, so that shared links show their picture.
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || (host ? `https://${host}` : ""),
};
process.exit(spawnSync("npm", ["run", "build"], { stdio: "inherit", env }).status ?? 1);
