import type { Metadata } from "next";
import { BrandView } from "@/components/storefront/listing-views";
import { seedBrands } from "@/data/catalog";

export async function generateMetadata({ params }: PageProps<"/brands/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: seedBrands.find((b) => b.slug === slug)?.name ?? "Brand" };
}

export default async function BrandPage({ params }: PageProps<"/brands/[slug]">) {
  const { slug } = await params;
  return <BrandView slug={slug} />;
}
