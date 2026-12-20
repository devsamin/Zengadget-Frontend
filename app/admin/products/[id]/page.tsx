import type { Metadata } from "next";
import { ProductFormView } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Edit product" };

export default async function Page({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  return <ProductFormView id={id} />;
}
