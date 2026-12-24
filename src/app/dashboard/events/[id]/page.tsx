"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  BookImage,
  Calendar,
  Edit3,
  ExternalLink,
  HardDrive,
  Heart,
  Images,
  MapPin,
  QrCode,
  ScanFace,
  Settings,
  Trash2,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const TabFallback = () => (
  <Card className="p-6">
    <Skeleton className="h-5 w-48" />
    <Skeleton className="mt-4 h-44 w-full" />
  </Card>
);

// Lazy-load secondary tabs & modal so clicking an event opens Overview immediately
const EventFormDialog = dynamic(
  () => import("@/components/events/event-form-dialog").then((m) => m.EventFormDialog),
  { ssr: false }
);
const EventQrPanel = dynamic(
  () => import("@/components/events/event-qr-panel").then((m) => m.EventQrPanel),
  { loading: TabFallback, ssr: false }
);
const EventStoragePanel = dynamic(
  () => import("@/components/events/event-storage-panel").then((m) => m.EventStoragePanel),
  { loading: TabFallback, ssr: false }
);
const PhotoLibraryBrowser = dynamic(
  () => import("@/components/photos/photo-library-browser").then((m) => m.PhotoLibraryBrowser),
  { loading: TabFallback, ssr: false }
);
const FaceIndexButton = dynamic(
  () => import("@/components/events/face-index-button").then((m) => m.FaceIndexButton),
  { ssr: false }
);
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useToast } from "@/components/providers/toast-provider";
import {
  EVENT_PRIVACY_LABELS,
  type EventLifecycleStatus,
} from "@/lib/events/event-types";
import { MOTION_EASE } from "@/lib/motion";
import { cn, formatNumber } from "@/lib/utils";

type DetailTab = "overview" | "photos" | "guest-gallery" | "qr" | "storage" | "album" | "settings";

const TABS: Array<{ id: DetailTab; label: string; icon: React.ElementType }> = [
  { id: "overview", label: "Overview", icon: Calendar },
  { id: "photos", label: "Photos", icon: Images },
  { id: "guest-gallery", label: "Guest Gallery", icon: Users },
  { id: "qr", label: "QR Access", icon: QrCode },
  { id: "storage", label: "Storage", icon: HardDrive },
  { id: "album", label: "Album Selection", icon: BookImage },
  { id: "settings", label: "Settings", icon: Settings },
];

const STATUS_BADGE: Record<EventLifecycleStatus, "success" | "warning" | "primary" | "danger" | "neutral"> = {
  Ready: "success",
  Processing: "warning",
  Uploading: "primary",
  Draft: "neutral",
  Archived: "neutral",
  Failed: "danger",
};

