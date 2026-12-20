import type { Metadata } from "next";
import { CategoriesView } from "@/components/storefront/listing-views";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return <CategoriesView />;
}
