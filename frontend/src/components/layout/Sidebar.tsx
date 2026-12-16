import { GraduationCap, X } from "lucide-react";
import { NavLink } from "react-router-dom";

import { navigationGroups } from "./navigation";
import { useAuthStore } from "@/features/auth/store/auth.store";

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const user = useAuthStore((state) => state.user);
  const initials = user?.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() ?? "--";
  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-50
        flex w-64 flex-col
        border-r bg-background
        transition-transform duration-200
        lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
      `}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b px-5">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="size-5" />
          </div>

          <div>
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
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-6">
        {navigationGroups.map((group) => ({ ...group, items: group.items.filter((item) => user && item.roles.includes(user.role)) })).filter((group) => group.items.length > 0).map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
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
                    className={({ isActive }) =>
                      `
                        flex items-center gap-3 rounded-lg px-3 py-2.5
                        text-sm font-medium transition-colors
                        ${
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }
                      `
                    }
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{item.title}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="border-t p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-full bg-muted text-sm font-semibold">
            {initials}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{user?.role}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
