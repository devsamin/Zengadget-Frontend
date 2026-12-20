import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/states";
import { AllProductsView } from "@/components/storefront/listing-views";

export const metadata: Metadata = { title: "All products" };

export default function ProductsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AllProductsView />
    </Suspense>
  );
}
