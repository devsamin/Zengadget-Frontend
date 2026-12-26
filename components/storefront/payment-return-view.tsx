"use client";

import { CheckCircle2, Clock, XCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

const RESULTS = {
  paid: { icon: CheckCircle2, tone: "text-emerald-600", title: "Payment received", text: "Thank you. Your order is paid and we will start preparing it." },
  pending: { icon: Clock, tone: "text-amber-600", title: "Payment is being confirmed", text: "We are waiting for the payment gateway. This usually takes a few minutes." },
  failed: { icon: XCircle, tone: "text-destructive", title: "Payment failed", text: "No money was taken for this order. You can try again from your order." },
  cancelled: { icon: XCircle, tone: "text-destructive", title: "Payment cancelled", text: "Your order is saved. Unpaid online orders are cancelled after a while." },
};

export function PaymentReturnView({ order, result }: { order: string; result: string }) {
  const { isAuthenticated } = useAuth();
  const { icon: Icon, tone, title, text } = RESULTS[result as keyof typeof RESULTS] ?? RESULTS.pending;
  return (
    <div className="container-page max-w-lg py-16 text-center">
      <Icon className={`mx-auto size-14 ${tone}`} />
      <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
      {order && <p className="mt-1 text-sm font-semibold">Order {order}</p>}
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {/* Order pages need a signed-in owner; guests look theirs up with the phone number. */}
        <Button asChild size="lg">
          <Link href={isAuthenticated && order ? `/account/orders/${order}` : "/track-order"}>{isAuthenticated ? "View order" : "Track order"}</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Continue shopping</Link>
        </Button>
      </div>
    </div>
  );
}
