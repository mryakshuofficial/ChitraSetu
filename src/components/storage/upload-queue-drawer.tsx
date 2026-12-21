"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  CopyCheck,
  FileImage,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { formatBytes } from "@/lib/storage/storage-adapters";
import { MOTION_EASE } from "@/lib/motion";

const STATUS_BADGE = {
  queued: "neutral",
  uploading: "primary",
  paused: "warning",
  completed: "success",
  failed: "danger",
  cancelled: "neutral",
  unsupported: "danger",
} as const;

export function UploadQueueDrawer() {
  const {
    uploadQueue,
    uploadQueueOpen,
    setUploadQueueOpen,
    startQueueItem,
    pauseQueueItem,
    resumeQueueItem,
    cancelQueueItem,
    retryQueueItem,
    removeQueueItem,
    startAllQueued,
    clearCompletedQueue,
    events,
  } = useWorkspace();

  const pendingCount = uploadQueue.filter(
    (i) => i.supported && (i.status === "queued" || i.status === "paused")
  ).length;
  const doneCount = uploadQueue.filter((i) => i.status === "completed").length;

  return (
    <Drawer
      open={uploadQueueOpen}
      onOpenChange={setUploadQueueOpen}
      side="right"
      title="Local Upload Queue"
      description={`${uploadQueue.length} item(s) · ${doneCount} previewed locally`}
      widthClass="w-full max-w-[460px]"
    >
      <div className="flex h-full flex-col">
        <div className="space-y-3 border-b border-[var(--cs-border)] p-4">
          <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--cs-warning)_32%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_9%,transparent)] px-3 py-2 text-[12px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--cs-text)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--cs-warning)]" />
              DEMO / Local Preview
            </span>
            <span className="text-[var(--cs-muted-text)]">No server upload</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={startAllQueued} disabled={pendingCount === 0}>
              <Play className="h-3.5 w-3.5" />
              Start All ({pendingCount})
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={clearCompletedQueue}
              disabled={uploadQueue.every((i) => i.status !== "completed" && i.status !== "cancelled")}
            >
              Clear Finished
            </Button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {uploadQueue.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-6 py-12 text-center">
              <div className="cs-tint-primary mb-3 flex h-11 w-11 items-center justify-center rounded-full">
                <FileImage className="h-5 w-5" />
              </div>
              <p className="text-[14px] font-semibold text-[var(--cs-text)]">Queue is empty</p>
              <p className="mt-1 text-[12.5px] text-[var(--cs-muted-text)]">
                Select files or a local folder from Photo Library or Storage Sources to preview
                progress, pause/resume, and duplicate detection.
              </p>
            </div>
          ) : (
            uploadQueue.map((item) => {
              const evTitle = events.find((e) => e.id === item.eventId)?.title ?? "Event";
              return (
                <div
                  key={item.id}
                  className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-14 shrink-0 overflow-hidden rounded-[8px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)]">
                      {item.previewUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.previewUrl}
                          alt={`Local preview for ${item.fileName}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--cs-muted-text)]">
                          {item.status === "unsupported" ? (
                            <AlertCircle className="h-5 w-5 text-[var(--cs-danger)]" />
                          ) : (
                            <FileImage className="h-5 w-5" />
                          )}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-[12.5px] font-semibold text-[var(--cs-text)]">
                          {item.fileName}
                        </p>
                        <Badge variant={STATUS_BADGE[item.status]} className="shrink-0 capitalize">
                          {item.status}
                        </Badge>
                      </div>
                      <p className="tabular-nums mt-0.5 truncate text-[11.5px] text-[var(--cs-muted-text)]">
                        {formatBytes(item.fileSizeBytes)} · {item.extension.toUpperCase() || "FILE"}
                        {item.width && item.height ? ` · ${item.width}×${item.height}` : ""} · {evTitle}
                      </p>

                      {item.isDuplicate ? (
                        <p className="mt-1 inline-flex items-center gap-1 rounded-[6px] bg-[color-mix(in_srgb,var(--cs-warning)_12%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[var(--cs-warning)]">
                          <CopyCheck className="h-3 w-3" />
                          Possible exact duplicate: {item.duplicateReason}
                        </p>
                      ) : null}

                      {item.errorMessage ? (
                        <p className="mt-1 text-[11.5px] leading-4 text-[var(--cs-danger)]">
                          {item.errorMessage}
                        </p>
                      ) : null}

                      {item.supported ? (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--cs-surface-muted)]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${item.progress}%` }}
                              transition={{ duration: 0.2, ease: MOTION_EASE }}
                              className="h-full rounded-full"
                              style={{
                                backgroundColor:
                                  item.status === "completed"
                                    ? "var(--cs-success)"
                                    : item.status === "paused"
                                      ? "var(--cs-warning)"
                                      : item.status === "cancelled" || item.status === "failed"
                                        ? "var(--cs-danger)"
                                        : "var(--cs-primary)",
                              }}
                            />
                          </div>
                          <span className="tabular-nums w-9 text-right text-[11px] font-medium text-[var(--cs-muted-text)]">
                            {item.progress}%
                          </span>
                        </div>
                      ) : null}

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {item.status === "queued" && item.supported ? (
                          <button
                            type="button"
                            onClick={() => startQueueItem(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] border border-[var(--cs-border)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--cs-primary)] hover:bg-[var(--cs-surface-muted)]"
                          >
                            <Play className="h-3 w-3" /> Start
                          </button>
                        ) : null}
                        {item.status === "uploading" ? (
                          <button
                            type="button"
                            onClick={() => pauseQueueItem(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] border border-[var(--cs-border)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--cs-warning)] hover:bg-[var(--cs-surface-muted)]"
                          >
                            <Pause className="h-3 w-3" /> Pause
                          </button>
                        ) : null}
                        {item.status === "paused" ? (
                          <button
                            type="button"
                            onClick={() => resumeQueueItem(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] border border-[var(--cs-border)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--cs-primary)] hover:bg-[var(--cs-surface-muted)]"
                          >
                            <Play className="h-3 w-3" /> Resume
                          </button>
                        ) : null}
                        {item.status === "uploading" || item.status === "paused" || item.status === "queued" ? (
                          <button
                            type="button"
                            onClick={() => cancelQueueItem(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] border border-[var(--cs-border)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--cs-muted-text)] hover:text-[var(--cs-danger)]"
                          >
                            <XCircle className="h-3 w-3" /> Cancel
                          </button>
                        ) : null}
                        {(item.status === "cancelled" || item.status === "failed") && item.supported ? (
                          <button
                            type="button"
                            onClick={() => retryQueueItem(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] border border-[var(--cs-border)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--cs-primary)] hover:bg-[var(--cs-surface-muted)]"
                          >
                            <RotateCcw className="h-3 w-3" /> Retry
                          </button>
                        ) : null}
                        {item.status === "completed" ? (
                          <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--cs-success)]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Added to local preview
                          </span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => removeQueueItem(item.id)}
                          aria-label={`Remove ${item.fileName}`}
                          className="ml-auto inline-flex cursor-pointer items-center rounded-[7px] p-1 text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Drawer>
  );
}
