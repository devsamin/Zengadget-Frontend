import type { Metadata } from "next";
import { BrandView } from "@/components/storefront/listing-views";
import { publicGet } from "@/lib/api/server";

export async function generateMetadata({ params }: PageProps<"/brands/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const brand = await publicGet<{ name: string }>(`/brands/${encodeURIComponent(slug)}/`);
  return { title: brand?.name ?? "Brand" };
}

export default async function BrandPage({ params }: PageProps<"/brands/[slug]">) {
  const { slug } = await params;
  return <BrandView slug={slug} />;
}
