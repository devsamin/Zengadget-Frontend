import type { Metadata } from "next";
import { ProductDetail } from "@/components/products/product-detail";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetch(`${API_URL.replace(/\/$/, "")}/products/${encodeURIComponent(slug)}/`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return { title: "Product" };
    const product = (await res.json()) as { name?: string; shortDescription?: string };
    return { title: product.name ?? "Product", description: product.shortDescription };
  } catch {
    return { title: "Product" };
  }
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  return <ProductDetail key={slug} slug={slug} />;
}
