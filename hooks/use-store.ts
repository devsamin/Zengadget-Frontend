"use client";

import { useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import type { Customer } from "@/types";

export { useHydrated } from "@/hooks/use-hydrated";

/**
 * The signed-in shopper, mapped from the real authenticated user to the `Customer`
 * shape the UI expects. Returns null when signed out.
 */
export function useCurrentCustomer(): Customer | null {
  const { user } = useAuth();
  return useMemo(() => {
    if (!user) return null;
    return {
      id: user.customerId ?? user.id,
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
      city: user.city ?? "",
      address: user.address ?? "",
      status: "active",
      joinedAt: user.joinedAt,
    };
  }, [user]);
}
