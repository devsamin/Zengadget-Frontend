import type { Metadata } from "next";
import { PolicyView } from "@/components/storefront/info-views";

export const metadata: Metadata = { title: "Terms & conditions" };

export default function Page() {
  return <PolicyView kind="terms" />;
}
