import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoader } from "@/components/shared/brand-loader";
import { SearchView } from "@/components/storefront/listing-views";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <SearchView />
    </Suspense>
  );
}
