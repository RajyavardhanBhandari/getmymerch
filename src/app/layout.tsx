import type { Metadata } from "next";
import "./globals.css";
import "./admin/admin.css";
import "./studio/studio.css";
import "./auth.css";
import "./cart/cart.css";
export const metadata: Metadata = {title:"GetMyMerch | Custom Merchandise",description:"Create custom merchandise for your brand, team or community."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}