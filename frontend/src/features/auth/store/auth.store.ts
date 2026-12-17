import { create } from "zustand";
import { authApi } from "../api/auth.api";
import type { AuthUser, LoginInput, Role } from "../types/auth.types";
import { tokenStore } from "@/lib/api/token-store";
import { setAuthFailureHandler } from "@/lib/api/interceptors";
import { broadcastLogout, isInvalidRefreshSession, subscribeToLogout } from "../lib/auth-session";
interface AuthState { user: AuthUser | null; role: Role | null; accessToken: string | null; isAuthenticated: boolean; isInitializing: boolean; initializationError: string | null; setUser(user: AuthUser | null): void; setAccessToken(token: string | null): void; login(input: LoginInput): Promise<AuthUser>; logout(): Promise<void>; initializeAuth(): Promise<void>; clearAuth(): void; }
let initializationPromise: Promise<void> | null = null;
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null, role: null, accessToken: null, isAuthenticated: false, isInitializing: true, initializationError: null,
  setUser: (user) => set({ user, role: user?.role ?? null, isAuthenticated: Boolean(user?.isActive) }),
  setAccessToken: (accessToken) => { tokenStore.set(accessToken); set({ accessToken }); },
  async login(input) { const result = await authApi.login(input); if (!result.user.isActive) { get().clearAuth(); throw new Error("This account is inactive."); } get().setAccessToken(result.accessToken); get().setUser(result.user); set({ initializationError: null }); return result.user; },
  async logout() { try { await authApi.logout(); } finally { get().clearAuth(); broadcastLogout(); } },
  async initializeAuth() {
    if (get().isAuthenticated) return;
    initializationPromise ??= (async () => {
      set({ isInitializing: true, initializationError: null });
      try {
        const result = await authApi.refresh();
        get().setAccessToken(result.accessToken);
        get().setUser(result.user);
      } catch (error) {
        if (isInvalidRefreshSession(error)) get().clearAuth();
        else set({ initializationError: "We could not restore your session. Check your connection and try again." });
      } finally {
        set({ isInitializing: false });
        initializationPromise = null;
      }
    })();
    return initializationPromise;
  },
  clearAuth() { tokenStore.clear(); set({ user: null, role: null, accessToken: null, isAuthenticated: false, initializationError: null }); },
}));
const clearInvalidSession = (error: unknown) => {
  if (!isInvalidRefreshSession(error)) return;
  useAuthStore.getState().clearAuth();
  broadcastLogout();
};
setAuthFailureHandler(clearInvalidSession);
subscribeToLogout(() => useAuthStore.getState().clearAuth());
