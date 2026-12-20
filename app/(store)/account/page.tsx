import type { Metadata } from "next";
import { AccountOverview } from "@/components/storefront/account-views";

export const metadata: Metadata = { title: "My account" };

export default function Page() {
  return <AccountOverview />;
}
