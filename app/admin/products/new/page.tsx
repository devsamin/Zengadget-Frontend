import type { Metadata } from "next";
import { ProductFormView } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
  return <ProductFormView />;
}
