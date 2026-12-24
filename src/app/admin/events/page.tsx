"use client";

import React, { useMemo, useState } from "react";
import { CalendarDays, Loader2, RefreshCw, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatStorageBytes, useAdminOverview } from "@/components/admin/use-admin-overview";
import { cn, formatNumber } from "@/lib/utils";

export default function AdminEventsPage() {
  const { data, loading, error, reload } = useAdminOverview();
  const [query, setQuery] = useState("");

  const studioMap = useMemo(
    () => new Map((data?.studios ?? []).map((s) => [s.id, s.name])),
    [data?.studios]
  );

  const events = useMemo(() => {
    const list = data?.events ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((ev) =>
      `${ev.title} ${ev.slug} ${ev.event_type} ${studioMap.get(ev.studio_id) ?? ""} ${ev.status}`
        .toLowerCase()
        .includes(q)
    );
  }, [data?.events, query, studioMap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
            Platform Events
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Read-only platform-wide event metadata (private original media remains isolated per event).
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void reload()} disabled={loading}>
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="cs-tint-primary flex h-9 w-9 items-center justify-center rounded-[10px]">
              <CalendarDays className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>All Studio Events ({events.length})</CardTitle>
              <CardDescription>Live metadata from public.events</CardDescription>
            </div>
          </div>
          <div className="relative min-w-[210px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cs-muted-text)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search event, studio..."
              className="h-9 w-full rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] pr-3 pl-8 text-[12.5px] text-[var(--cs-text)] focus:border-[var(--cs-primary)] focus:bg-[var(--cs-surface)] focus:outline-none"
            />
          </div>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="cs-tint-danger rounded-[10px] p-4 text-[13px]">{error}</div>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-[var(--cs-muted-text)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--cs-primary)]" />
              Loading events...
            </div>
          ) : events.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[var(--cs-muted-text)]">
              No events created across studios yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--cs-border)] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                    <th className="py-2.5 pr-4">Event</th>
                    <th className="py-2.5 pr-4">Studio</th>
                    <th className="py-2.5 pr-4">Type</th>
                    <th className="py-2.5 pr-4">Photos</th>
                    <th className="py-2.5 pr-4">Storage</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cs-border)]">
                  {events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-[var(--cs-surface-muted)]">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[var(--cs-text)]">{ev.title}</p>
                        <p className="font-mono text-[11.5px] text-[var(--cs-muted-text)]">{ev.slug}</p>
                      </td>
                      <td className="py-3 pr-4 text-[var(--cs-muted-text)]">
                        {studioMap.get(ev.studio_id) ?? "Studio"}
                      </td>
                      <td className="py-3 pr-4 text-[var(--cs-text)]">{ev.event_type}</td>
                      <td className="tabular-nums py-3 pr-4 font-medium text-[var(--cs-text)]">
                        {formatNumber(ev.photo_count ?? 0)}
                      </td>
                      <td className="tabular-nums py-3 pr-4 text-[var(--cs-muted-text)]">
                        {formatStorageBytes(Number(ev.storage_used_bytes ?? 0))}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={ev.status === "Ready" ? "success" : "primary"} dot>
                          {ev.status}
                        </Badge>
                      </td>
                      <td className="tabular-nums py-3 text-[12px] text-[var(--cs-muted-text)]">
                        {new Date(ev.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
