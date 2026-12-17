import { apiClient } from "@/lib/api/client";
import type { ApiSuccess, AuthResponse, AuthUser, LoginInput } from "../types/auth.types";
import { withRefreshLock } from "../lib/auth-session";
export const authApi = {
  async login(input: LoginInput) { const { data } = await apiClient.post<ApiSuccess<AuthResponse>>("/auth/login", input); return data.data; },
  async refresh() { return withRefreshLock(async () => { const { data } = await apiClient.post<ApiSuccess<AuthResponse>>("/auth/refresh"); return data.data; }); },
  async logout() { await apiClient.post("/auth/logout"); },
  async me() { const { data } = await apiClient.get<ApiSuccess<{ user: AuthUser }>>("/auth/me"); return data.data.user; },
  async revokeAllSessions() { await apiClient.delete("/auth/sessions"); },
  async revokeSession(sessionId: string) { await apiClient.delete(`/auth/sessions/${sessionId}`); },
};
