"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookImage,
  CalendarDays,
  HardDrive,
  Images,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  ScanFace,
  Settings,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { ChitraSetuLogo } from "@/components/brand/chitrasetu-logo";
import { Tooltip } from "@/components/ui/tooltip";
import { Drawer } from "@/components/ui/drawer";
import { useSidebar } from "@/components/providers/sidebar-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { LAYOUT_TOKENS, NAVIGATION_ITEMS, type NavIconName } from "@/lib/design-tokens";
import { MOTION_EASE, SIDEBAR_TRANSITION } from "@/lib/motion";
import { cn, getInitials } from "@/lib/utils";

const ICON_MAP: Record<NavIconName, React.ElementType> = {
  LayoutDashboard,
  CalendarDays,
  Images,
  ScanFace,
  BookImage,
  Users,
  HardDrive,
  UserCog,
  Settings,
};

function SidebarNavContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const studioName = user?.studioName ?? "Workspace";
  const fullName = user?.fullName ?? "Account";

  return (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div
        className={cn(
          "flex h-[68px] shrink-0 items-center border-b border-[var(--cs-border)]",
          collapsed ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <Link href="/dashboard" onClick={onNavigate} className="focus-visible:outline-offset-4">
          <ChitraSetuLogo collapsed={collapsed} showTagline={!collapsed} size="md" />
        </Link>
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        ) : null}
      </div>

      {/* Navigation items */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
        <ul className="space-y-1">
          {NAVIGATION_ITEMS.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            const linkEl = (
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group relative flex h-10 w-full items-center rounded-[10px] text-[13.5px] font-medium transition-colors",
                  collapsed ? "justify-center px-0" : "gap-3 px-3",
                  isActive
                    ? "text-[var(--cs-primary)]"
                    : "text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId={onNavigate ? "mobile-nav-active" : "desktop-nav-active"}
                    transition={{ duration: 0.24, ease: MOTION_EASE }}
                    className="cs-tint-primary absolute inset-0 rounded-[10px]"
                    aria-hidden="true"
                  />
                ) : null}
                <Icon
                  className="relative z-10 h-[18px] w-[18px] shrink-0"
                  strokeWidth={isActive ? 2.1 : 1.75}
                  aria-hidden="true"
                />
                {!collapsed ? (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.18, ease: MOTION_EASE }}
                    className="relative z-10 truncate whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                ) : (
                  <span className="sr-only">{item.label}</span>
                )}
              </Link>
            );

            return (
              <li key={item.href}>
                {collapsed ? (
                  <Tooltip label={item.label} side="right" className="w-full justify-center">
                    {linkEl}
                  </Tooltip>
                ) : (
                  linkEl
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Workspace footer */}
      <div className="shrink-0 border-t border-[var(--cs-border)] p-3">
        <div
          className={cn(
            "flex items-center rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-2",
            collapsed ? "justify-center" : "gap-2.5"
          )}
        >
          <div className="cs-tint-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-[12px] font-semibold">
            {getInitials(fullName)}
          </div>
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-[var(--cs-text)]">{studioName}</p>
              <p className="truncate text-[11px] text-[var(--cs-muted-text)]">
                {user?.studioRole ?? "Studio"}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  const targetWidth = collapsed
    ? LAYOUT_TOKENS.sidebarCollapsedWidth
    : LAYOUT_TOKENS.sidebarExpandedWidth;

  return (
    <>
      {/* Desktop persistent collapsible sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: targetWidth }}
        transition={SIDEBAR_TRANSITION}
        className="sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-[var(--cs-border)] bg-[var(--cs-surface)] lg:flex"
      >
        <SidebarNavContent collapsed={collapsed} />

        {/* Subtle floating collapse/expand handle positioned cleanly below the header border */}
        <Tooltip
          label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          side="right"
          className="absolute top-[78px] -right-3 z-40"
        >
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)] transition-colors hover:border-[var(--cs-primary)] hover:text-[var(--cs-primary)]"
            style={{ boxShadow: "var(--cs-shadow-card)" }}
          >
            <AnimatePresence mode="wait" initial={false}>
              {collapsed ? (
                <motion.span
                  key="open"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.14 }}
                >
                  <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={2} />
                </motion.span>
              ) : (
                <motion.span
                  key="close"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.14 }}
                >
                  <PanelLeftClose className="h-3.5 w-3.5" strokeWidth={2} />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </Tooltip>
      </motion.aside>

      {/* Mobile slide-over drawer */}
      <Drawer
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="left"
        widthClass="w-[272px] max-w-[82vw]"
        hideHeader
        title="Navigation menu"
      >
        <SidebarNavContent collapsed={false} onNavigate={() => setMobileOpen(false)} />
      </Drawer>
    </>
  );
}
