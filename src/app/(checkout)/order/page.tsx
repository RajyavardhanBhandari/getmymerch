import type { Metadata } from "next";
import { Page } from "@/components/app/Page";
import { OrderPage } from "@/components/checkout/OrderPage";

// The private link must not travel to other sites as the page someone came from.
export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };

export default function Route() {
  return <Page><OrderPage /></Page>;
}
