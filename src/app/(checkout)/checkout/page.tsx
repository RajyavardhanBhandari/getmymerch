import type { Metadata } from "next";
import { Page } from "@/components/app/Page";
import { CheckoutView } from "@/components/checkout/CheckoutView";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function Route() {
  return <Page><CheckoutView /></Page>;
}
