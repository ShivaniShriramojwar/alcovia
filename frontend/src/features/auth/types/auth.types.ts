export const ROLES = ["ADMIN", "CRO", "PARENT", "STUDENT"] as const;
export type Role = (typeof ROLES)[number];
export interface AuthUser { id: string; name: string; email: string; role: Role; isActive: boolean; isEmailVerified: boolean; lastLoginAt: string | null; }
export interface LoginInput { email: string; password: string; }
export interface AuthResponse { accessToken: string; user: AuthUser; }
export interface ApiSuccess<T> { success: true; data: T; }
export interface ApiErrorDetail { path: string; message: string; code: string; }
export interface ApiError { success: false; error: { code: string; message: string; details?: ApiErrorDetail[] }; retryAfterSeconds?: number; requestId?: string; }
