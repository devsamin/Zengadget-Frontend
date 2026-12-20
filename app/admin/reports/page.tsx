import type { Metadata } from "next";
import { ReportsAdmin } from "@/components/admin/reports-view";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return <ReportsAdmin />;
}
