"use client";

import React, { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Check,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  Upload,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownPopover } from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/providers/theme-provider";
import { useSidebar } from "@/components/providers/sidebar-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { NAVIGATION_ITEMS } from "@/lib/design-tokens";
import { DEMO_NOTIFICATIONS } from "@/lib/demo-data";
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
  const { toast } = useToast();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState(DEMO_NOTIFICATIONS);

  const pageTitle = useMemo(() => {
    const match = NAVIGATION_ITEMS.find((item) =>
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    );
    return match?.label ?? "Overview";
  }, [pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const fullName = user?.fullName ?? "Yash Mehta";
  const studioName = user?.studioName ?? "LensCraft Studio";
  const userIdentifier = user?.identifier ?? "+91 98250 12345";

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast({ variant: "success", title: "All caught up", description: "Marked notifications as read." });
  };

  const handleSignOut = () => {
    setProfileOpen(false);
    signOut();
    toast({ variant: "info", title: "Signed out of DEMO MODE" });
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-20 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_92%,transparent)] px-4 backdrop-blur-md sm:px-6">
      {/* Left: Mobile trigger + Page title */}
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
        <div className="flex min-w-0 items-center gap-2.5">
          <h1 className="truncate text-[18px] font-semibold tracking-[-0.02em] text-[var(--cs-text)] sm:text-[19px]">
            {pageTitle}
          </h1>
          <Badge variant="warning" className="hidden sm:inline-flex">
            Demo Mode
          </Badge>
        </div>
      </div>

      {/* Right: Search, Upload, Notifications, Theme, Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Global search input */}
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

        {/* Upload demo trigger */}
        <Button size="sm" onClick={onOpenUpload} aria-label="Upload Photos" className="h-9 px-3 sm:px-3.5">
          <Upload className="h-4 w-4" strokeWidth={1.9} />
          <span className="hidden sm:inline">Upload Photos</span>
        </Button>

        {/* Notifications popover */}
        <DropdownPopover
          open={notifOpen}
          onOpenChange={(open) => {
            setNotifOpen(open);
            if (open) setProfileOpen(false);
          }}
          className="w-[320px] max-w-[calc(100vw-2rem)]"
          trigger={
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              aria-expanded={notifOpen}
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)] transition-colors hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
            >
              <Bell className="h-[17px] w-[17px]" strokeWidth={1.85} />
              {unreadCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--cs-primary)] ring-2 ring-[var(--cs-surface)]"
                />
              ) : null}
            </button>
          }
        >
          <div className="flex items-center justify-between border-b border-[var(--cs-border)] px-4 py-3">
            <span className="text-[13.5px] font-semibold text-[var(--cs-text)]">Notifications</span>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[var(--cs-primary)] hover:underline"
              >
                <Check className="h-3.5 w-3.5" />
                Mark all read
              </button>
            ) : null}
          </div>
          <ul className="divide-y divide-[var(--cs-border)]">
            {notifications.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-[var(--cs-surface-muted)]"
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    item.read ? "bg-[var(--cs-border)]" : "bg-[var(--cs-primary)]"
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium text-[var(--cs-text)]">{item.title}</p>
                  <p className="mt-0.5 text-[12px] leading-4 text-[var(--cs-muted-text)]">{item.detail}</p>
                  <p className="mt-1 text-[11px] text-[var(--cs-muted-text)]">{item.time}</p>
                </div>
              </li>
            ))}
          </ul>
        </DropdownPopover>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)] transition-colors hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
        >
          <AnimatePresence mode="wait" initial={false}>
            {theme === "light" ? (
              <motion.span
                key="hdr-moon"
                initial={{ rotate: -60, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 60, opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <Moon className="h-[17px] w-[17px]" strokeWidth={1.85} />
              </motion.span>
            ) : (
              <motion.span
                key="hdr-sun"
                initial={{ rotate: -60, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 60, opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <Sun className="h-[17px] w-[17px]" strokeWidth={1.85} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Profile menu */}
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
            <p className="tabular-nums mt-0.5 truncate text-[11px] text-[var(--cs-muted-text)]">
              {userIdentifier}
            </p>
          </div>
          <div className="p-1.5">
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                router.push("/dashboard/settings");
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[var(--cs-text)] transition-colors hover:bg-[var(--cs-surface-muted)]"
            >
              <User className="h-4 w-4 text-[var(--cs-muted-text)]" strokeWidth={1.8} />
              Studio profile
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                router.push("/dashboard/settings");
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[var(--cs-text)] transition-colors hover:bg-[var(--cs-surface-muted)]"
            >
              <Settings className="h-4 w-4 text-[var(--cs-muted-text)]" strokeWidth={1.8} />
              Settings
            </button>
            <div className="my-1 border-t border-[var(--cs-border)]" />
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[var(--cs-danger)] transition-colors hover:bg-[color-mix(in_srgb,var(--cs-danger)_10%,transparent)]"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.8} />
              Sign out / Auth flow
            </button>
          </div>
        </DropdownPopover>
      </div>
    </header>
  );
}
