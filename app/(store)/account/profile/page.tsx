import type { Metadata } from "next";
import { AccountProfile } from "@/components/storefront/account-views";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return <AccountProfile />;
}
