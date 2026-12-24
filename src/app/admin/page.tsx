"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  HardDrive,
  Images,
  Mail,
  Server,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/storage/storage-adapters";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LOCAL_SEED_ADMIN_SNAPSHOT } from "@/lib/local-db";
import { staggerContainer, staggerItem } from "@/lib/motion";

interface SeriesPoint {
  label: string;
  count: number;
}

interface AdminOverviewData {
  metrics: {
    studiosCount: number;
    newStudios30d: number;
    usersCount: number;
    eventsCount: number;
    photosCount: number;
    totalStorageBytes: number;
  };
  charts: {
    studioGrowth: SeriesPoint[];
    userGrowth: SeriesPoint[];
    eventGrowth: SeriesPoint[];
    storageSeries: Array<{ label: string; gb: number }>;
    eventCategories: Array<{ name: string; count: number }>;
    storageProviders: Array<{ provider: string; count: number }>;
  };
  studios: Array<{ id: string; name: string; status: string; plan_tier: string; created_at: string }>;
  logs: Array<{ id: string; action: string; target_type: string; actor_role: string | null; created_at: string }>;
  integrations: {
    supabasePublic: boolean;
    supabaseServiceRole: boolean;
    encryptionKey: boolean;
    googleOAuth: boolean;
    faceMatchService: boolean;
    smtpEnabled: boolean;
    smtpStatus: string;
  };
}

