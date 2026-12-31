// Cuts transparent PNGs of the logo and emblem for the scene pictures. Needs Playwright.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright"); // finds a global install too

const here = new URL(".", import.meta.url).pathname;
const logos = `${here}../../brand/assets/logo/`;
const browser = await chromium.launch();
for (const [file, name] of [["getmymerch-logo", "light"], ["getmymerch-logo-dark-bg", "dark"]]) {
  const logo = readFileSync(`${logos}${file}.svg`, "utf8").replace(/<rect [^>]*>/, "");
  // The emblem is the logo's only group.
  const emblem = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 10 290 332">${logo.match(/<g [\s\S]*?<\/g>/)[0]}</svg>`;
  for (const [svg, width, height, out] of [[logo, 1500, 526, "logo"], [emblem, 870, 996, "emblem"]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<body style="margin:0"><style>svg{display:block;width:${width}px;height:${height}px}</style>${svg}`);
    await page.screenshot({ path: `${here}${out}-${name}.png`, omitBackground: true });
  }
}
await browser.close();
