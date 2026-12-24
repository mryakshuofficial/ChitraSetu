"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { UploadCloud } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useToast } from "@/components/providers/toast-provider";

interface UploadDemoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadDemoDialog({ open, onOpenChange }: UploadDemoDialogProps) {
  const { events, enqueueLocalFiles, setUploadQueueOpen } = useWorkspace();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedEventId, setSelectedEventId] = useState<string>("");

  const activeEventId = selectedEventId || events[0]?.id || "";

  const handleFiles = async (list: FileList | null) => {
    if (!list || list.length === 0 || !activeEventId) return;
    const res = await enqueueLocalFiles({
      files: Array.from(list),
      eventId: activeEventId,
      sourceKind: "file-picker",
    });
    onOpenChange(false);
    setUploadQueueOpen(true);
    toast({
      variant: res.unsupported > 0 ? "warning" : "info",
      title: `Queued ${res.added} image(s)`,
      description: `${res.unsupported} unsupported/RAW skipped.`,
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Upload Event Photos"
      description="Files upload securely through server-authorized signed URLs to the event's isolated storage."
    >
      {events.length === 0 ? (
        <div className="space-y-4 py-4 text-center">
          <p className="text-[13.5px] text-[var(--cs-muted-text)]">
            Create an event first before uploading photos.
          </p>
          <Link href="/dashboard/events" onClick={() => onOpenChange(false)}>
            <Button>Go to Events</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label htmlFor="upload-target-event" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Target event
            </label>
            <select
              id="upload-target-event"
              name="uploadTargetEvent"
              value={activeEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="h-10 w-full cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 text-[13.5px] text-[var(--cs-text)]"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-4 py-8 text-center hover:border-[var(--cs-primary)]"
          >
            <div className="cs-tint-primary mb-2.5 flex h-10 w-10 items-center justify-center rounded-full">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="text-[13.5px] font-medium text-[var(--cs-text)]">Choose JPG, PNG, WebP, or TIFF files</p>
            <input
              id="upload-dialog-files"
              name="uploadDialogFiles"
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/tiff"
              multiple
              className="hidden"
              onChange={(e) => void handleFiles(e.target.files)}
            />
          </button>
        </div>
      )}
    </Dialog>
  );
}
