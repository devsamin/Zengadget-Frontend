import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoader } from "@/components/shared/brand-loader";
import { CheckoutView } from "@/components/storefront/checkout-view";

export const metadata: Metadata = { title: "Checkout" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <CheckoutView />
    </Suspense>
  );
}
