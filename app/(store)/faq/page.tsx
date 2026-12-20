import type { Metadata } from "next";
import { FaqView } from "@/components/storefront/info-views";

export const metadata: Metadata = { title: "FAQs" };

export default function Page() {
  return <FaqView />;
}
