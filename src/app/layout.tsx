import type { Metadata, Viewport } from "next";
import { inter, spaceGrotesk } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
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
