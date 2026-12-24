"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Laptop,
  Loader2,
  RefreshCw,
  ScanFace,
  Search,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/providers/toast-provider";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { cn, formatNumber } from "@/lib/utils";

interface FaceSearchEvent {
  id: string;
  slug: string;
  title: string;
  event_date: string | null;
  venue_city: string;
  photo_count: number;
  faces_indexed_count: number;
  guest_scans_count: number;
  status: string;
}

interface GuestProfileRow {
  id: string;
  event_id: string;
  eventTitle: string;
  display_name: string;
  auth_provider: string;
  total_scans: number;
  last_matched_count: number;
  last_scanned_at: string | null;
  created_at: string;
}

interface ScanLogRow {
  id: string;
  event_id: string;
  eventTitle: string;
  guest_id: string | null;
  guest_name: string;
  scan_status: "matched" | "no_match" | "waiting_index" | "error";
  matched_count: number;
  indexed_faces_at_scan: number;
  best_confidence_band: "high" | "medium" | "low" | null;
  device_type: "mobile" | "tablet" | "desktop";
  user_agent_summary: string | null;
  scanned_at: string;
}

interface FaceSearchResponse {
  summary: {
    totalScans: number;
    uniqueGuests: number;
    totalMatchesDelivered: number;
    totalIndexedFaces: number;
    totalPhotos: number;
  };
  events: FaceSearchEvent[];
  guests: GuestProfileRow[];
  scanLogs: ScanLogRow[];
}

const STATUS_META: Record<
  ScanLogRow["scan_status"],
  { label: string; variant: "success" | "warning" | "neutral" | "danger" }
> = {
  matched: { label: "Matched", variant: "success" },
  no_match: { label: "No Match", variant: "warning" },
  waiting_index: { label: "Waiting Index", variant: "neutral" },
  error: { label: "Error", variant: "danger" },
};

function DeviceIcon({ type }: { type: ScanLogRow["device_type"] }) {
  if (type === "tablet") return <Tablet className="h-3.5 w-3.5 text-[var(--cs-muted-text)]" />;
  if (type === "desktop") return <Laptop className="h-3.5 w-3.5 text-[var(--cs-muted-text)]" />;
  return <Smartphone className="h-3.5 w-3.5 text-[var(--cs-muted-text)]" />;
}

