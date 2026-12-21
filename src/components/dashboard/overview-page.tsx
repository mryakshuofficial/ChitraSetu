"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Sparkles, Upload } from "lucide-react";
import { KpiCard, type KpiIconKey } from "./kpi-card";
import { UploadActivityChart } from "./upload-activity-chart";
import { EventsCategoryChart } from "./events-category-chart";
import { RecentEventsPanel } from "./recent-events-panel";
import { RecentActivityPanel } from "./recent-activity-panel";
import { StorageOverviewPanel } from "./storage-overview-panel";
import { EventsTable } from "./events-table";
import { EventDetailDrawer } from "./event-detail-drawer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/components/providers/auth-provider";
import { useDashboardShell } from "@/components/layout/dashboard-shell";
import { DASHBOARD_SUMMARY_CARDS, DEMO_EVENTS, type EventRecord } from "@/lib/demo-data";
import { staggerContainer } from "@/lib/motion";
import { getGreeting } from "@/lib/utils";

const KPI_ICONS: KpiIconKey[] = ["events", "photos", "faces", "storage"];
const KPI_SUBTITLES = ["vs last month", "across all events", "demo index count", "37.2% capacity"];

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-3 h-8 w-28" />
            <Skeleton className="mt-4 h-5 w-32" />
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="p-5 xl:col-span-8">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-4 h-[268px] w-full" />
        </Card>
        <Card className="p-5 xl:col-span-4">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="mx-auto mt-6 h-48 w-48 rounded-full" />
        </Card>
      </div>
    </div>
  );
}

export function OverviewPage() {
  const { user, hydrated } = useAuth();
  const { searchQuery, openUploadDialog } = useDashboardShell();
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 240);
    return () => window.clearTimeout(timer);
  }, []);

  if (!hydrated || loading) {
    return <DashboardSkeleton />;
  }

  const firstName = user?.fullName?.split(" ")[0] ?? "Yash";
  const studioName = user?.studioName ?? "LensCraft Studio";
  const greetingText = `${getGreeting()}, ${firstName}`;

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* Welcome row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--cs-primary)]">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
            <span>{studioName} · Demo Analytics</span>
          </div>
          <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--cs-text)] sm:text-[26px]">
            {greetingText}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Here is a snapshot of your events, photo uploads, and studio storage capacity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 text-[12.5px] font-medium text-[var(--cs-muted-text)]">
            <CalendarDays className="h-4 w-4" strokeWidth={1.8} />
            <span>Last 30 days (demo)</span>
          </div>
          <Button onClick={openUploadDialog}>
            <Upload className="h-4 w-4" strokeWidth={1.9} />
            New Upload Batch
          </Button>
        </div>
      </div>

      {/* 4 KPI Summary Cards (exact values from design-system.json) */}
      <section aria-label="Studio KPI summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {DASHBOARD_SUMMARY_CARDS.map((card, index) => (
          <KpiCard
            key={card.label}
            label={card.label}
            value={card.value}
            trend={card.trend}
            icon={KPI_ICONS[index] ?? "events"}
            subtitle={KPI_SUBTITLES[index]}
            isPositiveTrend={card.trend.startsWith("+")}
          />
        ))}
      </section>

      {/* Analytics charts row: 8-col area chart + 4-col donut chart */}
      <section aria-label="Studio analytics charts" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <UploadActivityChart />
        </div>
        <div className="xl:col-span-4">
          <EventsCategoryChart />
        </div>
      </section>

      {/* Panels row: Recent Events + Storage Overview */}
      <section aria-label="Recent events and storage overview" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <RecentEventsPanel events={DEMO_EVENTS} onSelectEvent={setSelectedEvent} />
        </div>
        <div className="xl:col-span-4">
          <StorageOverviewPanel />
        </div>
      </section>

      {/* Events Directory (full width so all columns fit cleanly on desktop) */}
      <section aria-label="Event directory">
        <EventsTable
          events={DEMO_EVENTS}
          externalQuery={searchQuery}
          onSelectEvent={setSelectedEvent}
        />
      </section>

      {/* Activity log */}
      <section aria-label="Recent activity">
        <RecentActivityPanel />
      </section>

      {/* Interactive event preview drawer */}
      <EventDetailDrawer
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onOpenUpload={openUploadDialog}
      />
    </motion.div>
  );
}
