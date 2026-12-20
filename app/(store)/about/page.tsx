import type { Metadata } from "next";
import { AboutView } from "@/components/storefront/info-views";

export const metadata: Metadata = { title: "About us" };

export default function Page() {
  return <AboutView />;
}
