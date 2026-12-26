import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoader } from "@/components/shared/brand-loader";
import { AllProductsView } from "@/components/storefront/listing-views";

export const metadata: Metadata = { title: "All products" };

export default function ProductsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AllProductsView />
    </Suspense>
  );
}
