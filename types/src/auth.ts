import { AccountType } from './enums';

// ── Login ────────────────────────────────────────────
export interface LoginRequest {
  identifier: string; // email for admin/mentor, username for group
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  accountType: AccountType;
  mustChangePassword: boolean;
  user: {
    id: string;
    name: string;
    email?: string;
    username?: string;
  };
}

// ── Token ────────────────────────────────────────────
export interface TokenPayload {
  sub: string;
  accountType: AccountType;
  iat: number;
  exp: number;
}

export interface RefreshResponse {
  accessToken: string;
}

// ── Password ─────────────────────────────────────────
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}
