import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsAdmin } from "@/components/admin/settings-view";
import { PageSkeleton } from "@/components/shared/states";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsAdmin />
    </Suspense>
  );
}
