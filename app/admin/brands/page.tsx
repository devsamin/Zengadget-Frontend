import type { Metadata } from "next";
import { BrandsAdmin } from "@/components/admin/taxonomy-views";

export const metadata: Metadata = { title: "Brands" };

export default function Page() {
  return <BrandsAdmin />;
}
