"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Archive,
  ArchiveRestore,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Images,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  QrCode,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SmartImage } from "@/components/ui/smart-image";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EventFormDialog } from "@/components/events/event-form-dialog";
import { useDashboardShell } from "@/components/layout/dashboard-shell";
import { useWorkspace, type EventFormInput } from "@/components/providers/workspace-provider";
import { useToast } from "@/components/providers/toast-provider";
import {
  EVENT_STATUS_OPTIONS,
  type EventLifecycleStatus,
  type StudioEvent,
} from "@/lib/events/event-types";
import { MOTION_EASE, staggerContainer, staggerItem } from "@/lib/motion";
import { cn, formatNumber } from "@/lib/utils";

const STATUS_BADGE: Record<EventLifecycleStatus, "success" | "warning" | "primary" | "danger" | "neutral"> = {
  Ready: "success",
  Processing: "warning",
  Uploading: "primary",
  Draft: "neutral",
  Archived: "neutral",
  Failed: "danger",
};

const PAGE_SIZE = 6;

export default function EventsPage() {
  const { searchQuery } = useDashboardShell();
  const { events, createEvent, updateEvent, archiveEvent, deleteEvent } = useWorkspace();
  const { toast } = useToast();

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [statusFilter, setStatusFilter] = useState<"All" | EventLifecycleStatus>("All");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"updated" | "title" | "photos">("updated");
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<StudioEvent | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StudioEvent | null>(null);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = events.filter((ev) => {
      if (!showArchived && ev.archived && statusFilter !== "Archived") return false;
      if (statusFilter !== "All" && ev.status !== statusFilter) return false;
      if (typeFilter !== "All" && ev.eventType !== typeFilter) return false;
      if (q && !`${ev.title} ${ev.venueCity} ${ev.clientNames} ${ev.eventType} ${ev.slug}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "photos") return b.photoCount - a.photoCount;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [events, searchQuery, showArchived, statusFilter, typeFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredEvents.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSave = async (input: EventFormInput) => {
    if (editingEvent) {
      await updateEvent(editingEvent.id, input);
      toast({ variant: "success", title: "Event updated", description: input.title });
    } else {
      const created = await createEvent(input);
      if (!created) {
        toast({
          variant: "warning",
          title: "Could not create event",
          description: "Connect Supabase and sign in to create events in PostgreSQL.",
        });
      } else {
        toast({ variant: "success", title: "Event created", description: `Slug: ${created.slug}` });
      }
    }
    setEditingEvent(null);
  };

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--cs-muted-text)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Isolated per-event workspaces</span>
          </div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
            Events
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Create multi-function weddings, manage access modes, and generate scannable guest QR codes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-0.5">
            {(["grid", "list"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                aria-label={`${mode} view`}
                className={cn(
                  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] transition-colors",
                  viewMode === mode
                    ? "cs-tint-primary"
                    : "text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                )}
              >
                {mode === "grid" ? <LayoutGrid className="h-4 w-4" /> : <List className="h-4 w-4" />}
              </button>
            ))}
          </div>
          <Button
            onClick={() => {
              setEditingEvent(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create Event
          </Button>
        </div>
      </div>

      {/* Filter & sort bar */}
      <Card className="p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            id="events-status-filter"
            name="eventsStatusFilter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "All" | EventLifecycleStatus);
              setPage(1);
            }}
            aria-label="Filter by event status"
            className="h-9 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
          >
            <option value="All">All Statuses</option>
            {EVENT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            id="events-type-filter"
            name="eventsTypeFilter"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by event type"
            className="h-9 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
          >
            <option value="All">All Types</option>
            <option value="Wedding">Wedding</option>
            <option value="Pre-Wedding">Pre-Wedding</option>
            <option value="Haldi & Mehendi">Haldi & Mehendi</option>
            <option value="Reception">Reception</option>
            <option value="Corporate">Corporate</option>
          </select>

          <select
            id="events-sort-select"
            name="eventsSort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "updated" | "title" | "photos")}
            aria-label="Sort events"
            className="h-9 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
          >
            <option value="updated">Sort: Recently updated</option>
            <option value="photos">Sort: Most photos</option>
            <option value="title">Sort: Title A–Z</option>
          </select>

          <label className="ml-1 inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-[var(--cs-muted-text)]">
            <input
              id="events-show-archived"
              name="showArchived"
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="h-4 w-4 accent-[var(--cs-primary)]"
            />
            Show archived
          </label>

          <span className="tabular-nums ml-auto text-[12px] text-[var(--cs-muted-text)]">
            {filteredEvents.length} event(s)
          </span>
        </div>
      </Card>

      {pageItems.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-[15px] font-semibold text-[var(--cs-text)]">No events found</p>
          <p className="mt-1 text-[13px] text-[var(--cs-muted-text)]">
            Adjust your filters or create a new wedding/event workspace.
          </p>
          <Button
            className="mt-4"
            onClick={() => {
              setEditingEvent(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Create Event
          </Button>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {pageItems.map((ev) => (
            <motion.div
              key={ev.id}
              variants={staggerItem}
              whileHover={{ y: -2, transition: { duration: 0.2, ease: MOTION_EASE } }}
              className="group flex flex-col overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface)] transition-shadow hover:shadow-[var(--cs-shadow-card-hover)]"
              style={{ boxShadow: "var(--cs-shadow-card)" }}
            >
              <Link href={`/dashboard/events/${ev.id}`} className="relative block">
                <SmartImage
                  src={ev.coverImage.url}
                  alt={ev.coverImage.alt}
                  source={ev.coverImage.source}
                  fallbackLabel={ev.title}
                  aspectClassName="aspect-[16/10]"
                  imgClassName="group-hover:scale-[1.03]"
                />
                <div className="absolute top-3 right-3 rounded-full border border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_92%,transparent)] shadow-sm backdrop-blur-sm">
                  <Badge variant={STATUS_BADGE[ev.status]} dot>
                    {ev.status}
                  </Badge>
                </div>
              </Link>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11.5px] font-medium text-[var(--cs-primary)]">{ev.eventType}</p>
                    <span className="text-[11px] text-[var(--cs-muted-text)]">
                      {ev.functions.length} fn
                    </span>
                  </div>
                  <Link href={`/dashboard/events/${ev.id}`}>
                    <h3 className="mt-0.5 truncate text-[15px] font-semibold text-[var(--cs-text)] group-hover:text-[var(--cs-primary)]">
                      {ev.title}
                    </h3>
                  </Link>
                  <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-[var(--cs-muted-text)]">
                    <MapPin className="h-3.5 w-3.5" />
                    <span className="truncate">{ev.venueCity}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {ev.functions.slice(0, 4).map((fn) => (
                      <span
                        key={fn.id}
                        className="rounded-md bg-[var(--cs-surface-muted)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--cs-muted-text)]"
                      >
                        {fn.name}
                      </span>
                    ))}
                    {ev.functions.length > 4 ? (
                      <span className="rounded-md bg-[var(--cs-surface-muted)] px-2 py-0.5 text-[10.5px] text-[var(--cs-muted-text)]">
                        +{ev.functions.length - 4}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3.5 space-y-2.5 border-t border-[var(--cs-border)] pt-3">
                  <div className="flex items-center justify-between text-[12px] text-[var(--cs-muted-text)]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {ev.date}
                    </span>
                    <span className="tabular-nums inline-flex items-center gap-1 font-medium text-[var(--cs-text)]">
                      <Images className="h-3.5 w-3.5 text-[var(--cs-muted-text)]" />
                      {formatNumber(ev.photoCount)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Link href={`/dashboard/events/${ev.id}`} className="flex-1">
                      <Button variant="secondary" size="sm" className="w-full">
                        Manage
                      </Button>
                    </Link>
                    <Link href={`/dashboard/events/${ev.id}?tab=qr`}>
                      <Button variant="ghost" size="icon" aria-label={`QR code for ${ev.title}`} className="h-8 w-8">
                        <QrCode className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${ev.title}`}
                      className="h-8 w-8"
                      onClick={() => {
                        setEditingEvent(ev);
                        setFormOpen(true);
                      }}
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={ev.archived ? `Restore ${ev.title}` : `Archive ${ev.title}`}
                      className="h-8 w-8"
                      onClick={() => {
                        archiveEvent(ev.id, !ev.archived);
                        toast({
                          variant: "info",
                          title: ev.archived ? "Event restored" : "Event archived",
                          description: ev.title,
                        });
                      }}
                    >
                      {ev.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${ev.title}`}
                      className="h-8 w-8 hover:text-[var(--cs-danger)]"
                      onClick={() => setPendingDelete(ev)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--cs-border)] bg-[var(--cs-surface-muted)] text-[11.5px] font-medium uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                  <th className="py-3 pr-3 pl-5">Event</th>
                  <th className="px-3 py-3">Functions</th>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3 text-right">Photos</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="py-3 pr-5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cs-border)]">
                {pageItems.map((ev) => (
                  <tr key={ev.id} className="text-[13px] hover:bg-[var(--cs-surface-muted)]">
                    <td className="py-3 pr-3 pl-5">
                      <Link href={`/dashboard/events/${ev.id}`} className="flex items-center gap-3">
                        <div className="w-12 shrink-0 overflow-hidden rounded-[8px] border border-[var(--cs-border)]">
                          <SmartImage src={ev.coverImage.url} alt={ev.coverImage.alt} aspectClassName="aspect-[3/2]" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[var(--cs-text)] hover:text-[var(--cs-primary)]">
                            {ev.title}
                          </p>
                          <p className="truncate text-[12px] text-[var(--cs-muted-text)]">{ev.venueCity}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-[12px] text-[var(--cs-muted-text)]">
                      {ev.functions.map((f) => f.name).join(", ")}
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-3 py-3 text-[var(--cs-muted-text)]">
                      {ev.date}
                    </td>
                    <td className="tabular-nums px-3 py-3 text-right font-medium text-[var(--cs-text)]">
                      {formatNumber(ev.photoCount)}
                    </td>
                    <td className="px-3 py-3">
                      <Badge variant={STATUS_BADGE[ev.status]} dot>
                        {ev.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-5 pl-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link href={`/dashboard/events/${ev.id}`}>
                          <Button variant="secondary" size="sm">Open</Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${ev.title}`}
                          className="h-8 w-8"
                          onClick={() => {
                            setEditingEvent(ev);
                            setFormOpen(true);
                          }}
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${ev.title}`}
                          className="h-8 w-8 hover:text-[var(--cs-danger)]"
                          onClick={() => setPendingDelete(ev)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between pt-2 text-[12.5px]">
          <span className="tabular-nums text-[var(--cs-muted-text)]">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      <EventFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingEvent(null);
        }}
        editingEvent={editingEvent}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete event?"
        description={`Delete "${pendingDelete?.title}" and its local demo photos? This only modifies browser demo storage.`}
        confirmLabel="Delete Event"
        destructive
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteEvent(pendingDelete.id);
          toast({ variant: "info", title: "Event deleted (Demo)", description: pendingDelete.title });
        }}
      />
    </motion.div>
  );
}
