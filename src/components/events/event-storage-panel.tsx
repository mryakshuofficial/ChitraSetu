"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Cloud,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/providers/toast-provider";
import type { StudioEvent } from "@/lib/events/event-types";
import type { DbStorageProvider } from "@/lib/supabase/database.types";
import { isGoogleOAuthConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import { formatBytes } from "@/lib/storage/storage-adapters";
import { cn } from "@/lib/utils";

interface EventStoragePanelProps {
  event: StudioEvent;
}

interface DriveFolder {
  id: string;
  name: string;
}

interface DriveScanFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
}

const OPTIONS: Array<{
  id: DbStorageProvider;
  label: string;
  desc: string;
  icon: React.ElementType;
  configured: boolean;
}> = [
  {
    id: "supabase-managed",
    label: "Supabase Managed Storage",
    desc: "Private bucket with strict per-event prefix isolation and short-lived signed URLs.",
    icon: ShieldCheck,
    configured: isSupabaseConfigured(),
  },
  {
    id: "google-drive",
    label: "Google Drive",
    desc: "Connect a Google account and assign an independent folder strictly for this event.",
    icon: Cloud,
    configured: isGoogleOAuthConfigured(),
  },
  {
    id: "s3-compatible",
    label: "S3-Compatible Bucket",
    desc: "AWS S3, Cloudflare R2, Backblaze B2, or MinIO with event-scoped prefix.",
    icon: HardDrive,
    configured: false,
  },
  {
    id: "custom-server",
    label: "Custom HTTPS Server",
    desc: "Signed upload endpoint with independent credentials.",
    icon: Server,
    configured: false,
  },
  {
    id: "local-folder",
    label: "Local Folder Selection",
    desc: "User-selected browser folder via File System Access API.",
    icon: FolderOpen,
    configured: true,
  },
];

