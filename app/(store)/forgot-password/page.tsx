import type { Metadata } from "next";
import { ForgotPasswordView } from "@/components/storefront/auth-view";

export const metadata: Metadata = { title: "Reset password" };

export default function Page() {
  return <ForgotPasswordView />;
}
