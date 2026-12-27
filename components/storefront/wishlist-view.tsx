"use client";

import { Heart, LogIn, ShoppingBag } from "lucide-react";
import { ProductGrid } from "@/components/products/product-grid";
import { Crumbs } from "@/components/shared/crumbs";
import { EmptyState, GridSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/queries/use-wishlist";
import { useAuth } from "@/hooks/use-auth";
import { useShopActions } from "@/lib/shop-actions";
import { PageHeading } from "./listing-views";

export function WishlistView() {
  const { isAuthenticated, isLoading } = useAuth();
  const { products, isPending } = useWishlist();
  const { addToCart } = useShopActions();
  const inStock = products.filter((p) => p.stock > 0);

  return (
    <div className="container-page py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Wishlist" }]} />
      <PageHeading title="Your wishlist" description="Saved to your account." />
      {isLoading ? (
        <GridSkeleton items={4} />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={LogIn}
          title="Sign in to see your wishlist"
          description="Your saved items are kept with your account so they follow you across devices."
          action={{ label: "Sign in", href: "/login" }}
        />
      ) : isPending ? (
        <GridSkeleton items={4} />
      ) : products.length ? (
        <>
          {inStock.length > 1 && (
            <Button variant="dark" className="mb-4"
              onClick={async () => {
                for (const p of inStock) await addToCart(p);
              }}
            >
              <ShoppingBag /> Add all to cart
            </Button>
          )}
          <ProductGrid products={products} />
        </>
      ) : (
        <EmptyState icon={Heart} title="No saved items yet" description="Tap the heart on any product to keep it here." action={{ label: "Explore products", href: "/products" }} />
      )}
    </div>
  );
}
