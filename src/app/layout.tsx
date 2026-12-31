import type { Metadata, Viewport } from "next";
import { inter, spaceGrotesk } from "@/lib/fonts";
import { LISTED, SITE_URL } from "@/lib/search";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Keeps the whole store out of Google until it has its real address and real prices. See docs/search.md.
  ...(!LISTED && { robots: { index: false } }),
  ...(process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION && { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION } }),
  title: { default: "GetMyMerch | Custom T-shirts, hoodies, caps and bags", template: "%s | GetMyMerch" },
  description:
    "Add your logo or a few words, see them on T-shirts, hoodies, caps and bags, and check the price before you order.",
  appleWebApp: { capable: true, title: "GetMyMerch", statusBarStyle: "default" },
  icons: { icon: "/brand/favicon.png", apple: "/brand/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body>{children}</body>
    </html>
  );
}
