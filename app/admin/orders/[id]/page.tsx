import type { Metadata } from "next";
import { OrderDetailAdmin } from "@/components/admin/sales-views";

export const metadata: Metadata = { title: "Order details" };

export default async function Page({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  return <OrderDetailAdmin id={id} />;
}
