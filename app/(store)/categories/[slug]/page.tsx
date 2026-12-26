import type { Metadata } from "next";
import { CategoryView } from "@/components/storefront/listing-views";
import { publicGet } from "@/lib/api/server";

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await publicGet<{ name: string }>(`/categories/${encodeURIComponent(slug)}/`);
  return { title: category?.name ?? "Category" };
}

export default async function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  const { slug } = await params;
  return <CategoryView slug={slug} />;
}
