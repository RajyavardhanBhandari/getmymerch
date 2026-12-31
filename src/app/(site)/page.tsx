import { Page } from "@/components/app/Page";
import { Data } from "@/components/Data";
import { HomeView } from "@/components/HomeView";
import { HOME, pageMeta, storeData } from "@/lib/search";

export const metadata = pageMeta(HOME);

export default function Route() {
  return <Page><Data of={storeData()} /><HomeView /></Page>;
}
