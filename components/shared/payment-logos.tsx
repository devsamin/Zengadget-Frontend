import Image from "next/image";
import type { PaymentMethod } from "@/types";

/** The artwork of each payment method, sized for a 36px tall badge. */
export const PAYMENT_LOGOS: Record<PaymentMethod, { src: string; alt: string; width: number; height: number }[]> = {
  cod: [{ src: "/payments/cod.svg", alt: "", width: 40, height: 25 }],
  bkash: [{ src: "/payments/bkash.svg", alt: "bKash", width: 64, height: 28 }],
  nagad: [{ src: "/payments/nagad.svg", alt: "Nagad", width: 70, height: 30 }],
  card: [
    { src: "/payments/visa.svg", alt: "Visa", width: 46, height: 15 },
    { src: "/payments/mastercard.svg", alt: "Mastercard", width: 31, height: 24 },
  ],
};

/** Decorative: the method's name is always written next to it. */
export function PaymentBadge({ method }: { method: PaymentMethod }) {
  return (
    <span className="flex h-11 w-22 shrink-0 items-center justify-center gap-1.5 rounded-lg border bg-white px-1.5">
      {PAYMENT_LOGOS[method].map((logo) => (
        <Image key={logo.src} {...logo} alt="" unoptimized className={method === "card" ? "w-1/2 min-w-0 shrink object-contain" : undefined} />
      ))}
    </span>
  );
}
