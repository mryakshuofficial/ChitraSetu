"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PasswordSecurityCard } from "@/components/auth/password-security-card";

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Platform Settings
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Global security defaults and Super Admin account password management.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="cs-tint-success flex h-9 w-9 items-center justify-center rounded-[10px]">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>Bootstrapped Super Admin Identity</CardTitle>
              <CardDescription>
                Provisioned idempotently via{" "}
                <code className="rounded bg-[var(--cs-surface-muted)] px-1 py-0.5 text-[11.5px]">
                  scripts/bootstrap-super-admin.mjs
                </code>
              </CardDescription>
            </div>
          </div>
          <Badge variant="danger">SUPER_ADMIN</Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-[13px]">
          <div className="flex flex-wrap justify-between gap-2 border-b border-[var(--cs-border)] pb-2">
            <span className="text-[var(--cs-muted-text)]">Email</span>
            <span className="font-mono font-medium text-[var(--cs-text)]">mr.yakshu.official@gmail.com</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-b border-[var(--cs-border)] pb-2">
            <span className="text-[var(--cs-muted-text)]">Default guest selfie retention</span>
            <span className="tabular-nums font-medium text-[var(--cs-text)]">24 hours (configurable in DB)</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[var(--cs-muted-text)]">Default studio quota</span>
            <span className="tabular-nums font-medium text-[var(--cs-text)]">500 GB</span>
          </div>
        </CardContent>
      </Card>

      <PasswordSecurityCard
        title="Super Admin Password Setup & Change"
        description="Update your privileged account password securely via Supabase Auth."
      />
    </div>
  );
}
