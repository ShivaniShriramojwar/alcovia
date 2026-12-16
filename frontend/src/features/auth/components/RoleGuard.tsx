import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import type { Role } from "../types/auth.types";
export function RoleGuard({ roles, children, fallback = "/dashboard" }: { roles: readonly Role[]; children: ReactNode; fallback?: string }) { const role = useAuthStore((state) => state.role); return role && roles.includes(role) ? children : <Navigate to={fallback} replace />; }
