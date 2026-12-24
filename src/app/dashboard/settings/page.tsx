"use client";

import React from "react";
import { motion } from "framer-motion";
import { Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PasswordSecurityCard } from "@/components/auth/password-security-card";
import { useTheme } from "@/components/providers/theme-provider";
import { useSidebar } from "@/components/providers/sidebar-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { BRAND } from "@/lib/design-tokens";
import { staggerContainer, staggerItem } from "@/lib/motion";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { collapsed, setCollapsed } = useSidebar();
  const { user } = useAuth();

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Settings
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Manage your studio profile, appearance preferences, and account security.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Account &amp; Studio</CardTitle>
                <CardDescription>Verified workspace identity</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <div className="flex justify-between gap-2 border-b border-[var(--cs-border)] pb-2.5">
                <span className="text-[var(--cs-muted-text)]">Brand</span>
                <span className="font-medium text-[var(--cs-text)]">{BRAND.name}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--cs-border)] pb-2.5">
                <span className="text-[var(--cs-muted-text)]">Full name</span>
                <span className="font-medium text-[var(--cs-text)]">{user?.fullName ?? "Not signed in"}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--cs-border)] pb-2.5">
                <span className="text-[var(--cs-muted-text)]">Studio name</span>
                <span className="font-medium text-[var(--cs-text)]">{user?.studioName ?? "Not assigned"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cs-muted-text)]">Identifier</span>
                <span className="tabular-nums font-medium text-[var(--cs-text)]">
                  {user?.email ?? user?.phone ?? "—"}
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Appearance &amp; Navigation</CardTitle>
                <CardDescription>UI preferences saved locally in your browser</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[13px] font-medium text-[var(--cs-text)]">Color Theme</span>
                <div className="flex gap-2">
                  <Button size="sm" variant={theme === "light" ? "primary" : "secondary"} onClick={() => setTheme("light")}>
                    <Sun className="h-4 w-4" /> Light
                  </Button>
                  <Button size="sm" variant={theme === "dark" ? "primary" : "secondary"} onClick={() => setTheme("dark")}>
                    <Moon className="h-4 w-4" /> Dark
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cs-border)] pt-4">
                <span className="text-[13px] font-medium text-[var(--cs-text)]">Desktop Sidebar</span>
                <div className="flex gap-2">
                  <Button size="sm" variant={!collapsed ? "primary" : "secondary"} onClick={() => setCollapsed(false)}>
                    <PanelLeftOpen className="h-4 w-4" /> Expanded
                  </Button>
                  <Button size="sm" variant={collapsed ? "primary" : "secondary"} onClick={() => setCollapsed(true)}>
                    <PanelLeftClose className="h-4 w-4" /> Collapsed
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerItem} className="lg:col-span-2">
          <PasswordSecurityCard passwordAlreadySet={user?.passwordSet} />
        </motion.div>
      </div>
    </motion.div>
  );
}
