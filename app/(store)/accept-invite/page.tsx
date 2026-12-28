import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoader } from "@/components/shared/brand-loader";
import { AcceptInviteView } from "@/components/storefront/auth-view";

export const metadata: Metadata = { title: "Accept invitation", robots: { index: false }, referrer: "no-referrer" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AcceptInviteView />
    </Suspense>
  );
}
