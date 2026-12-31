import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page } from "@/components/app/Page";
import { Crumbs } from "@/components/Crumbs";
import { Data } from "@/components/Data";
import { OccasionLinks } from "@/components/OccasionLinks";
import { ProductView } from "@/components/ProductView";
import { PRODUCTS, categoryPath, getProduct } from "@/lib/catalog";
import { occasionsFor } from "@/lib/occasions";
import { SHOP, pageMeta, productData, productInfo, productPath } from "@/lib/search";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => PRODUCTS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  return product ? pageMeta(productInfo(product)) : {};
}

export default async function Route({ params }: Props) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  const uses = occasionsFor(product.slug);
  return (
    <Page>
      <Data of={productData(product)} />
      <Crumbs trail={[{ name: "Shop", path: SHOP.path }, { name: product.category, path: categoryPath(product.category) }, { name: product.name, path: productPath(product.slug) }]} />
      <ProductView product={product}>
        {uses.length > 0 && (
          <section className="wrap pb-16 md:pb-24">
            <h2 className="md:text-3xl">Often ordered for</h2>
            <div className="mt-5"><OccasionLinks list={uses} /></div>
          </section>
        )}
      </ProductView>
    </Page>
  );
}
