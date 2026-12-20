import type { Metadata } from "next";
import { WishlistView } from "@/components/storefront/wishlist-view";

export const metadata: Metadata = { title: "Wishlist" };

export default function Page() {
  return <WishlistView />;
}
