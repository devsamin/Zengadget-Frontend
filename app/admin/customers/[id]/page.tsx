import type { Metadata } from "next";
import { CustomerDetailAdmin } from "@/components/admin/sales-views";

export const metadata: Metadata = { title: "Customer profile" };

export default async function Page({ params }: PageProps<"/admin/customers/[id]">) {
  const { id } = await params;
  return <CustomerDetailAdmin id={id} />;
}
