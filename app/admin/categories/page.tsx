import type { Metadata } from "next";
import { CategoriesAdmin } from "@/components/admin/taxonomy-views";

export const metadata: Metadata = { title: "Categories" };

export default function Page() {
  return <CategoriesAdmin />;
}
