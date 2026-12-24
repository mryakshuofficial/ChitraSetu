"use client";

import React, { useMemo } from "react";
import { Database, HardDrive, Images, Loader2, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatStorageBytes, useAdminOverview } from "@/components/admin/use-admin-overview";
import { cn, formatNumber } from "@/lib/utils";

export default function AdminStoragePage() {
  const { data, loading, error, reload } = useAdminOverview();

  const studioMap = useMemo(
    () => new Map((data?.studios ?? []).map((s) => [s.id, s.name])),
    [data?.studios]
  );

  const sortedEvents = useMemo(
    () => [...(data?.events ?? [])].sort((a, b) => Number(b.storage_used_bytes ?? 0) - Number(a.storage_used_bytes ?? 0)),
    [data?.events]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
            Platform Storage Usage
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Aggregated usage across private bucket chitrasetu-events and external provider assignments.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void reload()} disabled={loading}>
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
        </Button>
      </div>

      {error ? (
        <div className="cs-tint-danger rounded-[10px] p-4 text-[13px]">{error}</div>
      ) : loading ? (
        <Card className="flex items-center justify-center gap-2 p-12 text-[13px] text-[var(--cs-muted-text)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--cs-primary)]" />
          Loading storage metrics...
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[var(--cs-muted-text)]">Total Storage Used</span>
                <HardDrive className="h-4 w-4 text-[var(--cs-primary)]" />
              </div>
              <p className="tabular-nums mt-2 text-[26px] font-semibold text-[var(--cs-text)]">
                {formatStorageBytes(data?.metrics.totalStorageBytes ?? 0)}
              </p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[var(--cs-muted-text)]">Total Stored Photos</span>
                <Images className="h-4 w-4 text-[var(--cs-primary)]" />
              </div>
              <p className="tabular-nums mt-2 text-[26px] font-semibold text-[var(--cs-text)]">
                {formatNumber(data?.metrics.photosCount ?? 0)}
              </p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[var(--cs-muted-text)]">Active Events</span>
                <Database className="h-4 w-4 text-[var(--cs-primary)]" />
              </div>
              <p className="tabular-nums mt-2 text-[26px] font-semibold text-[var(--cs-text)]">
                {formatNumber(data?.metrics.eventsCount ?? 0)}
              </p>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Storage Provider Distribution</CardTitle>
                <CardDescription>Path rule: studio/&#123;studio_id&#125;/event/&#123;event_id&#125;/...</CardDescription>
              </div>
              <Badge variant="success" dot>Isolated Bucket</Badge>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              {(data?.charts.storageProviders ?? []).length === 0 ? (
                <p className="text-[13px] text-[var(--cs-muted-text)]">No provider assignments yet.</p>
              ) : (
                data!.charts.storageProviders.map((row) => (
                  <div
                    key={row.provider}
                    className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-4 py-3"
                  >
                    <p className="text-[12px] font-medium capitalize text-[var(--cs-muted-text)]">
                      {row.provider.replace(/-/g, " ")}
                    </p>
                    <p className="tabular-nums mt-1 text-[20px] font-semibold text-[var(--cs-text)]">
                      {row.count} event(s)
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Per-Event Storage Breakdown</CardTitle>
                <CardDescription>Exact byte totals reported from public.events</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {sortedEvents.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-[var(--cs-muted-text)]">
                  No events yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[var(--cs-border)] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                        <th className="py-2.5 pr-4">Event</th>
                        <th className="py-2.5 pr-4">Studio</th>
                        <th className="py-2.5 pr-4">Photos</th>
                        <th className="py-2.5 text-right">Storage Used</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--cs-border)]">
                      {sortedEvents.map((ev) => (
                        <tr key={ev.id} className="hover:bg-[var(--cs-surface-muted)]">
                          <td className="py-3 pr-4 font-semibold text-[var(--cs-text)]">{ev.title}</td>
                          <td className="py-3 pr-4 text-[var(--cs-muted-text)]">
                            {studioMap.get(ev.studio_id) ?? "Studio"}
                          </td>
                          <td className="tabular-nums py-3 pr-4 text-[var(--cs-text)]">
                            {formatNumber(ev.photo_count ?? 0)}
                          </td>
                          <td className="tabular-nums py-3 text-right font-medium text-[var(--cs-text)]">
                            {formatStorageBytes(Number(ev.storage_used_bytes ?? 0))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
