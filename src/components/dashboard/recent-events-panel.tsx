"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Calendar, Images, MapPin } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/ui/smart-image";
import type { EventRecord } from "@/lib/demo-data";
import { MOTION_EASE, staggerItem } from "@/lib/motion";
import { formatNumber } from "@/lib/utils";

interface RecentEventsPanelProps {
  events: EventRecord[];
  onSelectEvent: (event: EventRecord) => void;
}

const STATUS_BADGE_VARIANT = {
  Ready: "success",
  Indexing: "warning",
  Draft: "neutral",
} as const;

export function RecentEventsPanel({ events, onSelectEvent }: RecentEventsPanelProps) {
  const featured = events.slice(0, 3);

  return (
    <motion.div variants={staggerItem} className="h-full">
      <Card className="flex h-full flex-col">
        <CardHeader>
          <div>
            <CardTitle>Recent Events</CardTitle>
            <CardDescription>Latest event galleries from your studio workspace</CardDescription>
          </div>
          <Link
            href="/dashboard/events"
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--cs-primary)] transition-opacity hover:opacity-80"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </Link>
        </CardHeader>
        <CardContent className="grid flex-1 grid-cols-1 gap-3.5 pt-1 sm:grid-cols-3">
          {featured.map((event) => (
            <motion.button
              key={event.id}
              type="button"
              onClick={() => onSelectEvent(event)}
              whileHover={{ y: -2, transition: { duration: 0.18, ease: MOTION_EASE } }}
              whileTap={{ scale: 0.985 }}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface)] text-left transition-colors hover:border-[color-mix(in_srgb,var(--cs-primary)_45%,var(--cs-border))]"
            >
              <div className="relative">
                <SmartImage
                  src={event.coverImage.url}
                  alt={event.coverImage.alt}
                  source={event.coverImage.source}
                  fallbackLabel={event.title}
                  aspectClassName="aspect-[16/10]"
                  imgClassName="group-hover:scale-[1.04]"
                />
                <div className="absolute top-2.5 right-2.5 rounded-full border border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_92%,transparent)] shadow-sm backdrop-blur-sm">
                  <Badge variant={STATUS_BADGE_VARIANT[event.status]} dot>
                    {event.status}
                  </Badge>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <h3 className="line-clamp-1 text-[13.5px] font-semibold text-[var(--cs-text)] group-hover:text-[var(--cs-primary)]">
                    {event.title}
                  </h3>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-[var(--cs-muted-text)]">
                    <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.85} />
                    <span className="truncate">{event.location}</span>
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--cs-border)] pt-2.5 text-[11.5px] text-[var(--cs-muted-text)]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" strokeWidth={1.85} />
                    {event.date.replace(" 2027", "")}
                  </span>
                  <span className="tabular-nums inline-flex items-center gap-1 font-medium text-[var(--cs-text)]">
                    <Images className="h-3 w-3 text-[var(--cs-muted-text)]" strokeWidth={1.85} />
                    {formatNumber(event.photos)}
                  </span>
                </div>
              </div>
            </motion.button>
          ))}
        </CardContent>
      </Card>
    </motion.div>
  );
}
