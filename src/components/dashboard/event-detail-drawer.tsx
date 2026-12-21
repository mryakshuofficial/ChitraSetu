"use client";

import React from "react";
import Link from "next/link";
import { Calendar, ExternalLink, HardDrive, Images, MapPin, QrCode, ScanFace, Upload, Users } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { useToast } from "@/components/providers/toast-provider";
import type { EventRecord } from "@/lib/demo-data";
import { formatNumber } from "@/lib/utils";

interface EventDetailDrawerProps {
  event: EventRecord | null;
  onClose: () => void;
  onOpenUpload: () => void;
}

const STATUS_BADGE = {
  Ready: "success",
  Indexing: "warning",
  Draft: "neutral",
} as const;

export function EventDetailDrawer({ event, onClose, onOpenUpload }: EventDetailDrawerProps) {
  const { toast } = useToast();

  return (
    <Drawer
      open={Boolean(event)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      side="right"
      title={event?.title ?? "Event Details"}
      description={event ? `${event.category} · ${event.clientName}` : undefined}
      widthClass="w-full max-w-[430px]"
    >
      {event ? (
        <div className="space-y-5 p-5">
          <div className="overflow-hidden rounded-[12px] border border-[var(--cs-border)]">
            <SmartImage
              src={event.coverImage.url}
              alt={event.coverImage.alt}
              source={event.coverImage.source}
              fallbackLabel={event.title}
              aspectClassName="aspect-[16/10]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant={STATUS_BADGE[event.status]} dot>
              {event.status}
            </Badge>
            <span className="text-[11.5px] text-[var(--cs-muted-text)]">
              Demo source: {event.coverImage.source}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3">
              <p className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--cs-muted-text)]">
                <Images className="h-3.5 w-3.5" />
                Photos
              </p>
              <p className="tabular-nums mt-1 text-[20px] font-semibold text-[var(--cs-text)]">
                {formatNumber(event.photos)}
              </p>
            </div>
            <div className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3">
              <p className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--cs-muted-text)]">
                <ScanFace className="h-3.5 w-3.5" />
                Faces Indexed
              </p>
              <p className="tabular-nums mt-1 text-[20px] font-semibold text-[var(--cs-text)]">
                {formatNumber(event.facesIndexed)}
              </p>
            </div>
            <div className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3">
              <p className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--cs-muted-text)]">
                <QrCode className="h-3.5 w-3.5" />
                Guest QR Scans
              </p>
              <p className="tabular-nums mt-1 text-[20px] font-semibold text-[var(--cs-text)]">
                {formatNumber(event.guestScans)}
              </p>
            </div>
            <div className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3">
              <p className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--cs-muted-text)]">
                <HardDrive className="h-3.5 w-3.5" />
                Storage Used
              </p>
              <p className="tabular-nums mt-1 text-[20px] font-semibold text-[var(--cs-text)]">
                {event.storageGb} GB
              </p>
            </div>
          </div>

          <div className="space-y-2.5 rounded-[12px] border border-[var(--cs-border)] p-3.5 text-[13px]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[var(--cs-muted-text)]">
                <Calendar className="h-4 w-4" />
                Event date
              </span>
              <span className="font-medium text-[var(--cs-text)]">{event.date}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[var(--cs-muted-text)]">
                <MapPin className="h-4 w-4" />
                Location
              </span>
              <span className="font-medium text-[var(--cs-text)]">{event.location}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[var(--cs-muted-text)]">
                <Users className="h-4 w-4" />
                Client
              </span>
              <span className="font-medium text-[var(--cs-text)]">{event.clientName}</span>
            </div>
          </div>

          <div className="rounded-[12px] border border-dashed border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-4 text-center">
            <div className="cs-tint-primary mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-[10px]">
              <QrCode className="h-5 w-5" />
            </div>
            <p className="text-[13px] font-semibold text-[var(--cs-text)]">Guest Selfie QR Preview</p>
            <p className="mt-1 text-[12px] leading-4 text-[var(--cs-muted-text)]">
              Real guest QR generation and selfie matching are scheduled for the next prompts.
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <Link href={`/dashboard/events/${event.id}`} onClick={onClose}>
              <Button className="w-full">
                <ExternalLink className="h-4 w-4" />
                Open Full Event Page
              </Button>
            </Link>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  onClose();
                  onOpenUpload();
                }}
              >
                <Upload className="h-4 w-4" />
                Add Demo Photos
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  toast({
                    variant: "info",
                    title: "QR panel available",
                    description: `Open the full event page to download PNG/SVG QR for ${event.title}.`,
                  });
                }}
              >
                <QrCode className="h-4 w-4" />
                QR Access
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
