import { Menu, Bell, Search, LogOut } from "lucide-react";

import { Link } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/auth.store";

type HeaderProps = {
  onMenuClick: () => void;
};

export function Header({ onMenuClick }: HeaderProps) {
  const { user, logout } = useAuthStore();
  const initials = user?.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() ?? "--";
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur sm:px-6">
      {/* Left Section */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-md p-2 hover:bg-muted lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="size-5" />
        </button>

        <div className="hidden items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 md:flex">
          <Search className="size-4 text-muted-foreground" />

          <span className="text-sm text-muted-foreground">
            Search students, notifications...
          </span>

          <kbd className="ml-6 rounded border bg-background px-1.5 py-0.5 text-xs text-muted-foreground">
            ⌘ K
          </kbd>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-3">
        <Link
          to="/notifications"
          aria-label="View notifications"
          className="relative rounded-lg p-2 hover:bg-muted"
        >
          <Bell className="size-5" />

          <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive" />
        </Link>

        <div className="hidden h-8 w-px bg-border sm:block" />

        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {initials}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{user?.role}</p>
          </div>

          <button type="button" onClick={() => void logout()} aria-label="Sign out" className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"><LogOut className="size-4" /></button>
        </div>
      </div>
    </header>
  );
}
