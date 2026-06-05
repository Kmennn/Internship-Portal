import { AccountType } from './enums';
export interface LoginRequest {
    identifier: string;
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
export interface TokenPayload {
    sub: string;
    accountType: AccountType;
    iat: number;
    exp: number;
}
export interface RefreshResponse {
    accessToken: string;
}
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
//# sourceMappingURL=auth.d.ts.map