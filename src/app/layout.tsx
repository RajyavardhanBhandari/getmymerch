import type { Metadata } from "next";
import "./globals.css";
import "./admin/admin.css";
import "./studio/studio.css";
import "./auth.css";
import "./cart/cart.css";

export const metadata: Metadata = {
  title: {
    default: "GetMyMerch | Custom Merchandise",
    template: "%s | GetMyMerch",
  },
  description:
    "Create custom merchandise for your brand, team or community. Personalise apparel, corporate gifts and team kits with GetMyMerch.",
  applicationName: "GetMyMerch",
  keywords: [
    "custom merchandise",
    "branded merchandise",
    "corporate gifting",
    "custom t-shirts",
    "team kits",
    "personalised merch India",
  ],
  openGraph: {
    type: "website",
    siteName: "GetMyMerch",
    title: "GetMyMerch | Custom Merchandise",
    description:
      "Thoughtfully made merchandise for brands, teams and communities. Design your own or request a bulk quote.",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "GetMyMerch | Custom Merchandise",
    description:
      "Thoughtfully made merchandise for brands, teams and communities.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
