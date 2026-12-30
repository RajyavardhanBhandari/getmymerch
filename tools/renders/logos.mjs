// Cuts transparent PNGs of the logo and emblem for the scene pictures. Needs Playwright.
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const here = new URL(".", import.meta.url).pathname;
const logos = `${here}../../brand/assets/logo/`;
const browser = await chromium.launch();
for (const [file, name] of [["getmymerch-logo", "light"], ["getmymerch-logo-dark-bg", "dark"]]) {
  const logo = readFileSync(`${logos}${file}.svg`, "utf8").replace(/<rect width="1000"[^>]*>/, "");
  // The emblem is the logo without its divider, words and swoosh.
  const emblem = logo
    .replace(/<path d="M285 75L255 285"[^>]*>/, "").replace(/<text[\s\S]*?<\/text>/g, "").replace(/<path d="M570 196[^>]*>/, "")
    .replace('viewBox="0 0 1000 360"', 'viewBox="0 10 290 332"');
  for (const [svg, width, height, out] of [[logo, 1500, 540, "logo"], [emblem, 870, 996, "emblem"]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<body style="margin:0"><style>svg{display:block;width:${width}px;height:${height}px}</style>${svg}`);
    await page.screenshot({ path: `${here}${out}-${name}.png`, omitBackground: true });
  }
}
await browser.close();
