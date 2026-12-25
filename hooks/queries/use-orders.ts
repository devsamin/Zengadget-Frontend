"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ordersApi, type OrderView } from "@/services/api/orders";
import { paymentsApi } from "@/services/api/payments";
import { useAuth } from "@/hooks/use-auth";
import { orderKeys } from "./keys";

/** The signed-in customer's order history (paginated). Disabled for guests. */
export function useOrders(page = 1, pageSize = 20) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: orderKeys.list(page),
    queryFn: () => ordersApi.list(page, pageSize),
    enabled: isAuthenticated,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

/** A single order by number (auth-only). Used by account order detail. */
export function useOrder(number: string, enabled = true) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: orderKeys.detail(number),
    queryFn: () => ordersApi.get(number),
    enabled: enabled && isAuthenticated && Boolean(number),
    staleTime: 30 * 1000,
  });
}

/** Cancel a Pending order; writes the updated order into the cache and refreshes lists. */
export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (number: string) => ordersApi.cancel(number),
    onSuccess: (order: OrderView) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}

/** Poll an order's payment status (public with phone). Used by the confirmation page for
 * online payments; stops polling once the order is paid or no longer pending. */
export function usePaymentStatus(number: string, phone: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: orderKeys.paymentStatus(number),
    queryFn: () => paymentsApi.status(number, phone),
    enabled: enabled && Boolean(number),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 4000;
      return data.paid || data.orderStatus !== "Pending" ? false : 4000;
    },
  });
}
