import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsAdmin } from "@/components/admin/settings-view";
import { PageLoader } from "@/components/shared/brand-loader";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <SettingsAdmin />
    </Suspense>
  );
}
