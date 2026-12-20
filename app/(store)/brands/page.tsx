import type { Metadata } from "next";
import { BrandsView } from "@/components/storefront/listing-views";

export const metadata: Metadata = { title: "Brands" };

export default function BrandsPage() {
  return <BrandsView />;
}
