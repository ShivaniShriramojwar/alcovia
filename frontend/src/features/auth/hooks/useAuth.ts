import useSWR from "swr";
import { authApi } from "../api/auth.api";
import { useAuthStore } from "../store/auth.store";
import type { LoginInput } from "../types/auth.types";
export const useAuth = () => useAuthStore();
export const useCurrentUser = () => { const authenticated = useAuthStore((state) => state.isAuthenticated); const setUser = useAuthStore((state) => state.setUser); return useSWR(authenticated ? "/auth/me" : null, authApi.me, { revalidateOnFocus: false, onSuccess: setUser }); };
export const useLogin = () => { const login = useAuthStore((state) => state.login); return { login: (input: LoginInput) => login(input) }; };
export const useLogout = () => { const logout = useAuthStore((state) => state.logout); return { logout }; };
