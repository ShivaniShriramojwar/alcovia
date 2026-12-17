import { ChevronLeft, ChevronRight, GraduationCap, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

import { navigationGroups } from "./navigation";
import { useAuthStore } from "@/features/auth/store/auth.store";

type SidebarProps = {
  isOpen: boolean;
  isCollapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
};

export function Sidebar({ isOpen, isCollapsed, onClose, onToggleCollapse }: SidebarProps) {
  const user = useAuthStore((state) => state.user);
  const initials = user?.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() ?? "--";
  return (
    <aside
      className={cn("fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-sidebar shadow-sm transition-[width,transform] duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 lg:shadow-none", isOpen ? "translate-x-0" : "-translate-x-full", isCollapsed && "lg:w-20")}
    >
      {/* Logo */}
      <div className={cn("flex h-16 items-center justify-between border-b px-5", isCollapsed && "lg:justify-center lg:px-3")}>
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="size-5" />
          </div>

          <div className={cn(isCollapsed && "lg:hidden")}>
            <h2 className="text-lg font-semibold tracking-tight">Alcovia</h2>
            <p className="text-xs text-muted-foreground">Admin Console</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-2 hover:bg-muted lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="size-5" />
        </button>
        <button type="button" onClick={onToggleCollapse} aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"} className="hidden rounded-md p-2 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:block">
          {isCollapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className={cn("flex-1 space-y-7 overflow-y-auto px-3 py-6", isCollapsed && "lg:px-2")}>
        {navigationGroups.map((group) => ({ ...group, items: group.items.filter((item) => user && item.roles.includes(user.role)) })).filter((group) => group.items.length > 0).map((group) => (
          <div key={group.title}>
            <p className={cn("mb-2 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground", isCollapsed && "lg:hidden")}>
              {group.title}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.url}
                    to={item.url}
                    end={item.url === "/dashboard"}
                    onClick={onClose}
                    title={isCollapsed ? item.title : undefined}
                    className={({ isActive }) =>
                      `
                        flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
                        ${
                          isActive
                            ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        }
                      `
                    }
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className={cn(isCollapsed && "lg:hidden")}>{item.title}</span>
                    {isCollapsed ? <span className="sr-only lg:not-sr-only lg:absolute lg:left-20 lg:hidden">{item.title}</span> : null}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className={cn("border-t p-4", isCollapsed && "lg:px-3")}>
        <div className={cn("flex items-center gap-3", isCollapsed && "lg:justify-center")}>
          <div className="flex size-9 items-center justify-center rounded-full bg-muted text-sm font-semibold">
            {initials}
          </div>

          <div className={cn("min-w-0", isCollapsed && "lg:hidden")}>
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{user?.role}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
