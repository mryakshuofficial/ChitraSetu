"use client";

import React, { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, LogOut, Menu, Moon, Search, Settings, Sun, Upload, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownPopover } from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/providers/theme-provider";
import { useSidebar } from "@/components/providers/sidebar-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { NAVIGATION_ITEMS } from "@/lib/design-tokens";
import { getInitials } from "@/lib/utils";

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenUpload: () => void;
}

export function Header({ searchQuery, onSearchChange, onOpenUpload }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { toggleMobile } = useSidebar();
  const { user, signOut } = useAuth();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const pageTitle = useMemo(() => {
    const match = NAVIGATION_ITEMS.find((item) =>
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    );
    return match?.label ?? "Overview";
  }, [pathname]);

  const fullName = user?.fullName ?? "Account";
  const studioName = user?.studioName ?? "Workspace";
  const userIdentifier = user?.email ?? user?.phone ?? "";

  const handleSignOut = async () => {
    setProfileOpen(false);
    await signOut();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-20 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_92%,transparent)] px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="secondary"
          size="icon"
          onClick={toggleMobile}
          aria-label="Open navigation menu"
          className="lg:hidden"
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.9} />
        </Button>
        <h1 className="truncate text-[18px] font-semibold tracking-[-0.02em] text-[var(--cs-text)] sm:text-[19px]">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <div className="relative hidden md:block">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--cs-muted-text)]"
            strokeWidth={1.85}
            aria-hidden="true"
          />
          <input
            id="global-header-search"
            name="globalSearch"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search events, clients..."
            aria-label="Search events and clients"
            className="h-9 w-[210px] rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] pr-3 pl-9 text-[13px] text-[var(--cs-text)] placeholder:text-[var(--cs-muted-text)] transition-all focus:w-[250px] focus:border-[var(--cs-primary)] focus:bg-[var(--cs-surface)] focus:outline-none lg:w-[230px] lg:focus:w-[280px]"
          />
        </div>

        <Button size="sm" onClick={onOpenUpload} aria-label="Upload Photos" className="h-9 px-3 sm:px-3.5">
          <Upload className="h-4 w-4" strokeWidth={1.9} />
          <span className="hidden sm:inline">Upload Photos</span>
        </Button>

        <DropdownPopover
          open={notifOpen}
          onOpenChange={(open) => {
            setNotifOpen(open);
            if (open) setProfileOpen(false);
          }}
          className="w-[300px] max-w-[calc(100vw-2rem)]"
          trigger={
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)] transition-colors hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
            >
              <Bell className="h-[17px] w-[17px]" strokeWidth={1.85} />
            </button>
          }
        >
          <div className="border-b border-[var(--cs-border)] px-4 py-3">
            <span className="text-[13.5px] font-semibold text-[var(--cs-text)]">Notifications</span>
          </div>
          <div className="px-4 py-6 text-center text-[12.5px] text-[var(--cs-muted-text)]">
            No notifications yet.
          </div>
        </DropdownPopover>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)] transition-colors hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
        >
          <AnimatePresence mode="wait" initial={false}>
            {theme === "light" ? (
              <motion.span key="moon" initial={{ rotate: -45, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 45, opacity: 0 }} transition={{ duration: 0.16 }}>
                <Moon className="h-[17px] w-[17px]" strokeWidth={1.85} />
              </motion.span>
            ) : (
              <motion.span key="sun" initial={{ rotate: -45, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 45, opacity: 0 }} transition={{ duration: 0.16 }}>
                <Sun className="h-[17px] w-[17px]" strokeWidth={1.85} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <DropdownPopover
          open={profileOpen}
          onOpenChange={(open) => {
            setProfileOpen(open);
            if (open) setNotifOpen(false);
          }}
          className="w-[236px]"
          trigger={
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] py-1 pr-2.5 pl-1.5 transition-colors hover:bg-[var(--cs-surface-muted)]"
            >
              <div className="cs-tint-primary flex h-6.5 w-6.5 items-center justify-center rounded-[7px] text-[11px] font-semibold">
                {getInitials(fullName)}
              </div>
              <span className="hidden max-w-[110px] truncate text-[13px] font-medium text-[var(--cs-text)] sm:inline">
                {fullName.split(" ")[0]}
              </span>
            </button>
          }
        >
          <div className="border-b border-[var(--cs-border)] px-3.5 py-3">
            <p className="truncate text-[13px] font-semibold text-[var(--cs-text)]">{fullName}</p>
            <p className="truncate text-[12px] text-[var(--cs-muted-text)]">{studioName}</p>
            {userIdentifier ? (
              <p className="tabular-nums mt-0.5 truncate text-[11px] text-[var(--cs-muted-text)]">
                {userIdentifier}
              </p>
            ) : null}
          </div>
          <div className="p-1.5">
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                router.push("/dashboard/settings");
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[var(--cs-text)] hover:bg-[var(--cs-surface-muted)]"
            >
              <User className="h-4 w-4 text-[var(--cs-muted-text)]" /> Profile
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                router.push("/dashboard/settings");
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[var(--cs-text)] hover:bg-[var(--cs-surface-muted)]"
            >
              <Settings className="h-4 w-4 text-[var(--cs-muted-text)]" /> Settings
            </button>
            <div className="my-1 border-t border-[var(--cs-border)]" />
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[var(--cs-danger)] hover:bg-[color-mix(in_srgb,var(--cs-danger)_10%,transparent)]"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </DropdownPopover>
      </div>
    </header>
  );
}
