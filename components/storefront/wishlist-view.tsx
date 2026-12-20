"use client";

import { Heart, ShoppingBag } from "lucide-react";
import { ProductGrid } from "@/components/products/product-grid";
import { Crumbs } from "@/components/shared/crumbs";
import { EmptyState, GridSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useHydrated, useSession, useStoreProducts } from "@/hooks/use-store";
import { addToCart } from "@/lib/shop-actions";
import { PageHeading } from "./listing-views";

export function WishlistView() {
  const hydrated = useHydrated();
  const { wishlist } = useSession();
  const products = useStoreProducts().filter((p) => wishlist.includes(p.id));
  const inStock = products.filter((p) => p.stock > 0);

  return (
    <div className="container-page py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Wishlist" }]} />
      <PageHeading title="Your wishlist" description="Saved on this device." />
      {!hydrated ? (
        <GridSkeleton items={4} />
      ) : products.length ? (
        <>
          {inStock.length > 1 && (
            <Button variant="dark" className="mb-4" onClick={() => inStock.forEach((p) => addToCart(p))}>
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
