"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, FileImage, Sparkles, UploadCloud, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/providers/toast-provider";
import { DEMO_EVENTS } from "@/lib/demo-data";
import { MOTION_EASE } from "@/lib/motion";

interface UploadDemoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface QueuedDemoFile {
  id: string;
  name: string;
  sizeMb: string;
  progress: number;
  done: boolean;
}

const DEFAULT_DEMO_BATCH: QueuedDemoFile[] = [
  { id: "df-1", name: "IMG_4821_couple_ritual.jpg", sizeMb: "6.4 MB", progress: 0, done: false },
  { id: "df-2", name: "IMG_4829_floral_mandap.jpg", sizeMb: "7.1 MB", progress: 0, done: false },
  { id: "df-3", name: "IMG_4842_haldi_celebration.jpg", sizeMb: "5.8 MB", progress: 0, done: false },
];

export function UploadDemoDialog({ open, onOpenChange }: UploadDemoDialogProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedEventId, setSelectedEventId] = useState(DEMO_EVENTS[0].id);
  const [files, setFiles] = useState<QueuedDemoFile[]>(DEFAULT_DEMO_BATCH);
  const [uploading, setUploading] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!open) {
      const resetTimer = window.setTimeout(() => {
        setUploading(false);
        setFinished(false);
        setFiles(DEFAULT_DEMO_BATCH);
      }, 220);
      return () => window.clearTimeout(resetTimer);
    }
  }, [open]);

  const handleFilePick = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const added: QueuedDemoFile[] = Array.from(fileList)
      .slice(0, 6)
      .map((file, i) => ({
        id: `local-${Date.now()}-${i}`,
        name: file.name,
        sizeMb: `${Math.max(0.2, file.size / (1024 * 1024)).toFixed(1)} MB`,
        progress: 0,
        done: false,
      }));
    setFiles(added);
    setFinished(false);
  };

  const removeFile = (id: string) => {
    if (uploading) return;
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const startDemoUpload = () => {
    if (files.length === 0 || uploading) return;
    setUploading(true);
    setFinished(false);

    const interval = window.setInterval(() => {
      setFiles((prev) => {
        const next = prev.map((file, idx) => {
          if (file.done) return file;
          const speed = 11 + idx * 3;
          const nextProg = Math.min(100, file.progress + speed);
          return { ...file, progress: nextProg, done: nextProg === 100 };
        });

        if (next.every((f) => f.done)) {
          window.clearInterval(interval);
          window.setTimeout(() => {
            setUploading(false);
            setFinished(true);
            toast({
              variant: "success",
              title: "Demo upload simulated",
              description: `${next.length} file(s) previewed locally. Nothing was uploaded to a server.`,
            });
          }, 180);
        }
        return next;
      });
    }, 180);
  };

  const selectedEvent = DEMO_EVENTS.find((e) => e.id === selectedEventId) ?? DEMO_EVENTS[0];

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Upload Event Photos"
      description="Interactive upload simulation — files never leave your browser."
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--cs-warning)_32%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_9%,transparent)] px-3 py-2 text-[12px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--cs-text)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--cs-warning)]" />
            DEMO SIMULATION
          </span>
          <span className="text-[var(--cs-muted-text)]">Cloud storage connects in a later prompt</span>
        </div>

        <div>
          <label
            htmlFor="demo-upload-event"
            className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
          >
            Target event gallery
          </label>
          <select
            id="demo-upload-event"
            value={selectedEventId}
            disabled={uploading}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 text-[13.5px] text-[var(--cs-text)] focus:border-[var(--cs-primary)] focus:outline-none disabled:opacity-60"
          >
            {DEMO_EVENTS.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.date})
              </option>
            ))}
          </select>
        </div>

        {/* Dropzone */}
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!uploading) handleFilePick(e.dataTransfer.files);
          }}
          className="flex w-full cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-[color-mix(in_srgb,var(--cs-primary)_45%,var(--cs-border))] bg-[var(--cs-surface-muted)] px-4 py-6 text-center transition-colors hover:border-[var(--cs-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <div className="cs-tint-primary mb-2.5 flex h-10 w-10 items-center justify-center rounded-full">
            <UploadCloud className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <p className="text-[13.5px] font-medium text-[var(--cs-text)]">
            Click to choose local images or drag them here
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--cs-muted-text)]">
            Sample files are pre-loaded so you can test the progress animation right away.
          </p>
          <input
            id="demo-upload-files"
            name="demoUploadFiles"
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleFilePick(e.target.files)}
          />
        </button>

        {/* Queue list */}
        <div className="space-y-2.5">
          {files.map((file) => (
            <div
              key={file.id}
              className="rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  {file.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--cs-success)]" />
                  ) : (
                    <FileImage className="h-4 w-4 shrink-0 text-[var(--cs-primary)]" />
                  )}
                  <p className="truncate text-[12.5px] font-medium text-[var(--cs-text)]">{file.name}</p>
                  <Badge variant="neutral" className="hidden sm:inline-flex">
                    {file.sizeMb}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-[11.5px] font-medium text-[var(--cs-muted-text)]">
                    {file.progress}%
                  </span>
                  {!uploading && !file.done ? (
                    <button
                      type="button"
                      onClick={() => removeFile(file.id)}
                      aria-label={`Remove ${file.name}`}
                      className="rounded-[6px] p-0.5 text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--cs-surface-muted)]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${file.progress}%` }}
                  transition={{ duration: 0.2, ease: MOTION_EASE }}
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: file.done ? "var(--cs-success)" : "var(--cs-primary)",
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cs-border)] pt-4">
          <p className="text-[12px] text-[var(--cs-muted-text)]">
            {finished
              ? `Simulated batch complete for ${selectedEvent.title}`
              : `${files.length} item(s) queued for demo preview`}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {finished ? "Done" : "Cancel"}
            </Button>
            {!finished ? (
              <Button onClick={startDemoUpload} loading={uploading} disabled={files.length === 0}>
                {uploading ? "Simulating..." : "Start Demo Upload"}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
