import { apiRequest } from "@/lib/api/client";
import type { ApiReview } from "@/lib/api/catalog-types";
import type { Paginated } from "@/lib/api/types";
import type { Review } from "@/types";

function mapReview(r: ApiReview): Review {
  return {
    id: String(r.id),
    productId: String(r.productId),
    author: r.author,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    status: r.status,
    verified: r.verified,
    createdAt: r.createdAt,
  };
}

export interface ReviewPage {
  reviews: Review[];
  count: number;
  totalPages: number;
  page: number;
}

export const reviewsApi = {
  async list(slug: string, page = 1, pageSize = 20): Promise<ReviewPage> {
    const data = await apiRequest<Paginated<ApiReview>>(`/products/${encodeURIComponent(slug)}/reviews/`, {
      params: { page, pageSize },
      auth: false,
    });
    return {
      reviews: data.results.map(mapReview),
      count: data.count,
      totalPages: data.totalPages,
      page: data.page,
    };
  },

  /** Submit a review (requires auth). rating 1-5, comment >= 10 chars, title optional. */
  async create(slug: string, input: { rating: number; title?: string; comment: string }): Promise<Review> {
    const data = await apiRequest<ApiReview>(`/products/${encodeURIComponent(slug)}/reviews/`, {
      method: "POST",
      body: { rating: input.rating, title: input.title ?? "", comment: input.comment },
    });
    return mapReview(data);
  },
};
