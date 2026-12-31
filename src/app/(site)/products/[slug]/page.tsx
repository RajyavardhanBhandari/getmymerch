import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page } from "@/components/app/Page";
import { ProductView } from "@/components/ProductView";
import { PRODUCTS, getProduct } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => PRODUCTS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  return product ? { title: `Custom ${product.name}`, description: product.line } : {};
}

export default async function Route({ params }: Props) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return <Page><ProductView product={product} /></Page>;
}
