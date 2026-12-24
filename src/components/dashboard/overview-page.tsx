"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  CalendarDays,
  HardDrive,
  Images,
  Plus,
  ScanFace,
  Upload,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/components/providers/auth-provider";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useDashboardShell } from "@/components/layout/dashboard-shell";
import {
  LOCAL_SEED_ACTIVITY,
  LOCAL_SEED_CLIENTS,
  LOCAL_SEED_UPLOAD_SERIES,
} from "@/lib/local-db";
import { formatBytes } from "@/lib/storage/storage-adapters";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { getGreeting } from "@/lib/utils";

interface StudioOverviewPayload {
  metrics: {
    eventsCount: number;
    clientsCount: number;
    photosCount: number;
    facesIndexed: number | null;
    storageUsedBytes: number;
    storageQuotaBytes: number;
  };
  faceRecognitionConfigured: boolean;
  uploadSeries: Array<{ label: string; uploads: number }>;
  categorySeries: Array<{ name: string; count: number }>;
  recentEvents: Array<{
    id: string;
    title: string;
    event_type: string;
    venue_city: string;
    status: string;
    photo_count: number;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    target_type: string;
    created_at: string;
  }>;
}

const CHART_COLORS = [
  "var(--cs-chart-1)",
  "var(--cs-chart-2)",
  "var(--cs-chart-3)",
  "var(--cs-chart-4)",
  "var(--cs-chart-5)",
];

function EmptyChart({ text }: { text: string }) {
  return (
    <div className="flex h-[240px] flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-4 text-center">
      <BarChart3 className="mb-2 h-6 w-6 text-[var(--cs-muted-text)]" strokeWidth={1.6} />
      <p className="text-[12.5px] font-medium text-[var(--cs-muted-text)]">{text}</p>
    </div>
  );
}

