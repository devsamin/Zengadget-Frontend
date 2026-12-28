"use client";

import {
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  ExternalLink,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  type LucideIcon,
  Menu,
  MessageSquare,
  LogOut,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Tag,
  Tags,
  UserCog,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Crumbs } from "@/components/shared/crumbs";
import { Logo } from "@/components/shared/logo";
import { EmptyState } from "@/components/shared/states";
import { ActionButton, Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAdminAction, useAdminProduct, useAdminCustomer, useAdminSearch, useNotifications, usePendingOrderCount, usePendingReviewCount } from "@/hooks/queries/use-admin";
import { useAuth } from "@/hooks/use-auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { run } from "@/lib/feedback";
import { formatDateTime, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { adminInsights, type SearchResults } from "@/services/api/admin";
import { AdminGate, type AdminRole, useRole } from "./access";
import { ChangePasswordDialog } from "./change-password-dialog";

const NAV: { group: string; items: { href: string; label: string; icon: LucideIcon; min?: AdminRole }[] }[] = [
  { group: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }, { href: "/admin/reports", label: "Reports", icon: BarChart3, min: "manager" }] },
  {
    group: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: FolderTree },
      { href: "/admin/brands", label: "Brands", icon: Tags },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes },
    ],
  },
  {
    group: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/reviews", label: "Reviews", icon: MessageSquare },
    ],
  },
  {
    group: "Storefront",
    items: [
      { href: "/admin/promotions", label: "Promotions", icon: Tag, min: "manager" },
      { href: "/admin/content", label: "Content", icon: LayoutTemplate, min: "manager" },
      { href: "/admin/settings", label: "Settings", icon: Settings, min: "manager" },
    ],
  },
];

const ALL_ITEMS = NAV.flatMap((g) => g.items);

