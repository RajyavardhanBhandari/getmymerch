import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page } from "@/components/app/Page";
import { Crumbs } from "@/components/Crumbs";
import { OccasionLinks } from "@/components/OccasionLinks";
import { ShopView } from "@/components/ShopView";
import { CATEGORIES, PRODUCTS, categoryAnchor, categoryPath } from "@/lib/catalog";
import { CATEGORY_PAGES } from "@/lib/categories";
import { OCCASIONS } from "@/lib/occasions";
import { SHOP, pageMeta } from "@/lib/search";

type Props = { params: Promise<{ category: string }> };

const find = async (params: Props["params"]) => {
  const { category } = await params;
  return CATEGORIES.find((c) => categoryAnchor(c) === category);
};

export const dynamicParams = false;
export const generateStaticParams = () => CATEGORIES.map((c) => ({ category: categoryAnchor(c) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await find(params);
  if (!category) return {};
  const { title, description } = CATEGORY_PAGES[category];
  return pageMeta({ title, description, path: categoryPath(category), product: PRODUCTS.find((p) => p.category === category) });
}

export default async function Route({ params }: Props) {
  const category = await find(params);
  if (!category) notFound();
  const { heading, intro, advice } = CATEGORY_PAGES[category];
  const uses = OCCASIONS.filter((o) => o.products.some(({ slug }) => PRODUCTS.find((p) => p.slug === slug)!.category === category)).slice(0, 5);
  return (
    <Page>
      <Crumbs trail={[{ name: "Shop", path: SHOP.path }, { name: category, path: categoryPath(category) }]} />
      <ShopView key={category} only={{ category, heading, intro }} />
      <section className="border-t border-line">
        <div className="wrap grid gap-x-14 gap-y-9 py-14 md:grid-cols-2 md:py-20">
          {advice.map(({ title, text }) => (
            <div key={title}><h2 className="text-2xl md:text-2xl">{title}</h2><p className="mt-2 max-w-[58ch]">{text}</p></div>
          ))}
          <div className="md:col-span-2"><h2 className="mb-4 text-2xl md:text-2xl">Often ordered for</h2><OccasionLinks list={uses} /></div>
        </div>
      </section>
    </Page>
  );
}
