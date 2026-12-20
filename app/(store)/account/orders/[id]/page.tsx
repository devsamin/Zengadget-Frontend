import type { Metadata } from "next";
import { AccountOrderDetail } from "@/components/storefront/account-views";

export const metadata: Metadata = { title: "Order details" };

export default async function AccountOrderPage({ params }: PageProps<"/account/orders/[id]">) {
  const { id } = await params;
  return <AccountOrderDetail id={id} />;
}
