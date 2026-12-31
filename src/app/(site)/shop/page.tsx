import type { Metadata } from "next";
import { Page } from "@/components/app/Page";
import { ShopView } from "@/components/ShopView";

export const metadata: Metadata = {
  title: "Shop custom products",
  description: "Custom T-shirts, polos, hoodies, sweatshirts, caps and tote bags, with prices for one piece or many.",
};

export default function Route() {
  return <Page><ShopView /></Page>;
}
