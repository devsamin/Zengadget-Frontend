import type { Metadata } from "next";
import { PaymentReturnView } from "@/components/storefront/payment-return-view";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };

/** The backend redirects here after SSLCommerz: `?order=ZG-10501&payment=paid|pending|failed|cancelled`. */
export default async function PaymentReturnPage({ searchParams }: PageProps<"/checkout/success">) {
  const { order, payment } = await searchParams;
  return <PaymentReturnView order={typeof order === "string" ? order : ""} result={typeof payment === "string" ? payment : "pending"} />;
}
