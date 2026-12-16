import { useEffect, type ReactNode } from "react";
import { SWRConfig } from "swr";
import { useAuthStore } from "@/features/auth/store/auth.store";
export function AppProviders({ children }: { children: ReactNode }) { const initializeAuth = useAuthStore((state) => state.initializeAuth); useEffect(() => { void initializeAuth(); }, [initializeAuth]); return <SWRConfig value={{ shouldRetryOnError: false, revalidateOnFocus: false }}>{children}</SWRConfig>; }