export function EventStoragePanel({ event }: EventStoragePanelProps) {
  const { toast } = useToast();
  const supabaseReady = isSupabaseConfigured();
  const googleConfigured = isGoogleOAuthConfigured();

  const [selected, setSelected] = useState<DbStorageProvider>("google-drive");
  const [saving, setSaving] = useState(false);

  // Google Drive step-by-step workflow state
  const [driveLoading, setDriveLoading] = useState(false);
  const [folders, setFolders] = useState<DriveFolder[]>([]);
  const [newFolderName, setNewFolderName] = useState(event.title);
  const [assignedFolder, setAssignedFolder] = useState<DriveFolder | null>(null);
  const [scanResult, setScanResult] = useState<{ fileCount: number; totalBytes: number; files: DriveScanFile[] } | null>(null);

  const safePrefix = `studio/{studio_id}/event/${event.id}`;

  const connectGoogleAccount = async () => {
    setDriveLoading(true);
    try {
      const res = await fetch(`/api/storage/google-drive/connect?eventId=${encodeURIComponent(event.id)}`);
      const json = await res.json();
      if (!res.ok) {
        toast({ variant: "warning", title: "Google Drive not ready", description: json.error });
        return;
      }
      window.location.href = json.authUrl;
    } finally {
      setDriveLoading(false);
    }
  };

  const loadDriveFolders = async () => {
    setDriveLoading(true);
    try {
      const res = await fetch(`/api/storage/google-drive/folders?eventId=${encodeURIComponent(event.id)}`);
      const json = await res.json();
      if (!res.ok) {
        toast({ variant: "warning", title: "Could not load folders", description: json.error });
        return;
      }
      setFolders(json.folders ?? []);
    } finally {
      setDriveLoading(false);
    }
  };

  const selectOrCreateFolder = async (payload: { action: "select"; folderId: string } | { action: "create"; folderName: string }) => {
    setDriveLoading(true);
    try {
      const res = await fetch("/api/storage/google-drive/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id, ...payload }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ variant: "error", title: "Folder assignment failed", description: json.error });
        return;
      }
      setAssignedFolder(json.folder);
      toast({ variant: "success", title: "Event folder verified", description: `Assigned to "${json.folder.name}".` });
    } finally {
      setDriveLoading(false);
    }
  };

  const scanDriveFolder = async () => {
    setDriveLoading(true);
    try {
      const res = await fetch("/api/storage/google-drive/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ variant: "error", title: "Scan failed", description: json.error });
        return;
      }
      setScanResult({ fileCount: json.fileCount, totalBytes: json.totalBytes, files: json.files ?? [] });
      toast({ variant: "success", title: "Folder scanned", description: `Found ${json.fileCount} supported image(s).` });
    } finally {
      setDriveLoading(false);
    }
  };

  const importDrivePhotos = async (mode: "link" | "copy") => {
    if (!scanResult || scanResult.files.length === 0) return;
    setDriveLoading(true);
    try {
      const res = await fetch("/api/storage/google-drive/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id, mode, files: scanResult.files }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ variant: "error", title: "Import failed", description: json.error });
        return;
      }
      toast({
        variant: "success",
        title: `Imported ${json.importedCount} photo(s)`,
        description: mode === "link" ? "Linked from Google Drive." : "Queued for managed storage copy.",
      });
    } finally {
      setDriveLoading(false);
    }
  };

  const disconnectDrive = async () => {
    setDriveLoading(true);
    try {
      const res = await fetch("/api/storage/google-drive/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id }),
      });
      if (res.ok) {
        setAssignedFolder(null);
        setScanResult(null);
        setFolders([]);
        toast({ variant: "info", title: "Google Drive disconnected for this event" });
      }
    } finally {
      setDriveLoading(false);
    }
  };

  const saveAssignment = async () => {
    if (!supabaseReady) {
      toast({ variant: "warning", title: "Supabase not configured", description: "Configure Supabase credentials to persist storage assignments." });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/events/${event.id}/storage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: selected, explicitConnectionReuse: false }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ variant: "error", title: "Assignment failed", description: json.error });
        return;
      }
      toast({ variant: "success", title: "Event storage updated", description: `Prefix: ${json.objectPrefix}` });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="cs-tint-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]">
              <Lock className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-[var(--cs-text)]">Isolated Storage Boundary</p>
              <p className="mt-0.5 font-mono text-[12px] text-[var(--cs-muted-text)]">
                {safePrefix}/&#123;originals|previews|thumbnails|exports&#125;/
              </p>
            </div>
          </div>
          <Badge variant={supabaseReady ? "success" : "warning"} dot>
            {supabaseReady ? "DB Enforced" : "Setup Required"}
          </Badge>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelected(opt.id)}
              className={cn(
                "cursor-pointer rounded-[14px] border p-4 text-left transition-all",
                active
                  ? "border-[var(--cs-primary)] bg-[color-mix(in_srgb,var(--cs-primary)_7%,var(--cs-surface))]"
                  : "border-[var(--cs-border)] bg-[var(--cs-surface)] hover:border-[color-mix(in_srgb,var(--cs-primary)_40%,var(--cs-border))]"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="cs-tint-primary flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-[9px]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-[13.5px] font-semibold text-[var(--cs-text)]">{opt.label}</p>
                </div>
                <Badge variant={opt.configured ? "success" : "warning"}>
                  {opt.configured ? "Available" : "Not Configured"}
                </Badge>
              </div>
              <p className="mt-2 text-[12px] leading-5 text-[var(--cs-muted-text)]">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Real Event-Wise Google Drive Workflow */}
      {selected === "google-drive" ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Connect Google Drive for this Event</CardTitle>
              <CardDescription>
                Every event requires its own verified folder assignment. Files are never mixed between events.
              </CardDescription>
            </div>
            <Badge variant={googleConfigured ? "primary" : "warning"} dot>
              {googleConfigured ? "OAuth Ready" : "Not Configured"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void connectGoogleAccount()} loading={driveLoading}>
                <Cloud className="h-4 w-4" /> Connect Google Account
              </Button>
              <Button variant="secondary" onClick={() => void loadDriveFolders()} disabled={driveLoading}>
                <RefreshCw className="h-4 w-4" /> Browse Drive Folders
              </Button>
              {assignedFolder ? (
                <Button variant="ghost" className="text-[var(--cs-danger)]" onClick={() => void disconnectDrive()}>
                  <Unplug className="h-4 w-4" /> Disconnect
                </Button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <Input
                  id="gdrive-new-folder"
                  name="gdriveNewFolder"
                  placeholder="Create dedicated event folder (e.g. Aarav-Priya-Wedding)"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                />
              </div>
              <div className="sm:col-span-4">
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled={driveLoading || newFolderName.trim().length < 2}
                  onClick={() => void selectOrCreateFolder({ action: "create", folderName: newFolderName.trim() })}
                >
                  <FolderPlus className="h-4 w-4" /> Create &amp; Assign Folder
                </Button>
              </div>
            </div>

            {folders.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[12.5px] font-medium text-[var(--cs-text)]">Select an existing folder:</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {folders.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => void selectOrCreateFolder({ action: "select", folderId: folder.id })}
                      className="flex cursor-pointer items-center justify-between rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-3 py-2 text-left text-[12.5px] hover:border-[var(--cs-primary)]"
                    >
                      <span className="truncate font-medium text-[var(--cs-text)]">{folder.name}</span>
                      <span className="text-[11px] text-[var(--cs-primary)]">Assign</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {assignedFolder ? (
              <div className="space-y-3 rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-[var(--cs-text)]">
                    Assigned folder: {assignedFolder.name}
                  </p>
                  <Button size="sm" variant="secondary" onClick={() => void scanDriveFolder()} loading={driveLoading}>
                    Scan Photos
                  </Button>
                </div>

                {scanResult ? (
                  <div className="space-y-2">
                    <p className="text-[12.5px] text-[var(--cs-muted-text)]">
                      {scanResult.fileCount} supported image(s) found ({formatBytes(scanResult.totalBytes)}).
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => void importDrivePhotos("link")} disabled={scanResult.fileCount === 0}>
                        Link Existing Files
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => void importDrivePhotos("copy")} disabled={scanResult.fileCount === 0}>
                        Import / Copy to Managed Storage
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Change Destination Safety</CardTitle>
            <CardDescription>
              Changing an event&apos;s storage provider never silently migrates files or shares credentials between events.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-0">
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--cs-muted-text)]">
            <AlertTriangle className="h-4 w-4 text-[var(--cs-warning)]" />
            Previous uploads stay intact until explicitly transferred.
          </span>
          <Button onClick={() => void saveAssignment()} loading={saving}>
            Save Event Storage Assignment
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
