import { ArrowRight } from "lucide-react";
import Link from "next/link";

export function SectionHeading({
  title,
  subtitle,
  href,
  linkLabel = "View all",
  children,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
      {href && (
        <Link href={href} className="group flex items-center gap-1.5 text-sm font-semibold hover:text-brand-ink">
          {linkLabel}
          <ArrowRight className="size-4 transition group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
