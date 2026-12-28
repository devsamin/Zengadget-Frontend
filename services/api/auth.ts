import { apiRequest } from "@/lib/api/client";
import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
  ProfileUpdate,
  RegisterRequest,
  TokenPair,
} from "@/lib/api/types";
import { clearTokens, getRefreshToken, setTokens } from "@/lib/auth/tokens";

export const authApi = {
  async login(input: LoginRequest): Promise<LoginResponse> {
    const data = await apiRequest<LoginResponse>("/auth/login/", {
      method: "POST",
      body: input,
      auth: false,
    });
    setTokens({ access: data.access, refresh: data.refresh });
    return data;
  },

  /** Returns the created user. A 6-digit OTP is emailed; the account must verify before login. */
  register(input: RegisterRequest): Promise<AuthUser> {
    return apiRequest<AuthUser>("/auth/register/", { method: "POST", body: input, auth: false });
  },

  verifyEmail(email: string, otp: string): Promise<{ detail: string }> {
    return apiRequest("/auth/email/verify/", { method: "POST", body: { email, otp }, auth: false });
  },

  resendVerification(email: string): Promise<{ detail: string }> {
    return apiRequest("/auth/email/resend/", { method: "POST", body: { email }, auth: false });
  },

  forgotPassword(email: string): Promise<{ detail: string }> {
    return apiRequest("/auth/password/forgot/", { method: "POST", body: { email }, auth: false });
  },

  resetPassword(input: {
    email: string;
    otp: string;
    newPassword: string;
    newPasswordConfirm: string;
  }): Promise<{ detail: string }> {
    return apiRequest("/auth/password/reset/", { method: "POST", body: input, auth: false });
  },

  /** Accept a staff invitation with the emailed code; the account then signs in with this password. */
  acceptInvite(input: {
    email: string;
    otp: string;
    newPassword: string;
    newPasswordConfirm: string;
  }): Promise<{ detail: string }> {
    return apiRequest("/auth/invite/accept/", { method: "POST", body: input, auth: false });
  },

  async changePassword(input: {
    currentPassword: string;
    newPassword: string;
    newPasswordConfirm: string;
  }): Promise<TokenPair> {
    const data = await apiRequest<TokenPair>("/auth/password/change/", { method: "POST", body: input });
    setTokens(data);
    return data;
  },

  /** Blacklists the refresh token server-side, then clears local tokens. */
  async logout(): Promise<void> {
    const refresh = getRefreshToken();
    try {
      if (refresh) await apiRequest("/auth/logout/", { method: "POST", body: { refresh } });
    } finally {
      clearTokens();
    }
  },

  me(): Promise<AuthUser> {
    return apiRequest<AuthUser>("/users/me/");
  },

  updateProfile(changes: ProfileUpdate): Promise<AuthUser> {
    return apiRequest<AuthUser>("/users/me/", { method: "PATCH", body: changes });
  },
};
