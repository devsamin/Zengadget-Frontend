"use client";

import { TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/shared/states";

export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-page py-10">
      <EmptyState icon={TriangleAlert} title="Something went wrong" description="This page hit a problem. Trying again usually fixes it." action={{ label: "Try again", onClick: reset }} />
    </div>
  );
}