const CHART_COLORS = [
  "var(--cs-chart-1)",
  "var(--cs-chart-2)",
  "var(--cs-chart-3)",
  "var(--cs-chart-4)",
  "var(--cs-chart-5)",
];

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-[210px] flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-4 text-center">
      <BarChart3 className="mb-2 h-6 w-6 text-[var(--cs-muted-text)]" strokeWidth={1.6} />
      <p className="text-[12.5px] font-medium text-[var(--cs-muted-text)]">{message}</p>
    </div>
  );
}

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [healthFlags, setHealthFlags] = useState<AdminOverviewData["integrations"] | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) =>
        setHealthFlags({
          ...d.integrations,
          smtpEnabled: false,
          smtpStatus: "untested",
        })
      )
      .catch(() => {});

    if (!isSupabaseConfigured()) {
      setOverview({
        ...LOCAL_SEED_ADMIN_SNAPSHOT,
        integrations: {
          supabasePublic: false,
          supabaseServiceRole: false,
          encryptionKey: false,
          googleOAuth: false,
          faceMatchService: false,
          smtpEnabled: false,
          smtpStatus: "untested",
        },
      });
      setStatusMessage("Local seed database active — connect Supabase in .env.local for live platform metrics.");
      return;
    }

    fetch("/api/admin/overview")
      .then(async (r) => {
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          setStatusMessage(j.error ?? "Connect Supabase and sign in as SUPER_ADMIN to view platform analytics.");
          return;
        }
        const d = (await r.json()) as AdminOverviewData;
        setOverview(d);
        setHealthFlags(d.integrations);
      })
      .catch(() => setStatusMessage("Unable to reach platform overview API."));
  }, []);

  const m = overview?.metrics;
  const flags = overview?.integrations ?? healthFlags;

  const kpis = [
    { label: "Registered Studios", value: m ? String(m.studiosCount) : "0", icon: Building2, tint: "cs-tint-primary" },
    { label: "New Studios (30d)", value: m ? String(m.newStudios30d) : "0", icon: UserPlus, tint: "cs-tint-success" },
    { label: "Platform Users", value: m ? String(m.usersCount) : "0", icon: Users, tint: "cs-tint-primary" },
    { label: "Total Events", value: m ? String(m.eventsCount) : "0", icon: CalendarDays, tint: "cs-tint-warning" },
    { label: "Total Photos", value: m ? String(m.photosCount) : "0", icon: Images, tint: "cs-tint-success" },
    { label: "Storage Used", value: m ? formatBytes(m.totalStorageBytes) : "0 B", icon: HardDrive, tint: "cs-tint-warning" },
  ];

  const integrationRows = [
    { label: "Supabase Auth & PostgreSQL", ok: Boolean(flags?.supabasePublic && flags?.supabaseServiceRole) },
    { label: "AES-256-GCM Secret Encryption", ok: Boolean(flags?.encryptionKey) },
    { label: "Google OAuth & Drive API", ok: Boolean(flags?.googleOAuth) },
    { label: "Global SMTP Delivery", ok: Boolean(flags?.smtpEnabled && flags?.smtpStatus === "ok") },
    { label: "Face Matching Worker", ok: Boolean(flags?.faceMatchService) },
  ];

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--cs-primary)]">
            <ShieldCheck className="h-3.5 w-3.5" /> Isolated Platform Administration
          </p>
          <h2 className="text-[26px] font-semibold tracking-[-0.025em] text-[var(--cs-text)]">
            Platform Overview
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Real-time studio growth, platform usage, system health, and global integrations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/studios">
            <Button variant="secondary" size="sm">
              <Building2 className="h-4 w-4" /> Manage Studios
            </Button>
          </Link>
          <Link href="/admin/smtp">
            <Button size="sm">
              <Mail className="h-4 w-4" /> Global SMTP
            </Button>
          </Link>
        </div>
      </div>

      {statusMessage ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-[color-mix(in_srgb,var(--cs-warning)_32%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_8%,var(--cs-surface))] px-4 py-3 text-[13px]">
          <span className="text-[var(--cs-text)]">{statusMessage}</span>
          <Badge variant="warning" dot>Awaiting Connection</Badge>
        </Card>
      ) : null}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <motion.div key={item.label} variants={staggerItem}>
              <Card className="p-4 transition-shadow hover:shadow-[var(--cs-shadow-card-hover)]">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] font-medium text-[var(--cs-muted-text)]">{item.label}</p>
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ${item.tint}`}>
                    <Icon className="h-4 w-4" strokeWidth={1.9} />
                  </div>
                </div>
                <p className="tabular-nums mt-3 text-[24px] font-semibold tracking-[-0.025em] text-[var(--cs-text)]">
                  {item.value}
                </p>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Growth Analytics Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Studio Registration Growth</CardTitle>
                <CardDescription>New studios created per month</CardDescription>
              </div>
              <TrendingUp className="h-4 w-4 text-[var(--cs-primary)]" />
            </CardHeader>
            <CardContent>
              {overview && overview.charts.studioGrowth.length > 0 ? (
                <div className="h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview.charts.studioGrowth}>
                      <CartesianGrid stroke="var(--cs-border)" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="count" stroke="var(--cs-chart-1)" fill="color-mix(in srgb, var(--cs-chart-1) 18%, transparent)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChart message="No studio registrations recorded yet." />
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>User Growth Analytics</CardTitle>
                <CardDescription>Verified accounts registered per month</CardDescription>
              </div>
              <Users className="h-4 w-4 text-[var(--cs-chart-2)]" />
            </CardHeader>
            <CardContent>
              {overview && overview.charts.userGrowth.length > 0 ? (
                <div className="h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview.charts.userGrowth}>
                      <CartesianGrid stroke="var(--cs-border)" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="count" stroke="var(--cs-chart-2)" fill="color-mix(in srgb, var(--cs-chart-2) 18%, transparent)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChart message="No user growth records available yet." />
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Event Growth Analytics</CardTitle>
                <CardDescription>Events created across all studios</CardDescription>
              </div>
              <CalendarDays className="h-4 w-4 text-[var(--cs-chart-3)]" />
            </CardHeader>
            <CardContent>
              {overview && overview.charts.eventGrowth.length > 0 ? (
                <div className="h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.charts.eventGrowth}>
                      <CartesianGrid stroke="var(--cs-border)" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="var(--cs-chart-3)" radius={[6, 6, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChart message="No events created yet." />
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Storage Consumption Trends</CardTitle>
                <CardDescription>Actual recorded storage (GB) by month</CardDescription>
              </div>
              <HardDrive className="h-4 w-4 text-[var(--cs-chart-4)]" />
            </CardHeader>
            <CardContent>
              {overview && overview.charts.storageSeries.length > 0 ? (
                <div className="h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview.charts.storageSeries}>
                      <CartesianGrid stroke="var(--cs-border)" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="gb" stroke="var(--cs-chart-4)" fill="color-mix(in srgb, var(--cs-chart-4) 18%, transparent)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChart message="No storage usage recorded yet." />
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Event Category Distribution</CardTitle>
              <CardDescription>Share of event types stored in PostgreSQL</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {overview && overview.charts.eventCategories.length > 0 ? (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={overview.charts.eventCategories} dataKey="count" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={2}>
                      {overview.charts.eventCategories.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart message="No event categories available yet." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Storage Provider Distribution</CardTitle>
              <CardDescription>Per-event storage assignments across providers</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {overview && overview.charts.storageProviders.length > 0 ? (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.charts.storageProviders}>
                    <CartesianGrid stroke="var(--cs-border)" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="provider" tick={{ fill: "var(--cs-muted-text)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="var(--cs-chart-1)" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart message="No storage assignments recorded yet." />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Studio Activity, Recent Platform Activity & System Health */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-4">
          <CardHeader>
            <CardTitle>Studio Activity</CardTitle>
            <CardDescription>Latest registered workspaces</CardDescription>
          </CardHeader>
          <CardContent>
            {overview && overview.studios.length > 0 ? (
              <ul className="divide-y divide-[var(--cs-border)]">
                {overview.studios.slice(0, 5).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 py-2.5 text-[13px]">
                    <span className="truncate font-medium text-[var(--cs-text)]">{s.name}</span>
                    <Badge variant={s.status === "active" ? "success" : "danger"}>{s.status}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-[13px] text-[var(--cs-muted-text)]">No studios registered yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--cs-primary)]" />
              <CardTitle>Recent Platform Activity</CardTitle>
            </div>
            <CardDescription>Append-only audit trail</CardDescription>
          </CardHeader>
          <CardContent>
            {overview && overview.logs.length > 0 ? (
              <ul className="divide-y divide-[var(--cs-border)]">
                {overview.logs.slice(0, 5).map((log) => (
                  <li key={log.id} className="py-2.5 text-[12.5px]">
                    <p className="font-medium text-[var(--cs-text)]">{log.action}</p>
                    <p className="text-[11.5px] text-[var(--cs-muted-text)]">
                      {log.target_type} · {new Date(log.created_at).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-[13px] text-[var(--cs-muted-text)]">No audit events recorded yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-[var(--cs-primary)]" />
              <CardTitle>System Health &amp; Integrations</CardTitle>
            </div>
            <CardDescription>Verified server configuration flags</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-[var(--cs-border)] pt-0">
            {integrationRows.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2 py-2.5 text-[12.5px]">
                <span className="text-[var(--cs-text)]">{row.label}</span>
                {row.ok ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" /> Active
                  </Badge>
                ) : (
                  <Badge variant="warning">
                    <XCircle className="h-3 w-3" /> Not Configured
                  </Badge>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
