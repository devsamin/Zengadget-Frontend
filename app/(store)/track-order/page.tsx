import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/states";
import { TrackOrderView } from "@/components/storefront/order-views";

export const metadata: Metadata = { title: "Track order" };

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TrackOrderView />
    </Suspense>
  );
}
