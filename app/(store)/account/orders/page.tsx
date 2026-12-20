import type { Metadata } from "next";
import { AccountOrders } from "@/components/storefront/account-views";

export const metadata: Metadata = { title: "Order history" };

export default function Page() {
  return <AccountOrders />;
}