export default function EventDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    hydrated,
    getEventById,
    photos,
    updateEvent,
    archiveEvent,
    deleteEvent,
    togglePhotoAlbumSelected,
  } = useWorkspace();
  const { toast } = useToast();

  const [tab, setTab] = useState<DetailTab>("overview");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested && TABS.some((t) => t.id === requested)) {
      setTab(requested as DetailTab);
    }
  }, []);

  const event = getEventById(params.id);
  const eventPhotos = useMemo(
    () => (event ? photos.filter((p) => p.eventId === event.id && !p.archived) : []),
    [photos, event]
  );

  if (!hydrated) {
    return <Card className="p-8 text-center text-[13.5px] text-[var(--cs-muted-text)]">Loading event...</Card>;
  }

  if (!event) {
    return (
      <Card className="p-10 text-center">
        <h2 className="text-[18px] font-semibold text-[var(--cs-text)]">Event not found</h2>
        <p className="mt-1 text-[13px] text-[var(--cs-muted-text)]">
          This event may have been deleted from local demo storage.
        </p>
        <Link href="/dashboard/events" className="mt-4 inline-block">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" /> Back to Events
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/dashboard/events"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--cs-muted-text)] hover:text-[var(--cs-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Events
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--cs-text)]">
              {event.title}
            </h2>
            <Badge variant={STATUS_BADGE[event.status]} dot>
              {event.status}
            </Badge>
          </div>
          <p className="flex flex-wrap items-center gap-3 text-[13px] text-[var(--cs-muted-text)]">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {event.clientNames}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {event.venueCity}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> {event.date}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/guest/${event.slug}`}>
            <Button variant="secondary" size="sm">
              <ExternalLink className="h-4 w-4" /> Guest View
            </Button>
          </Link>
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Edit3 className="h-4 w-4" /> Edit
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="overflow-x-auto">
        <div
          role="tablist"
          aria-label="Event detail sections"
          className="inline-flex min-w-max items-center gap-1 rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-1"
        >
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "relative inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] px-3.5 py-2 text-[13px] font-medium transition-colors",
                  active ? "text-[var(--cs-primary)]" : "text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="event-detail-tab-pill"
                    transition={{ duration: 0.2, ease: MOTION_EASE }}
                    className="cs-tint-primary absolute inset-0 rounded-[9px]"
                  />
                ) : null}
                <Icon className="relative z-10 h-4 w-4" strokeWidth={1.85} />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {tab === "overview" ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Card className="overflow-hidden xl:col-span-5">
            <SmartImage
              src={event.coverImage.url}
              alt={event.coverImage.alt}
              source={event.coverImage.source}
              fallbackLabel={event.title}
              aspectClassName="aspect-[16/10]"
            />
            <CardContent className="space-y-3 p-4">
              <p className="text-[13.5px] leading-6 text-[var(--cs-muted-text)]">
                {event.description || "No event description added yet."}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cs-border)] pt-3 text-[12px]">
                <span className="text-[var(--cs-muted-text)]">Slug</span>
                <span className="font-mono font-medium text-[var(--cs-text)]">{event.slug}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <span className="text-[var(--cs-muted-text)]">Privacy Mode</span>
                <Badge variant="primary">{EVENT_PRIVACY_LABELS[event.privacyMode].label}</Badge>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-5 xl:col-span-7">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card className="p-4">
                <p className="text-[12px] text-[var(--cs-muted-text)]">Photos</p>
                <p className="tabular-nums mt-1 text-[22px] font-semibold text-[var(--cs-text)]">
                  {formatNumber(event.photoCount)}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-[12px] text-[var(--cs-muted-text)]">Faces Indexed</p>
                <p className="tabular-nums mt-1 text-[22px] font-semibold text-[var(--cs-text)]">
                  {formatNumber(event.facesIndexed)}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-[12px] text-[var(--cs-muted-text)]">QR Scans</p>
                <p className="tabular-nums mt-1 text-[22px] font-semibold text-[var(--cs-text)]">
                  {formatNumber(event.guestScans)}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-[12px] text-[var(--cs-muted-text)]">Storage</p>
                <p className="tabular-nums mt-1 text-[22px] font-semibold text-[var(--cs-text)]">
                  {event.storageGb} GB
                </p>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Wedding Functions & Sub-Events</CardTitle>
                  <CardDescription>Organized galleries under this single event workspace</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {event.functions.map((fn) => (
                  <div
                    key={fn.id}
                    className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3.5"
                  >
                    <p className="text-[14px] font-semibold text-[var(--cs-text)]">{fn.name}</p>
                    <p className="mt-0.5 text-[12px] text-[var(--cs-muted-text)]">{fn.date}</p>
                    <p className="tabular-nums mt-2 text-[12.5px] font-medium text-[var(--cs-primary)]">
                      {formatNumber(fn.photoCount)} photos (demo)
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === "photos" ? <PhotoLibraryBrowser scopedEventId={event.id} /> : null}

      {tab === "guest-gallery" ? (
        <div className="space-y-5">
          <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3">
              <div className="cs-tint-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]">
                <ScanFace className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-[15.5px] font-semibold text-[var(--cs-text)]">
                  Guest Self-Service Gallery
                </h3>
                <p className="mt-0.5 text-[13px] text-[var(--cs-muted-text)]">
                  {formatNumber(event.facesIndexed)} face(s) indexed across {formatNumber(eventPhotos.length)} loaded photo(s). Run face indexing so guests can match via selfie.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <FaceIndexButton eventId={event.id} photos={eventPhotos} variant="secondary" size="sm" />
              <Link href={`/guest/${event.slug}`}>
                <Button size="sm">
                  <ExternalLink className="h-4 w-4" /> Preview Guest Flow
                </Button>
              </Link>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Public Preview Photos</CardTitle>
              <CardDescription>Only non-hidden, non-archived photos appear in the guest flow</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {eventPhotos
                .filter((p) => !p.hidden)
                .map((p) => (
                  <div key={p.id} className="overflow-hidden rounded-[10px] border border-[var(--cs-border)]">
                    <SmartImage src={p.url} alt={p.alt} source={p.source} aspectClassName="aspect-[4/3]" />
                  </div>
                ))}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === "qr" ? <EventQrPanel event={event} /> : null}

      {tab === "storage" ? <EventStoragePanel event={event} /> : null}

      {tab === "album" ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Album Selection Shortlist</CardTitle>
              <CardDescription>Toggle which demo photos are approved for print proofing</CardDescription>
            </div>
            <Badge variant="success">
              {eventPhotos.filter((p) => p.albumSelected).length} selected
            </Badge>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {eventPhotos.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-[12px] border border-[var(--cs-border)]">
                <SmartImage src={p.url} alt={p.alt} aspectClassName="aspect-[4/3]" />
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium text-[var(--cs-text)]">{p.filename}</p>
                    <p className="text-[11px] text-[var(--cs-muted-text)]">{p.functionName ?? "General"}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={p.albumSelected ? "primary" : "secondary"}
                    onClick={() => togglePhotoAlbumSelected(p.id)}
                  >
                    <Heart className="h-3.5 w-3.5" />
                    {p.albumSelected ? "Added" : "Add"}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {tab === "settings" ? (
        <Card>
          <CardHeader>
            <CardTitle>Event Settings</CardTitle>
            <CardDescription>Manage metadata, privacy mode, archive status, and deletion</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cs-border)] pb-4">
              <div>
                <p className="text-[13.5px] font-semibold text-[var(--cs-text)]">Edit event details</p>
                <p className="text-[12.5px] text-[var(--cs-muted-text)]">
                  Update title, functions, cover image, privacy mode, or lifecycle status.
                </p>
              </div>
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                <Edit3 className="h-4 w-4" /> Edit Event
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cs-border)] pb-4">
              <div>
                <p className="text-[13.5px] font-semibold text-[var(--cs-text)]">
                  {event.archived ? "Restore event" : "Archive event"}
                </p>
                <p className="text-[12.5px] text-[var(--cs-muted-text)]">
                  Archived events are hidden from the default events list.
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  archiveEvent(event.id, !event.archived);
                  toast({
                    variant: "info",
                    title: event.archived ? "Event restored" : "Event archived",
                    description: event.title,
                  });
                }}
              >
                {event.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                {event.archived ? "Restore" : "Archive"}
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[13.5px] font-semibold text-[var(--cs-danger)]">Delete event</p>
                <p className="text-[12.5px] text-[var(--cs-muted-text)]">
                  Removes this event and its demo photo references from local browser storage.
                </p>
              </div>
              <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" /> Delete Event
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <EventFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        editingEvent={event}
        onSubmit={(input) => {
          updateEvent(event.id, input);
          toast({ variant: "success", title: "Event updated (Demo)", description: input.title });
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete event permanently (Demo)?"
        description={`Delete "${event.title}" from local browser demo storage?`}
        confirmLabel="Delete Event"
        destructive
        onConfirm={() => {
          deleteEvent(event.id);
          toast({ variant: "info", title: "Event deleted", description: event.title });
          router.push("/dashboard/events");
        }}
      />
    </div>
  );
}
