"use client";

import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useCallback } from "react";
import { run } from "@/lib/feedback";
import { adminCatalog, adminContent, adminInsights, adminInventory, adminMarketing, adminSales } from "@/services/api/admin";

export const ADMIN_KEY = "admin";

function useAdminQuery<T>(key: QueryKey, queryFn: () => Promise<T>, enabled = true) {
  return useQuery({ queryKey: [ADMIN_KEY, ...key], queryFn, enabled, staleTime: 30_000 });
}

export const useAdminProducts = () => useAdminQuery(["products"], adminCatalog.products);
export const useAdminProduct = (id: string | undefined) =>
  useAdminQuery(["product", id], () => adminCatalog.product(id!), Boolean(id));
export const useAdminCategories = () => useAdminQuery(["categories"], adminCatalog.categories);
export const useAdminBrands = () => useAdminQuery(["brands"], adminCatalog.brands);

export const useInventory = () => useAdminQuery(["inventory"], adminInventory.items);
export const useInventoryLogs = () => useAdminQuery(["inventory-logs"], adminInventory.logs);

export const useAdminOrders = (params: Parameters<typeof adminSales.orders>[0] = {}, enabled = true) =>
  useAdminQuery(["orders", params], () => adminSales.orders(params), enabled);
export const useAdminOrder = (number: string) => useAdminQuery(["order", number], () => adminSales.order(number));
export const usePendingOrderCount = () => useAdminQuery(["orders-pending"], () => adminSales.orderCount("Pending"));
export const useAdminCustomers = () => useAdminQuery(["customers"], adminSales.customers);
export const useAdminCustomer = (id: string | undefined) =>
  useAdminQuery(["customer", id], () => adminSales.customer(id!), Boolean(id));
export const useAdminReviews = () => useAdminQuery(["reviews"], adminSales.reviews);
export const usePendingReviewCount = () => useAdminQuery(["reviews-pending"], () => adminSales.reviewCount("pending"));

export const useCoupons = () => useAdminQuery(["coupons"], adminMarketing.coupons);
export const useDiscounts = () => useAdminQuery(["discounts"], adminMarketing.discounts);
export const useFlashSale = () => useAdminQuery(["flash-sale"], adminMarketing.flashSale);
export const useBanners = () => useAdminQuery(["banners"], adminMarketing.banners);
export const useSubscribers = () => useAdminQuery(["subscribers"], adminMarketing.subscribers);

export const useHomeSections = () => useAdminQuery(["home-sections"], adminContent.sections);
export const useSiteContent = () => useAdminQuery(["content"], adminContent.content);
export const useAdminSettings = () => useAdminQuery(["settings"], adminContent.settings);

export const useDashboard = (days: number) => useAdminQuery(["dashboard", days], () => adminInsights.dashboard(days));
export const useReport = (from: string, to: string) => useAdminQuery(["report", from, to], () => adminInsights.report(from, to));
export const useNotifications = () => useAdminQuery(["notifications"], adminInsights.notifications);
export const useAdminSearch = (q: string) => useAdminQuery(["search", q], () => adminInsights.search(q), q.length >= 2);
export const useStaff = () => useAdminQuery(["staff"], adminInsights.staff);
export const useStaffInvitations = () => useAdminQuery(["staff-invitations"], adminInsights.staffInvitations);

/** Runs a write, reports the outcome, then reloads whatever is on screen. */
export function useAdminAction() {
  const client = useQueryClient();
  return useCallback(
    (action: () => unknown | Promise<unknown>, success?: string) =>
      run(async () => {
        try {
          await action();
        } finally {
          // The signed-in user is unaffected; everything else may show changed data.
          await client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "auth" });
        }
      }, success),
    [client],
  );
}
