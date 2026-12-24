"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Building2,
  CalendarDays,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X,
} from "lucide-react";
import { ChitraSetuLogo } from "@/components/brand/chitrasetu-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { useTheme } from "@/components/providers/theme-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { label: "Platform Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Studios", href: "/admin/studios", icon: Building2 },
  { label: "Users & Roles", href: "/admin/users", icon: Users },
  { label: "Platform Events", href: "/admin/events", icon: CalendarDays },
  { label: "Storage Analytics", href: "/admin/storage", icon: HardDrive },
  { label: "Global SMTP", href: "/admin/smtp", icon: Mail },
  { label: "System & Audit Logs", href: "/admin/logs", icon: Activity },
  { label: "Platform Settings", href: "/admin/settings", icon: Settings },
];

function AdminNavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    onNavigate?.();
    router.replace("/login");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-[var(--cs-border)] px-4">
        <Link href="/admin" onClick={onNavigate} className="flex items-center gap-2.5">
          <ChitraSetuLogo size="sm" />
        </Link>
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close admin menu"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="px-4 pt-3 pb-1">
        <Badge variant="danger" dot className="w-full justify-center py-1">
          Super Admin Console
        </Badge>
      </div>

      <nav aria-label="Super Admin navigation" className="flex-1 overflow-y-auto px-3 py-3">
        <ul className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-10 items-center gap-3 rounded-[10px] px-3 text-[13.5px] font-medium transition-colors",
                    active
                      ? "cs-tint-primary"
                      : "text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
                  )}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.1 : 1.8} />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="shrink-0 space-y-2 border-t border-[var(--cs-border)] p-3">
        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-start"
          loading={signingOut}
          onClick={() => void handleSignOut()}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const supabaseReady = isSupabaseConfigured();

  return (
    <div className="flex min-h-screen w-full bg-[var(--cs-bg)] text-[var(--cs-text)]">
      {/* Completely isolated Platform Super Admin sidebar */}
      <aside className="sticky top-0 z-30 hidden h-screen w-[256px] shrink-0 flex-col border-r border-[var(--cs-border)] bg-[var(--cs-surface)] lg:flex">
        <AdminNavContent />
      </aside>

      <Drawer
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="left"
        widthClass="w-[272px] max-w-[82vw]"
        hideHeader
        title="Super Admin navigation"
      >
        <AdminNavContent onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_92%,transparent)] px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--cs-primary)]" />
              <h1 className="text-[17px] font-semibold tracking-[-0.02em]">
                Platform Super Admin
              </h1>
              <Badge variant={supabaseReady ? "success" : "warning"} dot className="hidden sm:inline-flex">
                {supabaseReady ? "Supabase Connected" : "Setup Required"}
              </Badge>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