export function OverviewPage() {
  const { user, configured } = useAuth();
  const { events } = useWorkspace();
  const { openUploadDialog } = useDashboardShell();
  const [data, setData] = useState<StudioOverviewPayload | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) {
      const catMap = new Map<string, number>();
      events.forEach((ev) => catMap.set(ev.eventType, (catMap.get(ev.eventType) ?? 0) + 1));
      const totalPhotos = events.reduce((s, e) => s + e.photoCount, 0);
      const totalFaces = events.reduce((s, e) => s + e.facesIndexed, 0);
      const totalBytes = events.reduce((s, e) => s + e.storageGb * 1024 * 1024 * 1024, 0);

      setData({
        metrics: {
          eventsCount: events.length,
          clientsCount: LOCAL_SEED_CLIENTS.length,
          photosCount: totalPhotos,
          facesIndexed: totalFaces,
          storageUsedBytes: totalBytes,
          storageQuotaBytes: 500 * 1024 * 1024 * 1024,
        },
        faceRecognitionConfigured: false,
        uploadSeries: LOCAL_SEED_UPLOAD_SERIES,
        categorySeries: Array.from(catMap.entries()).map(([name, count]) => ({ name, count })),
        recentEvents: events.slice(0, 6).map((e) => ({
          id: e.id,
          title: e.title,
          event_type: e.eventType,
          venue_city: e.venueCity,
          status: e.status,
          photo_count: e.photoCount,
        })),
        recentActivity: LOCAL_SEED_ACTIVITY,
      });
      setNotice(null);
      return;
    }
    fetch("/api/studio/overview")
      .then(async (r) => {
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          setNotice(j.error ?? "Sign in to load your studio overview.");
          return;
        }
        setData((await r.json()) as StudioOverviewPayload);
      })
      .catch(() => setNotice("Unable to load workspace overview."));
  }, [configured, events]);

  const m = data?.metrics;
  const greetingName = user?.fullName?.split(" ")[0];
  const greeting = greetingName ? `${getGreeting()}, ${greetingName}` : getGreeting();

  const kpis = [
    { label: "Total Events", value: String(m?.eventsCount ?? 0), icon: CalendarDays, tint: "cs-tint-primary" },
    { label: "Total Clients", value: String(m?.clientsCount ?? 0), icon: Users, tint: "cs-tint-primary" },
    { label: "Total Photos", value: String(m?.photosCount ?? 0), icon: Images, tint: "cs-tint-success" },
    {
      label: "Faces Indexed",
      value: m?.facesIndexed !== null && m?.facesIndexed !== undefined ? String(m.facesIndexed) : "Not Available",
      icon: ScanFace,
      tint: "cs-tint-warning",
    },
    {
      label: "Storage Used",
      value: formatBytes(m?.storageUsedBytes ?? 0),
      icon: HardDrive,
      tint: "cs-tint-warning",
    },
  ];

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--cs-text)] sm:text-[26px]">
            {greeting}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            {user?.studioName
              ? `${user.studioName} overview powered by live workspace records.`
              : "Workspace overview powered by live PostgreSQL records."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/dashboard/events">
            <Button variant="secondary">
              <Plus className="h-4 w-4" /> Create Event
            </Button>
          </Link>
          <Button onClick={openUploadDialog}>
            <Upload className="h-4 w-4" /> Upload Photos
          </Button>
        </div>
      </div>

      {notice ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-[color-mix(in_srgb,var(--cs-warning)_32%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_8%,var(--cs-surface))] px-4 py-3 text-[13px]">
          <span className="text-[var(--cs-text)]">{notice}</span>
          <Badge variant="warning" dot>Setup Required</Badge>
        </Card>
      ) : null}

      <section aria-label="Studio metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <motion.div key={item.label} variants={staggerItem}>
              <Card className="p-5 transition-shadow hover:shadow-[var(--cs-shadow-card-hover)]">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12.5px] font-medium text-[var(--cs-muted-text)]">{item.label}</p>
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${item.tint}`}>
                    <Icon className="h-4.5 w-4.5" strokeWidth={1.9} />
                  </div>
                </div>
                <p className="tabular-nums mt-3 text-[24px] font-semibold tracking-[-0.025em] text-[var(--cs-text)]">
                  {item.value}
                </p>
              </Card>
            </motion.div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader>
            <div>
              <CardTitle>Photo Upload Activity</CardTitle>
              <CardDescription>Verified uploads recorded in PostgreSQL</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {data && data.uploadSeries.length > 0 ? (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.uploadSeries}>
                    <CartesianGrid stroke="var(--cs-border)" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="uploads" stroke="var(--cs-chart-1)" fill="color-mix(in srgb, var(--cs-chart-1) 18%, transparent)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart text="No uploads recorded yet." />
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader>
            <div>
              <CardTitle>Events by Category</CardTitle>
              <CardDescription>Distribution across studio events</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {data && data.categorySeries.length > 0 ? (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.categorySeries} dataKey="count" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={2}>
                      {data.categorySeries.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart text="No events created yet." />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Recent Events</CardTitle>
              <CardDescription>Latest events inside your studio workspace</CardDescription>
            </div>
            <Link href="/dashboard/events" className="text-[12.5px] font-medium text-[var(--cs-primary)] hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {data && data.recentEvents.length > 0 ? (
              <ul className="divide-y divide-[var(--cs-border)]">
                {data.recentEvents.map((ev) => (
                  <li key={ev.id} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                    <Link href={`/dashboard/events/${ev.id}`} className="min-w-0 flex-1 hover:text-[var(--cs-primary)]">
                      <p className="truncate font-semibold text-[var(--cs-text)]">{ev.title}</p>
                      <p className="truncate text-[12px] text-[var(--cs-muted-text)]">{ev.venue_city}</p>
                    </Link>
                    <Badge variant="neutral">{ev.status}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-10 text-center">
                <p className="text-[13.5px] font-medium text-[var(--cs-text)]">No events yet</p>
                <p className="mt-1 text-[12.5px] text-[var(--cs-muted-text)]">
                  Create your first event to manage photos, storage, and guest QR access.
                </p>
                <Link href="/dashboard/events" className="mt-3 inline-block">
                  <Button size="sm">Create Event</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--cs-primary)]" />
              <CardTitle>Recent Activity</CardTitle>
            </div>
            <CardDescription>Verified audit entries</CardDescription>
          </CardHeader>
          <CardContent>
            {data && data.recentActivity.length > 0 ? (
              <ul className="divide-y divide-[var(--cs-border)]">
                {data.recentActivity.map((item) => (
                  <li key={item.id} className="py-2.5 text-[12.5px]">
                    <p className="font-medium text-[var(--cs-text)]">{item.action}</p>
                    <p className="text-[11.5px] text-[var(--cs-muted-text)]">
                      {item.target_type} · {new Date(item.created_at).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-10 text-center text-[13px] text-[var(--cs-muted-text)]">
                No activity recorded yet.
              </p>
            )}
          </CardContent>
        </Card>
      </section>
    </motion.div>
  );
}
