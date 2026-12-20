import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

const sizes = { sm: "text-sm", md: "text-base", lg: "text-3xl" };

export function Price({
  price,
  compareAt,
  size = "md",
  className,
}: {
  price: number;
  compareAt?: number | null;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 tabular-nums", className)}>
      <span className={cn("font-bold text-foreground", sizes[size])}>{money(price)}</span>
      {compareAt ? (
        <>
          <span className="sr-only">Previous price</span>
          <del className={cn("text-muted-foreground", size === "lg" ? "text-lg" : "text-xs")}>{money(compareAt)}</del>
        </>
      ) : null}
    </p>
  );
}
