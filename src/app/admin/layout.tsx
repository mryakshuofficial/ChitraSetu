import type { Metadata } from "next";
import React from "react";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: "ChitraSetu — Platform Super Admin",
  description: "Isolated platform administration, studios, security logs, and global SMTP settings.",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
