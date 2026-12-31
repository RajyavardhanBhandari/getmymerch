import { Page } from "@/components/app/Page";
import { ShopView } from "@/components/ShopView";
import { SHOP, pageMeta } from "@/lib/search";

export const metadata = pageMeta(SHOP);

export default function Route() {
  return <Page><ShopView /></Page>;
}