function NavList({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const can = useRole();
  const badges: Record<string, number> = {
    "/admin/orders": usePendingOrderCount().data ?? 0,
    "/admin/reviews": usePendingReviewCount().data ?? 0,
  };
  return (
    <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4" aria-label="Admin">
      {NAV.map((group) => (
        <div key={group.group}>
          <p className={cn("mb-1 px-3 text-[11px] font-semibold text-white/35", collapsed && "sr-only")}>{group.group}</p>
          {group.items.filter((item) => can(item.min ?? "staff")).map(({ href, label, icon: Icon }) => {
            const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
            const badge = badges[href];
            const link = (
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? label : undefined}
                className={cn(
                  "relative mb-0.5 flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition",
                  active ? "bg-brand text-ink" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-white",
                  collapsed && "justify-center px-0",
                )}
              >
                <Icon className="size-4.5 shrink-0" />
                {!collapsed && <span className="flex-1">{label}</span>}
                {badge > 0 &&
                  (collapsed ? (
                    <span className="absolute top-1.5 right-2 size-2 rounded-full bg-amber-400" />
                  ) : (
                    <span className={cn("rounded-full px-1.5 text-[11px] font-bold", active ? "bg-ink text-white" : "bg-white/10")}>{badge}</span>
                  ))}
              </Link>
            );
            return collapsed ? (
              <Tooltip key={href}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{label}</TooltipContent>
              </Tooltip>
            ) : (
              <div key={href}>{link}</div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function searchResults(term: string, data: SearchResults | undefined, can: (role: AdminRole) => boolean) {
  const q = term.trim().toLowerCase();
  if (q.length < 2) return [];
  return [
    ...ALL_ITEMS.filter((i) => can(i.min ?? "staff") && i.label.toLowerCase().includes(q)).map((i) => ({ type: "Page", label: i.label, href: i.href })),
    ...(data?.products ?? []).slice(0, 4).map((p) => ({ type: "Product", label: p.name, href: `/admin/products/${p.id}` })),
    ...(data?.orders ?? []).slice(0, 4).map((o) => ({ type: "Order", label: `${o.id} · ${o.customerName} · ${money(o.total)}`, href: `/admin/orders/${o.id}` })),
    ...(data?.customers ?? []).slice(0, 3).map((c) => ({ type: "Customer", label: c.name, href: `/admin/customers/${c.id}` })),
  ].slice(0, 9);
}

function AdminSearch() {
  const can = useRole();
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const query = useDebouncedValue(term.trim(), 300);
  const { data, isFetching } = useAdminSearch(query);
  const results = searchResults(term, query === term.trim() ? data : undefined, can);
  const searching = isFetching || query !== term.trim();
  const go = (href: string) => {
    setOpen(false);
    setTerm("");
    router.push(href);
  };
  return (
    <div
      className="relative w-full max-w-md"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (results[0]) go(results[0].href);
        }}
      >
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          placeholder="Search products, orders, customers…"
          aria-label="Search admin"
          className="h-10 w-full rounded-xl border border-input bg-muted/60 pr-3 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-ring/25"
        />
      </form>
      {open && term.trim().length >= 2 && (
        <ul className="absolute inset-x-0 top-full z-50 mt-2 rounded-xl border bg-popover p-1.5 shadow-lift">
          {results.map((r) => (
            <li key={r.href}>
              <button type="button" onClick={() => go(r.href)} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted">
                <span className="w-16 shrink-0 text-xs text-muted-foreground">{r.type}</span>
                <span className="truncate font-medium">{r.label}</span>
              </button>
            </li>
          ))}
          {!results.length && <li className="px-3 py-4 text-center text-sm text-muted-foreground">{searching ? "Searching…" : "No results"}</li>}
        </ul>
      )}
    </div>
  );
}

function Notifications() {
  const { data } = useNotifications();
  const act = useAdminAction();
  const activities = data?.results ?? [];
  const unread = data?.unread ?? 0;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
          <Bell />
          {unread > 0 && <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">{unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-0 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="font-bold">Notifications</p>
          {unread > 0 && (
            <ActionButton type="button" onClick={() => act(() => adminInsights.markNotificationsRead())} className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand-ink hover:underline">
              Mark all read
            </ActionButton>
          )}
        </div>
        <ul className="max-h-80 divide-y overflow-y-auto">
          {activities.slice(0, 8).map((a) => (
            <li key={a.id} className={cn("flex gap-3 px-4 py-3", !a.read && "bg-brand-soft/60")}>
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", a.read ? "bg-border" : "bg-brand-ink")} />
              <div>
                <p className="text-sm">{a.message}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</p>
              </div>
            </li>
          ))}
          {!activities.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">Nothing yet.</li>}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function ProfileMenu() {
  const { user, logout } = useAuth();
  const can = useRole();
  const [changingPassword, setChangingPassword] = useState(false);
  if (!user) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="flex cursor-pointer items-center gap-2 rounded-xl p-1 pr-2 hover:bg-muted" aria-label="Admin menu">
            <span className="grid size-9 place-items-center rounded-full bg-brand/25 text-brand-ink">
              <UserRound className="size-5" />
            </span>
            <span className="hidden text-left leading-tight md:block">
              <span className="block text-xs font-bold">{user.name}</span>
              <span className="block text-[11px] text-muted-foreground capitalize">{user.role}</span>
            </span>
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {can("manager") && (
            <DropdownMenuItem asChild>
              <Link href="/admin/settings?tab=profile">
                <UserCog /> Profile settings
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setChangingPassword(true)}>
            <KeyRound /> Change password
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/">
              <ExternalLink /> View storefront
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => run(logout, "Signed out")}>
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {changingPassword && <ChangePasswordDialog onClose={() => setChangingPassword(false)} />}
    </>
  );
}

function AdminCrumbs() {
  const pathname = usePathname();
  const [, , section, id] = pathname.split("/");
  const product = useAdminProduct(section === "products" && id !== "new" ? id : undefined).data;
  const customer = useAdminCustomer(section === "customers" ? id : undefined).data;
  const current = ALL_ITEMS.find((i) => i.href === `/admin/${section}`);
  const detail = id === "new" ? "New" : id && (product?.name ?? customer?.name ?? id);
  return (
    <Crumbs
      className="mb-4"
      items={[
        { label: "Admin", href: section ? "/admin" : undefined },
        ...(current ? [{ label: current.label, href: id ? current.href : undefined }] : []),
        ...(detail ? [{ label: detail }] : []),
      ]}
    />
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const can = useRole();
  const section = ALL_ITEMS.find((i) => i.href !== "/admin" && pathname.startsWith(i.href));
  const allowed = can(section?.min ?? "staff");

  return (
    <div className="flex min-h-screen bg-muted/50">
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 flex-col bg-sidebar transition-[width] duration-200 lg:flex", collapsed ? "w-18" : "w-60")}>
        <div className={cn("flex h-16 items-center border-b border-sidebar-border px-5", collapsed && "justify-center px-0")}>
          <Logo href="/admin" light mark={collapsed} />
        </div>
        <NavList collapsed={collapsed} />
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex h-12 cursor-pointer items-center justify-center gap-2 border-t border-sidebar-border text-xs font-semibold text-white/50 hover:text-white"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          {!collapsed && "Collapse"}
        </button>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 gap-0 border-0 bg-sidebar text-white">
          <div className="flex h-16 items-center border-b border-sidebar-border px-5">
            <Logo href="/admin" light />
          </div>
          <SheetTitle className="sr-only">Admin navigation</SheetTitle>
          <SheetDescription className="sr-only">Jump to an admin section</SheetDescription>
          <NavList onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background px-3 sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open admin menu">
            <Menu />
          </Button>
          <AdminSearch />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Button asChild variant="outline" className="hidden sm:inline-flex">
              <Link href="/">
                <ExternalLink /> Store
              </Link>
            </Button>
            <Notifications />
            <ProfileMenu />
          </div>
        </header>
        <main className="w-full max-w-[90rem] min-w-0 flex-1 p-3 sm:p-6">
          <AdminCrumbs />
          {allowed ? children : <EmptyState icon={ShieldAlert} title="Your role does not have access to this page" action={{ label: "Back to dashboard", href: "/admin" }} />}
        </main>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <AdminGate>
      <Frame>{children}</Frame>
    </AdminGate>
  );
}
