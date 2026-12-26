/** Field-level validation details: { fieldName: ["message", ...] }. */
export type ApiErrorDetails = Record<string, string[] | string>;

/**
 * A failed API call. The backend always returns errors as
 * `{ "error": { "code", "message", "details?" } }` (see backend utils/exceptions.py).
 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: ApiErrorDetails;

  constructor(status: number, code: string, message: string, details?: ApiErrorDetails) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** The first validation message for a field, if the backend reported one. */
  fieldError(field: string): string | undefined {
    const value = this.details?.[field];
    if (!value) return undefined;
    return Array.isArray(value) ? value[0] : value;
  }
}

/** The first readable string inside (possibly nested) validation details. */
function firstMessage(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      if (key === "retryAfter") continue;
      const found = firstMessage(child);
      if (found) return found;
    }
  }
}

/** A user-facing message for any thrown value: the API's message, or a fallback. */
export function getApiErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (error instanceof ApiError) return firstMessage(error.details) ?? error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** Build an ApiError from a parsed error body, falling back to a generic message. */
export function toApiError(status: number, body: unknown): ApiError {
  const error = (body as { error?: { code?: string; message?: string; details?: ApiErrorDetails } })?.error;
  if (error?.message) {
    return new ApiError(status, error.code ?? "error", error.message, error.details);
  }
  // Non-standard body (e.g. a proxy error page): keep something useful.
  const detail = (body as { detail?: string })?.detail;
  return new ApiError(status, "error", detail ?? `Request failed (${status}).`);
}
