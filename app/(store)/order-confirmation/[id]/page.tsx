import type { Metadata } from "next";
import { ConfirmationView } from "@/components/storefront/order-views";

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false } };

export default async function ConfirmationPage({ params }: PageProps<"/order-confirmation/[id]">) {
  const { id } = await params;
  return <ConfirmationView id={id} />;
}
