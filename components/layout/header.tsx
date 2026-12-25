"use client";

import { ChevronDown, Flame, Heart, LayoutGrid, Menu, PackageSearch, Phone, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Logo } from "@/components/shared/logo";
import { ProductImage } from "@/components/shared/product-image";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/hooks/queries/use-cart";
import { useCategories } from "@/hooks/queries/use-catalog";
import { useStoreSettings } from "@/hooks/queries/use-storefront";
import { useWishlist } from "@/hooks/queries/use-wishlist";
import { setCartDrawer } from "@/hooks/use-cart-drawer";
import { useCurrentCustomer } from "@/hooks/use-store";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";
import { SearchBar } from "./search-bar";

const NAV_SLUGS = ["audio", "smartwatches", "power-banks", "chargers", "speakers", "computer"];
const INFO_LINKS = [
  { href: "/products", label: "All products" },
  { href: "/brands", label: "Brands" },
  { href: "/track-order", label: "Track order" },
  { href: "/about", label: "About us" },
  { href: "/faq", label: "FAQs" },
  { href: "/contact", label: "Contact" },
];

function useCategoryTree() {
  const { data: categories = [] } = useCategories();
  const visible = categories.filter((c) => c.visible);
  return {
    roots: visible.filter((c) => !c.parentId),
    childrenOf: (id: string) => visible.filter((c) => c.parentId === id),
  };
}

function CountBadge({ value }: { value: number }) {
  if (!value) return null;
  return (
    <span className="absolute -top-1 -right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-ink px-1 text-[10px] font-bold text-brand">
      {value > 99 ? "99+" : value}
    </span>
  );
}

function IconLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link href={href} aria-label={label} className="relative grid size-11 place-items-center rounded-full transition hover:bg-muted">
      {children}
    </Link>
  );
}

