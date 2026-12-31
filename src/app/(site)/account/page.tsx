import type { Metadata } from "next";
import { Page } from "@/components/app/Page";
import { AccountView } from "@/components/account/AccountView";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function Route() {
  return <Page><AccountView /></Page>;
}
