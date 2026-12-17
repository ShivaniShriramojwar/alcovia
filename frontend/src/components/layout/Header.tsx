import { Menu, Bell, Search, LogOut, UserRound, ChevronDown } from "lucide-react";
import { useState } from "react";

import { Link } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { useUnreadNotificationCount } from "@/features/notifications/hooks/useNotifications";

type HeaderProps = {
  onMenuClick: () => void;
};

export function Header({ onMenuClick }: HeaderProps) {
  const { user, logout } = useAuthStore();
  const [profileOpen, setProfileOpen] = useState(false);
  const unread = useUnreadNotificationCount();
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

        <div className="hidden h-10 w-full max-w-md items-center gap-2 rounded-lg border bg-background px-3 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 md:flex">
          <Search className="size-4 text-muted-foreground" />

          <span className="flex-1 text-sm text-muted-foreground">
            Search students, notifications...
          </span>

          <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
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

          {(unread.data ?? 0) > 0 ? <span className="absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">{unread.data! > 99 ? "99+" : unread.data}</span> : null}
        </Link>

        <div className="hidden h-8 w-px bg-border sm:block" />

        <div className="relative flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {initials}
          </div>

          <button type="button" onClick={() => setProfileOpen((value) => !value)} aria-expanded={profileOpen} aria-haspopup="menu" className="hidden items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex">
          <div>
            <p className="text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{user?.role}</p>
          </div>
          <ChevronDown className="size-4 text-muted-foreground" />
          </button>
          <button type="button" onClick={() => setProfileOpen((value) => !value)} aria-label="Open profile menu" className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden"><UserRound className="size-4" /></button>
          {profileOpen ? <div role="menu" className="absolute right-0 top-12 z-50 w-52 rounded-xl border bg-popover p-2 text-popover-foreground shadow-lg">
            <div className="border-b px-3 py-2"><p className="text-sm font-medium">{user?.name}</p><p className="text-xs text-muted-foreground">{user?.role}</p></div>
            <button type="button" role="menuitem" onClick={() => void logout()} className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"><LogOut className="size-4" />Sign out</button>
          </div> : null}
        </div>
      </div>
    </header>
  );
}