function MobileNav() {
  const [open, setOpen] = useState(false);
  const { roots, childrenOf } = useCategoryTree();
  const { data: settings } = useStoreSettings();
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="-ml-2 lg:hidden" aria-label="Open menu">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[86%] gap-0 overflow-y-auto data-[side=left]:sm:max-w-sm">
        <SheetHeader className="border-b">
          <SheetTitle>
            <span onClick={close}>
              <Logo />
            </span>
          </SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
        </SheetHeader>
        <Link href="/products?sale=1" onClick={close} className="mx-4 mt-4 flex items-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-ink">
          <Flame className="size-4" /> Today&apos;s offers
        </Link>
        <Accordion type="single" collapsible className="px-4 py-2">
          {roots.map((root) => (
            <AccordionItem key={root.id} value={root.id}>
              <AccordionTrigger className="text-sm font-semibold hover:no-underline">
                <span className="flex items-center gap-3">
                  <CategoryIcon name={root.icon} className="size-4 text-brand-ink" />
                  {root.name}
                </span>
              </AccordionTrigger>
              <AccordionContent className="pl-7">
                <Link href={`/categories/${root.slug}`} onClick={close} className="block py-2 font-semibold">
                  Shop all
                </Link>
                {childrenOf(root.id).map((child) => (
                  <Link key={child.id} href={`/categories/${child.slug}`} onClick={close} className="block py-2 text-muted-foreground">
                    {child.name}
                  </Link>
                ))}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <div className="border-t p-4">
          {INFO_LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={close} className="block py-2.5 text-sm font-medium">
              {l.label}
            </Link>
          ))}
          {settings?.phone && (
            <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="mt-2 flex items-center gap-2 text-sm font-semibold text-brand-ink">
              <Phone className="size-4" /> {settings.phone}
            </a>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MegaMenu() {
  const pathname = usePathname();
  const { roots, childrenOf } = useCategoryTree();
  const [open, setOpen] = useState<string | null>(null);
  const navRoots = NAV_SLUGS.map((slug) => roots.find((r) => r.slug === slug)).filter(Boolean) as Category[];
  const current = roots.find((r) => r.id === open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(null);

  return (
    <div
      className="relative hidden border-t lg:block"
      onMouseLeave={close}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <nav className="container-page flex h-12 items-center gap-1" aria-label="Categories">
        <button
          type="button"
          onClick={() => setOpen(open === "all" ? null : "all")}
          onMouseEnter={() => setOpen("all")}
          aria-expanded={open === "all"}
          className="mr-2 flex h-9 cursor-pointer items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white"
        >
          <LayoutGrid className="size-4 text-brand" /> All categories <ChevronDown className="size-3.5" />
        </button>
        {navRoots.map((root) => (
          <Link
            key={root.id}
            href={`/categories/${root.slug}`}
            onMouseEnter={() => setOpen(root.id)}
            onFocus={() => setOpen(root.id)}
            onClick={close}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition hover:bg-muted",
              (open === root.id || pathname === `/categories/${root.slug}`) && "bg-muted",
              root.slug === "computer" && "hidden xl:inline-block",
              root.slug === "speakers" && "hidden xl:inline-block",
            )}
          >
            {root.name.replace(" & Adapters", "").replace(" Accessories", "")}
          </Link>
        ))}
        <Link href="/products?sale=1" onMouseEnter={close} className="ml-auto flex items-center gap-1.5 rounded-full bg-brand-soft px-3.5 py-1.5 text-sm font-bold text-brand-ink">
          <Flame className="size-4" /> Offers
        </Link>
        <Link href="/track-order" onMouseEnter={close} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium hover:bg-muted">
          <PackageSearch className="size-4" /> Track order
        </Link>
      </nav>

      {open && (
        <div className="absolute inset-x-0 top-full z-40 border-y bg-popover shadow-lift animate-in fade-in-0 slide-in-from-top-1 duration-150">
          {open === "all" ? (
            <div className="container-page grid grid-cols-5 gap-x-6 gap-y-7 py-7">
              {roots.map((root) => (
                <div key={root.id}>
                  <Link href={`/categories/${root.slug}`} onClick={close} className="flex items-center gap-2 text-sm font-bold hover:text-brand-ink">
                    <CategoryIcon name={root.icon} className="size-4 shrink-0 text-brand-ink" />
                    {root.name}
                  </Link>
                  <ul className="mt-2 space-y-1.5 pl-6">
                    {childrenOf(root.id).map((child) => (
                      <li key={child.id}>
                        <Link href={`/categories/${child.slug}`} onClick={close} className="text-sm text-muted-foreground hover:text-foreground">
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : current ? (
            <div className="container-page grid grid-cols-[1fr_17rem] items-start gap-10 py-7">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">{current.description}</p>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  {childrenOf(current.id).map((child) => (
                    <Link
                      key={child.id}
                      href={`/categories/${child.slug}`}
                      onClick={close}
                      className="rounded-xl border p-4 text-sm font-semibold transition hover:border-brand hover:bg-brand-soft"
                    >
                      {child.name}
                    </Link>
                  ))}
                </div>
                <Link href={`/categories/${current.slug}`} onClick={close} className="mt-4 inline-block text-sm font-semibold text-brand-ink underline-offset-4 hover:underline">
                  Shop all {current.name}
                </Link>
              </div>
              <Link href={`/categories/${current.slug}`} onClick={close} className="relative block aspect-square overflow-hidden rounded-2xl border bg-[#eeefec]">
                <ProductImage src={current.image} alt={current.name} sizes="17rem" className="object-contain" />
              </Link>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const customer = useCurrentCustomer();
  const { itemCount, subtotal } = useCart();
  const wishlistCount = useWishlist().ids.size;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-2 sm:gap-4 lg:h-[4.5rem]">
        <MobileNav />
        <Logo />
        <SearchBar className="mx-auto hidden w-full max-w-2xl md:block" />
        <div className="ml-auto flex items-center md:ml-0">
          <IconLink href="/wishlist" label={`Wishlist, ${wishlistCount} items`}>
            <Heart className="size-5" />
            <CountBadge value={wishlistCount} />
          </IconLink>
          <IconLink href={customer ? "/account" : "/login"} label={customer ? "My account" : "Sign in"}>
            <User className="size-5" />
            {customer && <span className="absolute right-2 bottom-2 size-2 rounded-full bg-brand ring-2 ring-background" />}
          </IconLink>
          <button
            type="button"
            onClick={() => setCartDrawer(true)}
            className="relative ml-1 flex h-11 cursor-pointer items-center gap-2.5 rounded-full px-2.5 transition hover:bg-muted lg:border lg:px-4"
            aria-label={`Open cart, ${itemCount} items`}
          >
            <span className="relative">
              <ShoppingBag className="size-5" />
              <CountBadge value={itemCount} />
            </span>
            <span className="hidden text-sm font-bold tabular-nums lg:inline">{money(subtotal)}</span>
          </button>
        </div>
      </div>
      <div className="container-page pb-3 md:hidden">
        <SearchBar />
      </div>
      <MegaMenu />
    </header>
  );
}
