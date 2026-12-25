/** Response/request shapes for the ZenGadget API. camelCase on the wire. */

export type UserRole = "customer" | "staff" | "manager" | "admin";

/** The signed-in user's profile (GET /users/me/, and the `user` field on login). */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  // Staff accounts with no linked customer return null for these.
  phone: string | null;
  city: string | null;
  address: string | null;
  role: UserRole;
  isEmailVerified: boolean;
  customerId: string | null;
  joinedAt: string;
}

export interface TokenPair {
  access: string;
  refresh: string;
}

export interface LoginResponse extends TokenPair {
  user: AuthUser;
}

export interface RegisterRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
  passwordConfirm: string;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface ProfileUpdate {
  name?: string;
  phone?: string;
  city?: string;
  address?: string;
}

/** Custom pagination envelope used by products / reviews / orders / admin lists. */
export interface Paginated<T> {
  count: number;
  totalPages: number;
  page: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
