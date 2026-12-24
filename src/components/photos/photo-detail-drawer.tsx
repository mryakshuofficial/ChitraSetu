"use client";

import React from "react";
import {
  Archive,
  BookImage,
  Calendar,
  CopyCheck,
  EyeOff,
  FileImage,
  HardDrive,
  Heart,
  Trash2,
} from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import type { PhotoItem } from "@/lib/events/event-types";
import { formatBytes } from "@/lib/storage/storage-adapters";

interface PhotoDetailDrawerProps {
  photo: PhotoItem | null;
  eventTitle?: string;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleAlbumSelected: (id: string) => void;
  onDeleteRequest: (id: string) => void;
}

export function PhotoDetailDrawer({
  photo,
  eventTitle,
  onClose,
  onToggleFavorite,
  onToggleAlbumSelected,
  onDeleteRequest,
}: PhotoDetailDrawerProps) {
  return (
    <Drawer
      open={Boolean(photo)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      side="right"
      title={photo?.filename ?? "Photo Details"}
      description={eventTitle ?? "Event Photo"}
      widthClass="w-full max-w-[440px]"
    >
      {photo ? (
        <div className="space-y-4 p-5">
          <div className="overflow-hidden rounded-[12px] border border-[var(--cs-border)]">
            <SmartImage
              src={photo.url}
              alt={photo.alt}
              source={photo.source}
              fallbackLabel={photo.filename}
              aspectClassName="aspect-[4/3]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={photo.uploadState === "ready" ? "success" : "warning"} dot className="capitalize">
              {photo.uploadState}
            </Badge>
            {photo.functionName ? <Badge variant="primary">{photo.functionName}</Badge> : null}
            {photo.albumSelected ? (
              <Badge variant="success">
                <BookImage className="h-3 w-3" /> In Album
              </Badge>
            ) : null}
            {photo.hidden ? (
              <Badge variant="neutral">
                <EyeOff className="h-3 w-3" /> Hidden
              </Badge>
            ) : null}
            {photo.archived ? (
              <Badge variant="neutral">
                <Archive className="h-3 w-3" /> Archived
              </Badge>
            ) : null}
            {photo.isDuplicate ? (
              <Badge variant="warning">
                <CopyCheck className="h-3 w-3" /> Duplicate Check Flag
              </Badge>
            ) : null}
          </div>

          <div className="space-y-2.5 rounded-[12px] border border-[var(--cs-border)] p-3.5 text-[12.5px]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[var(--cs-muted-text)]">
                <FileImage className="h-3.5 w-3.5" /> File type
              </span>
              <span className="font-medium text-[var(--cs-text)]">{photo.fileType}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[var(--cs-muted-text)]">
                <HardDrive className="h-3.5 w-3.5" /> Size
              </span>
              <span className="tabular-nums font-medium text-[var(--cs-text)]">
                {formatBytes(photo.fileSizeBytes)}
              </span>
            </div>
            {photo.width && photo.height ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--cs-muted-text)]">Dimensions</span>
                <span className="tabular-nums font-medium text-[var(--cs-text)]">
                  {photo.width} × {photo.height} px
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[var(--cs-muted-text)]">
                <Calendar className="h-3.5 w-3.5" /> Added
              </span>
              <span className="tabular-nums font-medium text-[var(--cs-text)]">
                {new Date(photo.capturedAt).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--cs-muted-text)]">Source</span>
              <span className="truncate font-medium text-[var(--cs-text)]">{photo.source}</span>
            </div>
            {photo.sha256Short ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--cs-muted-text)]">SHA-256 (short)</span>
                <span className="font-mono text-[11.5px] font-medium text-[var(--cs-text)]">
                  {photo.sha256Short}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--cs-muted-text)]">Face index</span>
              <span className="font-medium text-[var(--cs-text)]">
                {photo.faceIndexedAt
                  ? `${photo.facesDetected ?? 0} face(s) indexed`
                  : "Not scanned yet"}
              </span>
            </div>
          </div>

          <p className="text-[12px] text-[var(--cs-muted-text)]">
            {photo.isLocalEphemeral
              ? "Local browser preview — original file stays untouched on your device."
              : "Stored in isolated per-event storage with short-lived signed access URLs."}
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button
              variant={photo.favorite ? "primary" : "secondary"}
              size="sm"
              onClick={() => onToggleFavorite(photo.id)}
            >
              <Heart className="h-3.5 w-3.5" />
              {photo.favorite ? "Favorited" : "Favorite"}
            </Button>
            <Button
              variant={photo.albumSelected ? "primary" : "secondary"}
              size="sm"
              onClick={() => onToggleAlbumSelected(photo.id)}
            >
              <BookImage className="h-3.5 w-3.5" />
              {photo.albumSelected ? "In Album" : "Add to Album"}
            </Button>
          </div>

          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            onClick={() => {
              onDeleteRequest(photo.id);
              onClose();
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Photo
          </Button>
        </div>
      ) : null}
    </Drawer>
  );
}
