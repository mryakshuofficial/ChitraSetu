"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Cloud,
  FolderOpen,
  HardDrive,
  Info,
  Network,
  Server,
  Sparkles,
  Unplug,
  Usb,
  CheckCircle2,
  Database,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useToast } from "@/components/providers/toast-provider";
import {
  checkSupportedImageFile,
  formatBytes,
  pickLocalDirectoryWithFsApi,
  STORAGE_PROVIDERS,
  supportsFileSystemAccessApi,
} from "@/lib/storage/storage-adapters";
import type { StorageConnectionStatus, StorageProvider, StorageProviderId } from "@/lib/storage/storage-types";
import { staggerItem } from "@/lib/motion";

const PROVIDER_ICON: Record<StorageProviderId, React.ElementType> = {
  "google-drive": Cloud,
  "local-folder": FolderOpen,
  "external-drive": Usb,
  nas: Network,
  s3: Database,
  "custom-server": Server,
  "future-cloud": HardDrive,
};

const STATUS_BADGE: Record<
  StorageConnectionStatus,
  { variant: "success" | "warning" | "primary" | "danger" | "neutral"; label: string }
> = {
  connected: { variant: "success", label: "Folder Granted (Local)" },
  "permission-required": { variant: "primary", label: "Ready for Selection" },
  "not-configured": { variant: "warning", label: "Not Configured" },
  disconnected: { variant: "neutral", label: "Disconnected" },
  "manual-setup": { variant: "neutral", label: "Manual Setup Required" },
};

