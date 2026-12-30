import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Studio } from "@/components/studio/Studio";
import { PRODUCTS, getProduct } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => PRODUCTS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  return { title: `Design your ${product?.name ?? "product"}`, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return (
    <>
      <Header />
      <main id="main"><Studio key={product.slug} product={product} /></main>
    </>
  );
}
