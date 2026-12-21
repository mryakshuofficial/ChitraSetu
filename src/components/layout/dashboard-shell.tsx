"use client";

import React, { createContext, useContext, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { UploadDemoDialog } from "@/components/dashboard/upload-demo-dialog";
import { UploadQueueDrawer } from "@/components/storage/upload-queue-drawer";
import { MOTION_EASE } from "@/lib/motion";

interface DashboardShellContextValue {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  openUploadDialog: () => void;
}

const DashboardShellContext = createContext<DashboardShellContextValue | null>(null);

export function useDashboardShell() {
  const ctx = useContext(DashboardShellContext);
  if (!ctx) throw new Error("useDashboardShell must be used inside DashboardShell");
  return ctx;
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);

  return (
    <DashboardShellContext.Provider
      value={{
        searchQuery,
        setSearchQuery,
        openUploadDialog: () => setUploadOpen(true),
      }}
    >
      <div className="flex min-h-screen w-full bg-[var(--cs-bg)] text-[var(--cs-text)]">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenUpload={() => setUploadOpen(true)}
          />
          <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
            {/* Non-blocking entrance transition: avoids waiting for exit animation before mounting next route */}
            <motion.div
              key={pathname}
              initial={{ opacity: 0.92, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: MOTION_EASE }}
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>

      <UploadDemoDialog open={uploadOpen} onOpenChange={setUploadOpen} />
      <UploadQueueDrawer />
    </DashboardShellContext.Provider>
  );
}
