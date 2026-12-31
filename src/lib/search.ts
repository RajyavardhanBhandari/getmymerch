// What Google and shared links are told about each page. docs/search.md explains the setup.

import type { Metadata } from "next";
import { CATEGORIES, IS_SAMPLE_CATALOG, PRODUCTS, categoryPath, inSentence, type Product } from "./catalog.ts";
import { OCCASIONS, occasionPath } from "./occasions.ts";
import { priceBands } from "./pricing.ts";

const tidy = (url = "") => url.trim().replace(/\/+$/, "");

/** The store's public address, such as https://example.in. Set NEXT_PUBLIC_SITE_URL when building the live site. */
export const SITE_URL = tidy(process.env.NEXT_PUBLIC_SITE_URL) || "http://localhost:3000";

/** Google may list the store only at its real address and with real prices, so estimates never show up in search. */
export const mayList = (url: string, sampleCatalog: boolean) => url.startsWith("https://") && !sampleCatalog;
export const LISTED = mayList(SITE_URL, IS_SAMPLE_CATALOG);

export const absolute = (path: string) => SITE_URL + path;

const SHARE_PICTURE = { url: "/share/getmymerch.jpg", width: 1200, height: 630, alt: "A T-shirt, cap, notebook and bottle with the GetMyMerch logo" };
export const productPicture = (slug: string) => `/share/${slug}.jpg`;

export type PageInfo = { title: string; description: string; path: string; /** Shows this product when the page is shared. */ product?: Product };

/** Title, description, address and sharing picture of one page. The title is used exactly as given. */
export function pageMeta({ title, description, path, product }: PageInfo): Metadata {
  const images = [product ? { url: productPicture(product.slug), width: 1200, height: 1200, alt: product.name } : SHARE_PICTURE];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "GetMyMerch", locale: "en_IN", url: path, title, description, images },
    twitter: { card: product ? "summary" : "summary_large_image", title, description, images },
  };
}

export const productPath = (slug: string) => `/products/${slug}/`;

export const productInfo = (product: Product): PageInfo => ({
  title: `Custom ${inSentence(product.name)} printing | GetMyMerch`,
  description: `${product.line} Add your logo or text online, choose from ${product.colours.length} colours and see the price as you design.`,
  path: productPath(product.slug),
  product,
});

export const HOME: PageInfo = {
  title: "Custom T-shirts, mugs, bags and gifts | GetMyMerch",
  description: `Put your logo or words on ${PRODUCTS.length} products, from T-shirts and hoodies to mugs and bags. Design online, see the price as you go, and order from one piece.`,
  path: "/",
};

export const SHOP: PageInfo = {
  title: "Shop custom printed products | GetMyMerch",
  description: "Custom clothing, bags, drinkware, stationery, tech and gifts. Search by product or colour, add your logo once and see it on everything.",
  path: "/shop/",
};

export const OCCASION_INDEX: PageInfo = {
  title: "Custom merchandise for events, teams and gifts | GetMyMerch",
  description: "Ideas and worked prices for events, college fests, company T-shirts, sports teams, welcome kits, gifts and more.",
  path: "/custom/",
};

/** Every page Google should list. The studio, cart, checkout and orders are left out on purpose. */
export const listedPaths = (): { path: string; picture?: string }[] => [
  { path: HOME.path },
  { path: SHOP.path },
  ...CATEGORIES.map((c) => ({ path: categoryPath(c) })),
  { path: OCCASION_INDEX.path },
  ...OCCASIONS.map((o) => ({ path: occasionPath(o.slug) })),
  ...PRODUCTS.map((p) => ({ path: productPath(p.slug), picture: productPicture(p.slug) })),
];

// Structured data: the same facts as the page, in the form search engines read.

export type Crumb = { name: string; path: string };

export const breadcrumbData = (crumbs: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absolute(c.path) })),
});

export const storeData = () => [
  { "@context": "https://schema.org", "@type": "Organization", name: "GetMyMerch", url: absolute("/"), logo: absolute("/brand/icon-512.png") },
  { "@context": "https://schema.org", "@type": "WebSite", name: "GetMyMerch", url: absolute("/") },
];

/**
 * The price shown on the product page for one piece. Nothing at all while the catalogue is a sample, because
 * Google would show an estimate as a real price. Ratings are never included; add them only for real reviews.
 */
export function productData(product: Product, sampleCatalog: boolean = IS_SAMPLE_CATALOG) {
  if (sampleCatalog) return null;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `Custom ${inSentence(product.name)}`,
    description: productInfo(product).description,
    sku: product.slug,
    category: product.category,
    image: [absolute(productPicture(product.slug))],
    brand: { "@type": "Brand", name: "GetMyMerch" },
    offers: {
      "@type": "Offer",
      url: absolute(productPath(product.slug)),
      price: (priceBands(product, undefined)[0]!.unit / 100).toFixed(2),
      priceCurrency: "INR",
      itemCondition: "https://schema.org/NewCondition",
      availability: "https://schema.org/InStock",
    },
  };
}
