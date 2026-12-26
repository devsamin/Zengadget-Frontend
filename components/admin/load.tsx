"use client";

import { AlertTriangle, type LucideIcon, ShieldAlert } from "lucide-react";
import { PageLoader } from "@/components/shared/brand-loader";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { ApiError, getApiErrorMessage } from "@/lib/api/errors";

interface Query<T> {
  data: T | undefined;
  error: unknown;
  refetch: () => unknown;
}

/** Treats several queries as one: ready when all are, failed when any is. */
export function combine<const T extends readonly Query<unknown>[]>(
  ...queries: T
): Query<{ -readonly [K in keyof T]: T[K] extends Query<infer D> ? D : never }> {
  const ready = queries.every((q) => q.data !== undefined);
  return {
    data: ready ? (queries.map((q) => q.data) as { -readonly [K in keyof T]: T[K] extends Query<infer D> ? D : never }) : undefined,
    error: queries.find((q) => q.data === undefined && q.error)?.error,
    refetch: () => queries.forEach((q) => q.refetch()),
  };
}

/** Skeleton while loading, a message on failure, then the screen. Loaded data survives a failed reload. */
export function Load<T>({
  query,
  notFound,
  children,
}: {
  query: Query<T>;
  notFound?: { icon: LucideIcon; title: string; action: { label: string; href: string } };
  children: (data: T) => React.ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (!query.error) return <PageLoader />;
  const status = query.error instanceof ApiError ? query.error.status : 0;
  if (status === 404 && notFound) return <EmptyState {...notFound} />;
  if (status === 403) return <EmptyState icon={ShieldAlert} title="Your role does not have access to this" />;
  return (
    <div className="py-16 text-center">
      <AlertTriangle className="mx-auto size-8 text-muted-foreground" />
      <p className="mt-3 text-sm text-muted-foreground">{getApiErrorMessage(query.error, "Could not reach the server.")}</p>
      <Button variant="outline" className="mt-4" onClick={() => query.refetch()}>
        Try again
      </Button>
    </div>
  );
}
