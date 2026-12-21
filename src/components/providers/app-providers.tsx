"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "./theme-provider";
import { SidebarProvider } from "./sidebar-provider";
import { ToastProvider } from "./toast-provider";
import { AuthProvider } from "./auth-provider";
import { WorkspaceProvider } from "./workspace-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <WorkspaceProvider>
              <SidebarProvider>{children}</SidebarProvider>
            </WorkspaceProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