export function StorageSourcesManager() {
  const {
    events,
    storageConnections,
    updateStorageConnection,
    disconnectStorage,
    enqueueLocalFiles,
    setUploadQueueOpen,
  } = useWorkspace();
  const { toast } = useToast();

  const fallbackFolderInputRef = useRef<HTMLInputElement>(null);
  const [activeFolderProvider, setActiveFolderProvider] = useState<"local-folder" | "external-drive">("local-folder");
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? "evt-01");
  const [setupModalProvider, setSetupModalProvider] = useState<StorageProvider | null>(null);
  const [pickedFiles, setPickedFiles] = useState<{
    providerId: "local-folder" | "external-drive";
    folderName: string;
    apiUsed: string;
    files: File[];
    rawCount: number;
    unsupportedCount: number;
  } | null>(null);

  const fsSupported = typeof window !== "undefined" ? supportsFileSystemAccessApi() : false;

  const processSelectedFiles = (
    providerId: "local-folder" | "external-drive",
    folderName: string,
    files: File[],
    apiUsed: string
  ) => {
    let rawCount = 0;
    let unsupportedCount = 0;
    files.forEach((f) => {
      const check = checkSupportedImageFile(f);
      if (!check.supported) {
        unsupportedCount += 1;
        if (check.isRaw) rawCount += 1;
      }
    });

    setPickedFiles({ providerId, folderName, apiUsed, files, rawCount, unsupportedCount });
    updateStorageConnection(providerId, {
      status: "connected",
      folderName,
      selectedFileCount: files.length,
      lastSyncAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      notes: `Browser granted read access to "${folderName}" (${files.length} file(s)).`,
    });

    toast({
      variant: rawCount > 0 || unsupportedCount > 0 ? "warning" : "success",
      title: `Selected folder "${folderName}"`,
      description: `${files.length} file(s) found. ${unsupportedCount} unsupported/RAW flagged.`,
    });
  };

  const handleOpenFolderPicker = async (providerId: "local-folder" | "external-drive") => {
    setActiveFolderProvider(providerId);
    if (supportsFileSystemAccessApi()) {
      try {
        const res = await pickLocalDirectoryWithFsApi();
        processSelectedFiles(providerId, res.folderName, res.files, "File System Access API");
      } catch (err) {
        if ((err as DOMException)?.name !== "AbortError") {
          toast({
            variant: "error",
            title: "Folder access denied or unavailable",
            description: "Falling back to the standard browser folder picker.",
          });
          fallbackFolderInputRef.current?.click();
        }
      }
    } else {
      fallbackFolderInputRef.current?.click();
    }
  };

  const queuePickedFiles = async () => {
    if (!pickedFiles) return;
    const res = await enqueueLocalFiles({
      files: pickedFiles.files,
      eventId: selectedEventId,
      sourceKind: pickedFiles.providerId === "external-drive" ? "external-drive" : "local-folder",
    });
    setUploadQueueOpen(true);
    toast({
      variant: res.unsupported > 0 ? "warning" : "info",
      title: `Added ${res.added} image(s) to local demo queue`,
      description: `${res.duplicates} duplicate flag(s), ${res.unsupported} unsupported/RAW skipped.`,
    });
  };

  return (
    <div className="space-y-5">
      {/* Important browser & desktop companion disclaimer */}
      <Card className="flex items-start gap-3 border-[color-mix(in_srgb,var(--cs-primary)_26%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-primary)_7%,var(--cs-surface))] p-4 text-[12.5px]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-primary)]" />
        <div className="space-y-1 leading-5 text-[var(--cs-text)]">
          <p className="font-medium">Honest Browser Storage Capabilities</p>
          <p className="text-[var(--cs-muted-text)]">
            Web browsers cannot scan C:/D:/E: drives without explicit permission or watch folders
            persistently in the background. Cloud providers show &ldquo;Not configured&rdquo; until
            server-side OAuth and signed upload APIs are added in Phase 3. A future signed desktop
            companion will handle continuous folder watching and large-file transfers.
          </p>
        </div>
      </Card>

      {/* Hidden fallback webkitdirectory picker */}
      <input
        id="storage-fallback-folder"
        name="storageFallbackFolder"
        ref={fallbackFolderInputRef}
        type="file"
        multiple
        className="hidden"
        {...({ webkitdirectory: "", directory: "" } as React.InputHTMLAttributes<HTMLInputElement>)}
        onChange={(e) => {
          const list = e.target.files ? Array.from(e.target.files) : [];
          if (list.length > 0) {
            const firstPath = (list[0] as File & { webkitRelativePath?: string }).webkitRelativePath;
            const folderName = firstPath ? firstPath.split("/")[0] : "Selected Folder";
            processSelectedFiles(activeFolderProvider, folderName, list, "webkitdirectory fallback");
          }
          e.target.value = "";
        }}
      />

      {/* Selected local folder preview banner */}
      {pickedFiles ? (
        <Card className="border-[color-mix(in_srgb,var(--cs-success)_35%,var(--cs-border))] p-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--cs-success)]" />
                <p className="text-[14px] font-semibold text-[var(--cs-text)]">
                  Granted folder: {pickedFiles.folderName}
                </p>
                <Badge variant="primary">{pickedFiles.apiUsed}</Badge>
              </div>
              <p className="text-[12.5px] text-[var(--cs-muted-text)]">
                {pickedFiles.files.length} file(s) listed · {pickedFiles.rawCount} RAW file(s) unsupported by browser preview ·{" "}
                {pickedFiles.unsupportedCount - pickedFiles.rawCount} other unsupported
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                id="storage-target-event"
                name="storageTargetEvent"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                aria-label="Target event for queued local files"
                className="h-9 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
              <Button size="sm" onClick={() => void queuePickedFiles()}>
                <Sparkles className="h-3.5 w-3.5" />
                Add to Local Upload Queue
              </Button>
            </div>
          </div>

          <div className="mt-3 max-h-[180px] overflow-y-auto rounded-[10px] border border-[var(--cs-border)]">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--cs-border)] bg-[var(--cs-surface-muted)] text-[11px] uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                  <th className="px-3 py-2">Filename</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2 text-right">Size</th>
                  <th className="px-3 py-2">Browser Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cs-border)]">
                {pickedFiles.files.slice(0, 30).map((f, idx) => {
                  const check = checkSupportedImageFile(f);
                  return (
                    <tr key={`${f.name}-${idx}`}>
                      <td className="truncate px-3 py-2 font-medium text-[var(--cs-text)]">{f.name}</td>
                      <td className="px-3 py-2 text-[var(--cs-muted-text)]">
                        {check.extension.toUpperCase() || "FILE"}
                      </td>
                      <td className="tabular-nums px-3 py-2 text-right text-[var(--cs-muted-text)]">
                        {formatBytes(f.size)}
                      </td>
                      <td className="px-3 py-2">
                        {check.supported ? (
                          <Badge variant="success">Supported</Badge>
                        ) : (
                          <Badge variant="danger">{check.isRaw ? "RAW unsupported" : "Unsupported"}</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {/* All 7 Storage Provider Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {STORAGE_PROVIDERS.map((provider) => {
          const Icon = PROVIDER_ICON[provider.id];
          const conn = storageConnections[provider.id];
          const badgeCfg = STATUS_BADGE[conn.status];

          return (
            <motion.div key={provider.id} variants={staggerItem}>
              <Card className="flex h-full flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] ${
                        provider.recommended ? "cs-tint-primary" : "cs-tint-muted"
                      }`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.85} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="truncate text-[15px]">{provider.name}</CardTitle>
                        {provider.recommended ? <Badge variant="primary">DEFAULT</Badge> : null}
                      </div>
                      <CardDescription className="mt-0.5">{provider.tagline}</CardDescription>
                    </div>
                  </div>
                  <Badge variant={badgeCfg.variant} dot>
                    {badgeCfg.label}
                  </Badge>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-1">
                  <div className="space-y-2.5">
                    <p className="text-[12.5px] leading-5 text-[var(--cs-muted-text)]">
                      {provider.description}
                    </p>
                    <div className="grid grid-cols-2 gap-2 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-2.5 text-[11.5px]">
                      <div>
                        <p className="text-[var(--cs-muted-text)]">Storage Label</p>
                        <p className="truncate font-medium text-[var(--cs-text)]">{conn.storageLabel}</p>
                      </div>
                      <div>
                        <p className="text-[var(--cs-muted-text)]">Capacity</p>
                        <p className="font-medium text-[var(--cs-text)]">
                          {conn.usedBytes !== undefined && conn.totalBytes !== undefined
                            ? `${formatBytes(conn.usedBytes)} / ${formatBytes(conn.totalBytes)}`
                            : "Not reported"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[var(--cs-muted-text)]">Last Sync</p>
                        <p className="font-medium text-[var(--cs-text)]">{conn.lastSyncAt ?? "Never"}</p>
                      </div>
                      <div>
                        <p className="text-[var(--cs-muted-text)]">Selected Folder</p>
                        <p className="truncate font-medium text-[var(--cs-text)]">
                          {conn.folderName ?? "None"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-[var(--cs-border)] pt-3">
                    {provider.supportsBrowserPicker ? (
                      <Button
                        size="sm"
                        onClick={() =>
                          void handleOpenFolderPicker(provider.id as "local-folder" | "external-drive")
                        }
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        {conn.status === "connected" ? "Change Folder" : "Select Folder"}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant={provider.recommended ? "primary" : "secondary"}
                        onClick={() => setSetupModalProvider(provider)}
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        Setup Instructions
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSetupModalProvider(provider)}
                    >
                      Details
                    </Button>

                    {conn.status === "connected" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="ml-auto text-[var(--cs-danger)]"
                        onClick={() => {
                          disconnectStorage(provider.id);
                          if (pickedFiles?.providerId === provider.id) setPickedFiles(null);
                          toast({ variant: "info", title: `Disconnected ${provider.name}` });
                        }}
                      >
                        <Unplug className="h-3.5 w-3.5" /> Disconnect
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Browser API notice */}
      <p className="text-[12px] text-[var(--cs-muted-text)]">
        Detected folder API in this browser:{" "}
        <span className="font-medium text-[var(--cs-text)]">
          {fsSupported ? "File System Access API (showDirectoryPicker)" : "Standard webkitdirectory fallback"}
        </span>
      </p>

      {/* Setup / Adapter Details Dialog */}
      <Dialog
        open={Boolean(setupModalProvider)}
        onOpenChange={(open) => {
          if (!open) setSetupModalProvider(null);
        }}
        title={setupModalProvider?.name ?? "Storage Provider"}
        description={setupModalProvider?.tagline}
      >
        {setupModalProvider ? (
          <div className="space-y-4 text-[13px]">
            <p className="leading-5 text-[var(--cs-muted-text)]">{setupModalProvider.setupNote}</p>
            <div>
              <p className="mb-2 text-[12.5px] font-semibold text-[var(--cs-text)]">Requirements</p>
              <ul className="list-disc space-y-1.5 pl-5 text-[12.5px] text-[var(--cs-muted-text)]">
                {setupModalProvider.requirements.map((req) => (
                  <li key={req}>{req}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3 font-mono text-[11.5px] leading-5 text-[var(--cs-muted-text)]">
              {setupModalProvider.phase3Todo}
            </div>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setSetupModalProvider(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
