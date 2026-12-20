"use client";

import { TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/shared/states";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return <EmptyState icon={TriangleAlert} title="This panel failed to load" description="Try again. If it keeps happening, reset the demo data from the profile menu." action={{ label: "Try again", onClick: reset }} />;
}
