import type { Metadata } from "next";
import { PolicyView } from "@/components/storefront/info-views";

export const metadata: Metadata = { title: "Returns & refunds" };

export default function Page() {
  return <PolicyView kind="returns" />;
}
