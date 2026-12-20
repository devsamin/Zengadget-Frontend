import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-800",
  Confirmed: "bg-sky-100 text-sky-800",
  Processing: "bg-violet-100 text-violet-800",
  Shipped: "bg-indigo-100 text-indigo-800",
  Delivered: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-red-100 text-red-800",
  Returned: "bg-neutral-200 text-neutral-700",
  active: "bg-emerald-100 text-emerald-800",
  approved: "bg-emerald-100 text-emerald-800",
  visible: "bg-emerald-100 text-emerald-800",
  draft: "bg-amber-100 text-amber-800",
  pending: "bg-amber-100 text-amber-800",
  archived: "bg-neutral-200 text-neutral-700",
  inactive: "bg-neutral-200 text-neutral-700",
  hidden: "bg-neutral-200 text-neutral-700",
  blocked: "bg-red-100 text-red-800",
  rejected: "bg-red-100 text-red-800",
  expired: "bg-red-100 text-red-800",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap capitalize", tones[status] ?? "bg-muted", className)}>
      {status}
    </span>
  );
}
