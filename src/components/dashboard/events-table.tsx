"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpDown, ExternalLink, Search, SearchX } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import type { EventCategory, EventRecord, EventStatus } from "@/lib/demo-data";
import { staggerItem } from "@/lib/motion";
import { cn, formatNumber } from "@/lib/utils";

interface EventsTableProps {
  events: EventRecord[];
  externalQuery?: string;
  onSelectEvent: (event: EventRecord) => void;
  title?: string;
  description?: string;
}

const STATUS_BADGE_VARIANT: Record<EventStatus, "success" | "warning" | "neutral"> = {
  Ready: "success",
  Indexing: "warning",
  Draft: "neutral",
};

const STATUS_OPTIONS: Array<"All" | EventStatus> = ["All", "Ready", "Indexing", "Draft"];
const CATEGORY_OPTIONS: Array<"All" | EventCategory> = [
  "All",
  "Wedding",
  "Haldi & Mehendi",
  "Pre-Wedding",
  "Reception",
  "Corporate",
];

type SortKey = "photos" | "guestScans" | "title";

export function EventsTable({
  events,
  externalQuery = "",
  onSelectEvent,
  title = "All Recent Events",
  description = "Search, filter, and inspect demo event galleries",
}: EventsTableProps) {
  const [localSearch, setLocalSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | EventStatus>("All");
  const [categoryFilter, setCategoryFilter] = useState<"All" | EventCategory>("All");
  const [sortKey, setSortKey] = useState<SortKey>("photos");
  const [sortAsc, setSortAsc] = useState(false);

  const combinedQuery = (localSearch || externalQuery).trim().toLowerCase();

  const filtered = useMemo(() => {
    const result = events.filter((ev) => {
      if (statusFilter !== "All" && ev.status !== statusFilter) return false;
      if (categoryFilter !== "All" && ev.category !== categoryFilter) return false;
      if (combinedQuery) {
        const hay = `${ev.title} ${ev.clientName} ${ev.location} ${ev.category} ${ev.status}`.toLowerCase();
        if (!hay.includes(combinedQuery)) return false;
      }
      return true;
    });

    return [...result].sort((a, b) => {
      let diff = 0;
      if (sortKey === "title") {
        diff = a.title.localeCompare(b.title);
      } else {
        diff = a[sortKey] - b[sortKey];
      }
      return sortAsc ? diff : -diff;
    });
  }, [events, statusFilter, categoryFilter, combinedQuery, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === "title");
    }
  };

  const resetFilters = () => {
    setLocalSearch("");
    setStatusFilter("All");
    setCategoryFilter("All");
  };

  return (
    <motion.div variants={staggerItem}>
      <Card>
        <CardHeader className="flex-col gap-3.5 sm:flex-row sm:items-center">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Inline table search */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cs-muted-text)]"
                strokeWidth={1.9}
              />
              <input
                id="events-table-search"
                name="eventsTableSearch"
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Filter table..."
                aria-label="Filter events table"
                className="h-8.5 w-[170px] rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] pr-3 pl-8 text-[12.5px] text-[var(--cs-text)] placeholder:text-[var(--cs-muted-text)] focus:border-[var(--cs-primary)] focus:bg-[var(--cs-surface)] focus:outline-none sm:w-[190px]"
              />
            </div>

            {/* Category dropdown */}
            <select
              id="events-table-category"
              name="eventsTableCategory"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as "All" | EventCategory)}
              aria-label="Filter by event category"
              className="h-8.5 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)] focus:border-[var(--cs-primary)] focus:outline-none"
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "All" ? "All Categories" : cat}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>

        {/* Status chip filter row */}
        <div className="flex flex-wrap items-center gap-1.5 px-5 pb-3">
          {STATUS_OPTIONS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-[12px] font-medium transition-colors",
                  active
                    ? "border-[var(--cs-primary)] bg-[color-mix(in_srgb,var(--cs-primary)_11%,transparent)] text-[var(--cs-primary)]"
                    : "border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
                )}
              >
                {status}
              </button>
            );
          })}
          <span className="tabular-nums ml-auto text-[12px] text-[var(--cs-muted-text)]">
            Showing {filtered.length} of {events.length}
          </span>
        </div>

        <CardContent className="px-0 pt-0 pb-1">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="cs-tint-muted mb-3 flex h-11 w-11 items-center justify-center rounded-full">
                <SearchX className="h-5 w-5" strokeWidth={1.8} />
              </div>
              <p className="text-[14px] font-semibold text-[var(--cs-text)]">No matching events</p>
              <p className="mt-1 max-w-[320px] text-[12.5px] text-[var(--cs-muted-text)]">
                Try adjusting your search query or clearing the status and category filters.
              </p>
              <Button variant="secondary" size="sm" onClick={resetFilters} className="mt-4">
                Clear filters
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-[var(--cs-border)] bg-[var(--cs-surface-muted)] text-[11.5px] font-medium uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                    <th className="whitespace-nowrap py-2.5 pr-3 pl-5">
                      <button
                        type="button"
                        onClick={() => toggleSort("title")}
                        className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[var(--cs-text)]"
                      >
                        Event
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="whitespace-nowrap px-3 py-2.5">Category</th>
                    <th className="whitespace-nowrap px-3 py-2.5">Event Date</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("photos")}
                        className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[var(--cs-text)]"
                      >
                        Photos
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("guestScans")}
                        className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[var(--cs-text)]"
                      >
                        QR Scans
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="whitespace-nowrap px-3 py-2.5">Status</th>
                    <th className="whitespace-nowrap py-2.5 pr-5 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cs-border)]">
                  {filtered.map((event) => (
                    <tr
                      key={event.id}
                      onClick={() => onSelectEvent(event)}
                      className="cursor-pointer text-[13px] transition-colors hover:bg-[var(--cs-surface-muted)]"
                    >
                      <td className="py-3 pr-3 pl-5">
                        <div className="flex items-center gap-3">
                          <div className="w-12 shrink-0 overflow-hidden rounded-[8px] border border-[var(--cs-border)]">
                            <SmartImage
                              src={event.coverImage.url}
                              alt={event.coverImage.alt}
                              source={event.coverImage.source}
                              fallbackLabel={event.title}
                              aspectClassName="aspect-[3/2]"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--cs-text)]">{event.title}</p>
                            <p className="truncate text-[12px] text-[var(--cs-muted-text)]">
                              {event.location}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[var(--cs-muted-text)]">{event.category}</td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-3 text-[var(--cs-muted-text)]">
                        {event.date}
                      </td>
                      <td className="tabular-nums px-3 py-3 text-right font-medium text-[var(--cs-text)]">
                        {formatNumber(event.photos)}
                      </td>
                      <td className="tabular-nums px-3 py-3 text-right text-[var(--cs-muted-text)]">
                        {formatNumber(event.guestScans)}
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant={STATUS_BADGE_VARIANT[event.status]} dot>
                          {event.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectEvent(event);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-2.5 py-1 text-[12px] font-medium text-[var(--cs-primary)] transition-colors hover:bg-[color-mix(in_srgb,var(--cs-primary)_10%,transparent)]"
                        >
                          Inspect
                          <ExternalLink className="h-3 w-3" />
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
  );
}
