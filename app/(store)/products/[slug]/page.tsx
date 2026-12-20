import type { Metadata } from "next";
import { ProductDetail } from "@/components/products/product-detail";
import { seedProducts } from "@/data/products";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = seedProducts.find((p) => p.slug === slug);
  return { title: product?.name ?? "Product", description: product?.shortDescription };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  return <ProductDetail key={slug} slug={slug} />;
}
