import type { Metadata } from "next";
import { ProductDetail } from "@/components/products/product-detail";
import { publicGet } from "@/lib/api/server";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await publicGet<{ name: string; shortDescription: string }>(`/products/${encodeURIComponent(slug)}/`);
  return { title: product?.name ?? "Product", description: product?.shortDescription };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  return <ProductDetail key={slug} slug={slug} />;
}
