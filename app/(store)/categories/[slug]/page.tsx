import type { Metadata } from "next";
import { CategoryView } from "@/components/storefront/listing-views";
import { seedCategories } from "@/data/catalog";

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: seedCategories.find((c) => c.slug === slug)?.name ?? "Category" };
}

export default async function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  const { slug } = await params;
  return <CategoryView slug={slug} />;
}
