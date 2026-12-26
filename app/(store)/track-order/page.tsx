import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoader } from "@/components/shared/brand-loader";
import { TrackOrderView } from "@/components/storefront/order-views";

export const metadata: Metadata = { title: "Track order" };

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <TrackOrderView />
    </Suspense>
  );
}
