import type { Metadata } from "next";
import { Page } from "@/components/app/Page";
import { CartView } from "@/components/CartView";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function Route() {
  return <Page><CartView /></Page>;
}
