import { useEffect, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
export function ProtectedRoute({ children }: { children: ReactNode }) { const location = useLocation(); const { user, isAuthenticated, isInitializing, initializeAuth } = useAuthStore(); useEffect(() => { void initializeAuth(); }, [initializeAuth]); if (isInitializing) return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Restoring your session…</div>; if (!isAuthenticated || !user?.isActive) return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />; return children; }