export default function FaceSearchPage() {
  const { toast } = useToast();

  const [data, setData] = useState<FaceSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eventFilter, setEventFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [tab, setTab] = useState<"scans" | "guests">("scans");
  const [deleteTarget, setDeleteTarget] = useState<GuestProfileRow | null>(null);

  const loadData = useCallback(async (selectedEventId: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs =
        selectedEventId !== "all" ? `?eventId=${encodeURIComponent(selectedEventId)}` : "";
      const res = await fetch(`/api/studio/face-search${qs}`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not load AI Face Search analytics.");
        return;
      }
      setData(json as FaceSearchResponse);
    } catch {
      setError("Network error while loading guest scan records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(eventFilter);
  }, [eventFilter, loadData]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data?.scanLogs ?? [];
    if (!q) return list;
    return list.filter((l) =>
      `${l.guest_name} ${l.eventTitle} ${l.scan_status} ${l.user_agent_summary ?? ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [data?.scanLogs, searchQuery]);

  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data?.guests ?? [];
    if (!q) return list;
    return list.filter((g) =>
      `${g.display_name} ${g.eventTitle} ${g.auth_provider}`.toLowerCase().includes(q)
    );
  }, [data?.guests, searchQuery]);

  const handleDeleteGuest = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(
        `/api/studio/face-search?guestId=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error ?? "Delete failed.");
      }
      toast({
        variant: "info",
        title: "Guest record removed",
        description: `${deleteTarget.display_name} was removed from this event.`,
      });
      await loadData(eventFilter);
    } catch (err) {
      toast({
        variant: "error",
        title: "Could not remove guest",
        description: err instanceof Error ? err.message : "Permission denied.",
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
            AI Face Search
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Track guest QR scans, names, match results, and event face-indexing status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success" dot>
            Live Scanner Active
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadData(eventFilter)}
            disabled={loading}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <motion.div variants={staggerItem} className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          {
            label: "Total Guest Scans",
            value: data?.summary.totalScans ?? 0,
            icon: Camera,
            hint: "Selfie scan attempts logged",
          },
          {
            label: "Unique Guests",
            value: data?.summary.uniqueGuests ?? 0,
            icon: Users,
            hint: "Registered via event QR",
          },
          {
            label: "Matches Delivered",
            value: data?.summary.totalMatchesDelivered ?? 0,
            icon: Sparkles,
            hint: "Total matched photo hits",
          },
          {
            label: "Indexed Faces",
            value: data?.summary.totalIndexedFaces ?? 0,
            icon: ScanFace,
            hint: `Across ${formatNumber(data?.summary.totalPhotos ?? 0)} event photo(s)`,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-medium text-[var(--cs-muted-text)]">{kpi.label}</p>
                <div className="cs-tint-primary flex h-8 w-8 items-center justify-center rounded-[9px]">
                  <Icon className="h-4 w-4" strokeWidth={1.9} />
                </div>
              </div>
              <p className="tabular-nums mt-2 text-[26px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
                {formatNumber(kpi.value)}
              </p>
              <p className="mt-0.5 text-[11.5px] text-[var(--cs-muted-text)]">{kpi.hint}</p>
            </Card>
          );
        })}
      </motion.div>

      {/* Per-event indexing readiness */}
      {data && data.events.length > 0 ? (
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Event Face Indexing Status</CardTitle>
                <CardDescription>
                  Upload photos and click Scan Faces inside an event to keep guest matching accurate
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {data.events.map((ev) => {
                const ready = ev.faces_indexed_count > 0;
                return (
                  <div
                    key={ev.id}
                    className="flex flex-col justify-between gap-3 rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[var(--cs-text)]">
                          {ev.title}
                        </p>
                        <p className="text-[12px] text-[var(--cs-muted-text)]">
                          {ev.venue_city || "Venue not set"}
                        </p>
                      </div>
                      <Badge variant={ready ? "success" : "warning"} dot>
                        {ready ? "Indexed" : "Needs Scan"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--cs-muted-text)]">
                      <span className="tabular-nums">
                        {formatNumber(ev.photo_count)} photos · {formatNumber(ev.faces_indexed_count)}{" "}
                        faces · {formatNumber(ev.guest_scans_count)} scans
                      </span>
                      <Link
                        href={`/dashboard/events/${ev.id}?tab=guest-gallery`}
                        className="inline-flex shrink-0 items-center gap-1 font-medium text-[var(--cs-primary)] hover:underline"
                      >
                        Manage <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>
      ) : null}

      {/* Guest Scans & Profiles Table */}
      <motion.div variants={staggerItem}>
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-1">
              <button
                type="button"
                onClick={() => setTab("scans")}
                className={cn(
                  "cursor-pointer rounded-[7px] px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  tab === "scans"
                    ? "bg-[var(--cs-surface)] text-[var(--cs-primary)] shadow-xs"
                    : "text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                )}
              >
                Scan Activity ({filteredLogs.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("guests")}
                className={cn(
                  "cursor-pointer rounded-[7px] px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  tab === "guests"
                    ? "bg-[var(--cs-surface)] text-[var(--cs-primary)] shadow-xs"
                    : "text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                )}
              >
                Guests ({filteredGuests.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cs-muted-text)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search guest, event..."
                  className="h-9 w-full rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] pr-3 pl-8 text-[12.5px] text-[var(--cs-text)] placeholder:text-[var(--cs-muted-text)] focus:border-[var(--cs-primary)] focus:bg-[var(--cs-surface)] focus:outline-none"
                />
              </div>
              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                aria-label="Filter by event"
                className="h-9 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
              >
                <option value="all">All Events</option>
                {(data?.events ?? []).map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          </CardHeader>

          <CardContent>
            {error ? (
              <div className="cs-tint-danger rounded-[10px] p-4 text-[13px]">{error}</div>
            ) : loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-[var(--cs-muted-text)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--cs-primary)]" />
                Loading guest scan analytics...
              </div>
            ) : tab === "scans" ? (
              filteredLogs.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="cs-tint-primary mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full">
                    <ScanFace className="h-5 w-5" />
                  </div>
                  <p className="text-[14px] font-semibold text-[var(--cs-text)]">
                    No selfie scans recorded yet
                  </p>
                  <p className="mt-1 text-[12.5px] text-[var(--cs-muted-text)]">
                    Whenever a guest scans the event QR and searches with a selfie, their name,
                    match count, and device details appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[var(--cs-border)] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                        <th className="py-2.5 pr-4">Guest Name</th>
                        <th className="py-2.5 pr-4">Event</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 pr-4">Matches</th>
                        <th className="py-2.5 pr-4">Device</th>
                        <th className="py-2.5">Scanned At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--cs-border)]">
                      {filteredLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-[var(--cs-surface-muted)]">
                          <td className="py-3 pr-4 font-medium text-[var(--cs-text)]">
                            {log.guest_name}
                          </td>
                          <td className="py-3 pr-4 text-[var(--cs-muted-text)]">
                            {log.eventTitle}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={STATUS_META[log.scan_status].variant} dot>
                              {STATUS_META[log.scan_status].label}
                            </Badge>
                          </td>
                          <td className="tabular-nums py-3 pr-4 font-medium text-[var(--cs-text)]">
                            {log.matched_count}
                            {log.best_confidence_band ? (
                              <span className="ml-1.5 text-[11px] font-normal capitalize text-[var(--cs-muted-text)]">
                                ({log.best_confidence_band})
                              </span>
                            ) : null}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--cs-muted-text)]">
                              <DeviceIcon type={log.device_type} />
                              {log.user_agent_summary ?? log.device_type}
                            </span>
                          </td>
                          <td className="tabular-nums py-3 text-[12px] text-[var(--cs-muted-text)]">
                            {new Date(log.scanned_at).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : filteredGuests.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-[14px] font-semibold text-[var(--cs-text)]">
                  No registered guests yet
                </p>
                <p className="mt-1 text-[12.5px] text-[var(--cs-muted-text)]">
                  Share an event QR code so guests can register and scan their selfie.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--cs-border)] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                      <th className="py-2.5 pr-4">Guest Name</th>
                      <th className="py-2.5 pr-4">Event</th>
                      <th className="py-2.5 pr-4">Total Scans</th>
                      <th className="py-2.5 pr-4">Last Matches</th>
                      <th className="py-2.5 pr-4">Joined</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cs-border)]">
                    {filteredGuests.map((guest) => (
                      <tr key={guest.id} className="hover:bg-[var(--cs-surface-muted)]">
                        <td className="py-3 pr-4 font-medium text-[var(--cs-text)]">
                          <span className="inline-flex items-center gap-2">
                            {guest.total_scans > 0 ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cs-success)]" />
                            ) : (
                              <Clock className="h-3.5 w-3.5 text-[var(--cs-muted-text)]" />
                            )}
                            {guest.display_name}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-[var(--cs-muted-text)]">
                          {guest.eventTitle}
                        </td>
                        <td className="tabular-nums py-3 pr-4 text-[var(--cs-text)]">
                          {guest.total_scans}
                        </td>
                        <td className="tabular-nums py-3 pr-4 text-[var(--cs-text)]">
                          {guest.last_matched_count}
                        </td>
                        <td className="tabular-nums py-3 pr-4 text-[12px] text-[var(--cs-muted-text)]">
                          {new Date(guest.created_at).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(guest)}
                            aria-label={`Remove ${guest.display_name}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] px-2 py-1 text-[12px] font-medium text-[var(--cs-danger)] hover:bg-[color-mix(in_srgb,var(--cs-danger)_10%,transparent)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Remove guest record?"
        description={`Remove "${deleteTarget?.display_name ?? ""}" and clear their face match history from this event?`}
        confirmLabel="Remove Guest"
        destructive
        onConfirm={() => void handleDeleteGuest()}
      />
    </motion.div>
  );
}
