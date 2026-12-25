import { apiRequest } from "@/lib/api/client";
import type { ApiPaymentStart, ApiPaymentStatus } from "@/lib/api/order-types";

export interface PaymentStatusView {
  orderNumber: string;
  paid: boolean;
  orderStatus: string;
  paymentStatus: string | null;
  total: number;
}

export const paymentsApi = {
  /** Order payment status. `phone` is required for guest orders (no bearer). */
  async status(number: string, phone?: string): Promise<PaymentStatusView> {
    return apiRequest<ApiPaymentStatus>(`/payments/${encodeURIComponent(number)}/status/`, {
      params: { phone: phone || undefined },
    });
  },

  /** Start (or retry) online payment for an unpaid bKash/Nagad/card order. */
  async initSslcommerz(orderNumber: string, phone?: string): Promise<ApiPaymentStart> {
    return apiRequest<ApiPaymentStart>("/payments/sslcommerz/init/", {
      method: "POST",
      body: { orderNumber, phone: phone || undefined },
    });
  },
};
