"use client";

import { Check, Clock, MessageSquare, Star, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Confirm } from "@/components/shared/confirm-button";
import { Stars } from "@/components/shared/rating";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { useAdminAction, useAdminReviews } from "@/hooks/queries/use-admin";
import { formatDate } from "@/lib/format";
import { adminSales, type AdminReview } from "@/services/api/admin";
import { type Column, DataTable } from "./data-table";
import { Load } from "./load";
import { PageHeader, SelectBox, StatCard } from "./ui-kit";

export function ReviewsAdmin() {
  return <Load query={useAdminReviews()}>{(reviews) => <Reviews reviews={reviews} />}</Load>;
}

function Reviews({ reviews }: { reviews: AdminReview[] }) {
  const act = useAdminAction();
  const [status, setStatus] = useState("all");
  const [rating, setRating] = useState("all");
  const approved = reviews.filter((r) => r.status === "approved");
  // Pending reviews come first so they are not missed.
  const rows = reviews
    .filter((r) => (status === "all" || r.status === status) && (rating === "all" || r.rating === Number(rating)))
    .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.createdAt.localeCompare(a.createdAt));

  const columns: Column<AdminReview>[] = [
    {
      key: "review",
      header: "Review",
      cell: (r) => (
        <div className="max-w-md min-w-64 whitespace-normal">
          <p className="text-sm font-bold">{r.title}</p>
          <p className="text-sm text-muted-foreground">{r.comment}</p>
          <p className="mt-1 text-xs">
            <Link href={`/admin/products/${r.productId}`} className="font-semibold text-brand-ink hover:underline">
              {r.productName}
            </Link>
          </p>
        </div>
      ),
    },
    {
      key: "author",
      header: "Customer",
      sort: (r) => r.author,
      cell: (r) => (
        <span className="whitespace-nowrap">
          <span className="block font-semibold">{r.author}</span>
          <span className="text-xs text-muted-foreground">{r.verified ? "Verified buyer" : "Unverified"}</span>
        </span>
      ),
    },
    { key: "rating", header: "Rating", sort: (r) => r.rating, cell: (r) => <Stars value={r.rating} /> },
    { key: "date", header: "Date", sort: (r) => r.createdAt, cell: (r) => <span className="whitespace-nowrap">{formatDate(r.createdAt)}</span> },
    { key: "status", header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button variant="outline" size="icon-sm" disabled={r.status === "approved"} onClick={() => act(() => adminSales.setReviewStatus(r.id, "approved"), "Review approved")} aria-label={`Approve review by ${r.author}`}>
            <Check className="text-emerald-700" />
          </Button>
          <Button variant="outline" size="icon-sm" disabled={r.status === "rejected"} onClick={() => act(() => adminSales.setReviewStatus(r.id, "rejected"), "Review rejected")} aria-label={`Reject review by ${r.author}`}>
            <X className="text-amber-700" />
          </Button>
          <Confirm
            trigger={
              <Button variant="outline" size="icon-sm" className="text-destructive" aria-label={`Delete review by ${r.author}`}>
                <Trash2 />
              </Button>
            }
            title="Delete this review?"
            description="It will be removed permanently. Reject it instead if you only want to hide it."
            onConfirm={() => act(() => adminSales.removeReview(r.id), "Review deleted")}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Reviews" description="Only approved reviews appear in the store and count towards ratings." />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <StatCard label="Total reviews" value={String(reviews.length)} icon={MessageSquare} />
        <StatCard label="Awaiting approval" value={String(reviews.filter((r) => r.status === "pending").length)} icon={Clock} />
        <StatCard label="Average rating" value={approved.length ? (approved.reduce((s, r) => s + r.rating, 0) / approved.length).toFixed(1) : "–"} icon={Star} />
      </div>
      <DataTable
        key={`${status}-${rating}`}
        rows={rows}
        columns={columns}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.author} ${r.title} ${r.comment} ${r.productName}`}
        searchPlaceholder="Search reviews"
        toolbar={
          <>
            <SelectBox
              aria-label="Filter by status"
              value={status}
              onChange={setStatus}
              className="w-40"
              options={[
                { value: "all", label: "All statuses" },
                { value: "pending", label: "Pending" },
                { value: "approved", label: "Approved" },
                { value: "rejected", label: "Rejected" },
              ]}
            />
            <SelectBox aria-label="Filter by rating" value={rating} onChange={setRating} className="w-36" options={[{ value: "all", label: "All ratings" }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} stars` }))]} />
          </>
        }
      />
    </>
  );
}
