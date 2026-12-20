import type { Metadata } from "next";
import { ContactView } from "@/components/storefront/info-views";

export const metadata: Metadata = { title: "Contact us" };

export default function Page() {
  return <ContactView />;
}
