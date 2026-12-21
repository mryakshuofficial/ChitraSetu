"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  HardDrive,
  Info,
  Mail,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/storage/storage-adapters";

interface HealthResponse {
  integrations: {
    supabasePublic: boolean;
    supabaseServiceRole: boolean;
    encryptionKey: boolean;
    googleOAuth: boolean;
    faceMatchService: boolean;
  };
}

interface AdminOverviewData {
  metrics: {
    studiosCount: number;
    usersCount: number;
    eventsCount: number;
    totalStorageBytes: number;
  };
  integrations: HealthResponse["integrations"] & {
    smtpEnabled: boolean;
    smtpStatus: string;
  };
}

export default function AdminOverviewPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [errorNote, setErrorNote] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: HealthResponse) => setHealth(d))
      .catch(() => {});

    fetch("/api/admin/overview")
      .then(async (r) => {
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          setErrorNote(j.error ?? "Connect Supabase & sign in as SUPER_ADMIN to view live metrics.");
          return;
        }
        const d = (await r.json()) as AdminOverviewData;
        setOverview(d);
      })
      .catch(() => setErrorNote("Unable to reach admin API."));
  }, []);

  const checks = [
    { label: "Supabase Public Auth & DB", ok: Boolean(health?.integrations.supabasePublic) },
    { label: "Supabase Service Role (Server)", ok: Boolean(health?.integrations.supabaseServiceRole) },
    { label: "AES-256-GCM Secret Encryption Key", ok: Boolean(health?.integrations.encryptionKey) },
    { label: "Google OAuth Client ID", ok: Boolean(health?.integrations.googleOAuth) },
    { label: "Global SMTP Enabled", ok: Boolean(overview?.integrations.smtpEnabled) },
    { label: "Licensed Face-Match Worker", ok: Boolean(health?.integrations.faceMatchService) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--cs-text)]">
            Platform Overview
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Isolated administration for all registered studios, accounts, storage, and global SMTP.
          </p>
        </div>
        <Link href="/admin/smtp">
          <Button>
            <Mail className="h-4 w-4" /> Configure Global SMTP
          </Button>
        </Link>
      </div>

      {errorNote ? (
        <Card className="flex items-start gap-3 border-[color-mix(in_srgb,var(--cs-warning)_35%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_9%,var(--cs-surface))] p-4 text-[13px]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-warning)]" />
          <div>
            <p className="font-semibold text-[var(--cs-text)]">Live Platform Data Awaiting Setup</p>
            <p className="mt-0.5 text-[var(--cs-muted-text)]">
              {errorNote} No fake studio or revenue numbers are fabricated here.
            </p>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Registered Studios", value: overview ? String(overview.metrics.studiosCount) : "—", icon: Building2 },
          { label: "Platform Users", value: overview ? String(overview.metrics.usersCount) : "—", icon: Users },
          { label: "Platform Events", value: overview ? String(overview.metrics.eventsCount) : "—", icon: CalendarDays },
          { label: "Storage Used", value: overview ? formatBytes(overview.metrics.totalStorageBytes) : "—", icon: HardDrive },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-medium text-[var(--cs-muted-text)]">{card.label}</p>
                  <p className="tabular-nums mt-2 text-[26px] font-semibold text-[var(--cs-text)]">
                    {card.value}
                  </p>
                </div>
                <div className="cs-tint-primary flex h-9 w-9 items-center justify-center rounded-[10px]">
                  <Icon className="h-4.5 w-4.5" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Integration Readiness Status</CardTitle>
              <CardDescription>Live server environment checks (no secret values exposed)</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-[var(--cs-border)] pt-0">
            {checks.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                <span className="font-medium text-[var(--cs-text)]">{item.label}</span>
                {item.ok ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                  </Badge>
                ) : (
                  <Badge variant="warning">
                    <XCircle className="h-3.5 w-3.5" /> Not Configured
                  </Badge>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4.5 w-4.5 text-[var(--cs-primary)]" />
              <CardTitle>Initial Super Admin Bootstrap</CardTitle>
            </div>
            <CardDescription>Target account provisioned via protected server script</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-[12.5px]">
            <div className="rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3">
              <p className="text-[var(--cs-muted-text)]">Bootstrap Email</p>
              <p className="mt-0.5 font-mono font-semibold text-[var(--cs-text)]">
                mr.yakshu.official@gmail.com
              </p>
              <p className="mt-2 text-[var(--cs-muted-text)]">Platform Role</p>
              <Badge variant="danger" className="mt-1">SUPER_ADMIN</Badge>
            </div>
            <p className="leading-5 text-[var(--cs-muted-text)]">
              Run <code className="rounded bg-[var(--cs-surface-muted)] px-1.5 py-0.5">npm run bootstrap:super-admin</code>{" "}
              with server env vars set. No password is ever hardcoded in source control or SQL seeds.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
