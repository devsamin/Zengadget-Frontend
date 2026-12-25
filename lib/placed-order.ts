/** A short-lived handoff for the order just placed at checkout.
 *
 * The confirmation page needs the order it just created, but `GET /orders/{number}/` is
 * auth-only — a guest can't read their own fresh order that way. So checkout stashes the
 * full order (and the phone, for guest payment-status polling) here in memory, and the
 * confirmation page reads it. It lives for one navigation and is cleared after reading;
 * on a hard refresh it's gone (guests then see a prompt to track by number + phone). */

import type { OrderView } from "@/services/api/orders";

interface PlacedOrder {
  order: OrderView;
  phone: string;
}

let placed: PlacedOrder | null = null;

export function setPlacedOrder(order: OrderView, phone: string) {
  placed = { order, phone };
}

export function getPlacedOrder(number: string): PlacedOrder | null {
  if (placed && placed.order.id === number) return placed;
  return null;
}

export function clearPlacedOrder() {
  placed = null;
}
