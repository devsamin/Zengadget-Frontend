import type { Metadata } from "next";
import { PolicyView } from "@/components/storefront/info-views";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return <PolicyView kind="privacy" />;
}
