"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Moon, PanelLeftClose, PanelLeftOpen, RotateCcw, Sun } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PasswordSecurityCard } from "@/components/auth/password-security-card";
import { useTheme } from "@/components/providers/theme-provider";
import { useSidebar } from "@/components/providers/sidebar-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { IMAGE_MANIFEST_NOTICE } from "@/lib/image-manifest";
import { BRAND } from "@/lib/design-tokens";
import { staggerContainer, staggerItem } from "@/lib/motion";

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { collapsed, setCollapsed } = useSidebar();
  const { user, resetDemo } = useAuth();
  const { toast } = useToast();

  const handleReset = () => {
    resetDemo();
    toast({
      variant: "info",
      title: "Demo state cleared",
      description: "Redirected to the authentication entry screen.",
    });
    router.push("/login");
  };

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Settings
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Workspace preferences persisted locally in your browser.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Studio Profile</CardTitle>
                <CardDescription>Current local DEMO MODE session details</CardDescription>
              </div>
              <Badge variant="warning" dot>
                Demo Mode
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <div className="flex justify-between gap-2 border-b border-[var(--cs-border)] pb-2.5">
                <span className="text-[var(--cs-muted-text)]">Brand</span>
                <span className="font-medium text-[var(--cs-text)]">{BRAND.name}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--cs-border)] pb-2.5">
                <span className="text-[var(--cs-muted-text)]">Full name</span>
                <span className="font-medium text-[var(--cs-text)]">{user?.fullName ?? "Yash Mehta"}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--cs-border)] pb-2.5">
                <span className="text-[var(--cs-muted-text)]">Studio name</span>
                <span className="font-medium text-[var(--cs-text)]">
                  {user?.studioName ?? "LensCraft Studio"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--cs-muted-text)]">Login identifier</span>
                <span className="tabular-nums font-medium text-[var(--cs-text)]">
                  {user?.identifier ?? "+91 98250 12345"}
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Appearance & Navigation</CardTitle>
                <CardDescription>Identical layout geometry is preserved in both themes</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[13px] font-medium text-[var(--cs-text)]">Color Theme</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={theme === "light" ? "primary" : "secondary"}
                    onClick={() => setTheme("light")}
                  >
                    <Sun className="h-4 w-4" />
                    Light
                  </Button>
                  <Button
                    size="sm"
                    variant={theme === "dark" ? "primary" : "secondary"}
                    onClick={() => setTheme("dark")}
                  >
                    <Moon className="h-4 w-4" />
                    Dark
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cs-border)] pt-4">
                <span className="text-[13px] font-medium text-[var(--cs-text)]">Desktop Sidebar</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={!collapsed ? "primary" : "secondary"}
                    onClick={() => setCollapsed(false)}
                  >
                    <PanelLeftOpen className="h-4 w-4" />
                    Expanded (252px)
                  </Button>
                  <Button
                    size="sm"
                    variant={collapsed ? "primary" : "secondary"}
                    onClick={() => setCollapsed(true)}
                  >
                    <PanelLeftClose className="h-4 w-4" />
                    Collapsed (76px)
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerItem} className="lg:col-span-2">
          <PasswordSecurityCard />
        </motion.div>

        <motion.div variants={staggerItem} className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Demo Data & Attribution Notice</CardTitle>
                <CardDescription>Important limitations for this frontend foundation</CardDescription>
              </div>
              <Button variant="secondary" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
                Reset Demo Session
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 text-[12.5px] leading-5 text-[var(--cs-muted-text)]">
              <p>{IMAGE_MANIFEST_NOTICE}</p>
              <p>
                Authentication uses a client-only DEMO MODE flow. Real SMS OTP requires Supabase
                Auth plus a configured SMS provider and credentials.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
