import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page } from "@/components/app/Page";
import { Crumbs } from "@/components/Crumbs";
import { OccasionView } from "@/components/OccasionView";
import { getProduct } from "@/lib/catalog";
import { OCCASIONS, getOccasion, occasionPath } from "@/lib/occasions";
import { OCCASION_INDEX, pageMeta } from "@/lib/search";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => OCCASIONS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const o = getOccasion((await params).slug);
  return o ? pageMeta({ title: o.title, description: o.description, path: occasionPath(o.slug), product: getProduct(o.products[0]!.slug) }) : {};
}

export default async function Route({ params }: Props) {
  const occasion = getOccasion((await params).slug);
  if (!occasion) notFound();
  return (
    <Page>
      <Crumbs trail={[{ name: "Ideas", path: OCCASION_INDEX.path }, { name: occasion.name, path: occasionPath(occasion.slug) }]} />
      <OccasionView occasion={occasion} />
    </Page>
  );
}
