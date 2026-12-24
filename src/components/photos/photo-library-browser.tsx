"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Archive,
  BookImage,
  Check,
  Eye,
  EyeOff,
  FolderOpen,
  Heart,
  LayoutGrid,
  List,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/ui/smart-image";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PhotoDetailDrawer } from "./photo-detail-drawer";
import { FaceIndexButton } from "@/components/events/face-index-button";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useToast } from "@/components/providers/toast-provider";
import {
  EVENT_FUNCTION_OPTIONS,
  type EventFunctionName,
  type PhotoItem,
} from "@/lib/events/event-types";
import {
  formatBytes,
  pickLocalDirectoryWithFsApi,
  supportsFileSystemAccessApi,
} from "@/lib/storage/storage-adapters";
import { cn } from "@/lib/utils";

interface PhotoLibraryBrowserProps {
  scopedEventId?: string;
  compact?: boolean;
}

export function PhotoLibraryBrowser({ scopedEventId, compact = false }: PhotoLibraryBrowserProps) {
  const {
    events,
    photos,
    uploadQueue,
    setUploadQueueOpen,
    togglePhotoFavorite,
    togglePhotoAlbumSelected,
    bulkUpdatePhotos,
    deletePhoto,
    enqueueLocalFiles,
  } = useWorkspace();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const [eventFilter, setEventFilter] = useState<string>(scopedEventId ?? "all");
  const [functionFilter, setFunctionFilter] = useState<string>("all");
  const [fileTypeFilter, setFileTypeFilter] = useState<string>("all");
  const [uploadStateFilter, setUploadStateFilter] = useState<string>("all");
  const [albumFilter, setAlbumFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const effectiveEventId = scopedEventId ?? (eventFilter === "all" ? events[0]?.id ?? "evt-01" : eventFilter);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((p) => {
      if (scopedEventId && p.eventId !== scopedEventId) return false;
      if (!scopedEventId && eventFilter !== "all" && p.eventId !== eventFilter) return false;
      if (functionFilter !== "all" && p.functionName !== functionFilter) return false;
      if (fileTypeFilter !== "all" && !p.fileType.toLowerCase().includes(fileTypeFilter)) return false;
      if (uploadStateFilter !== "all" && p.uploadState !== uploadStateFilter) return false;
      if (albumFilter === "selected" && !p.albumSelected) return false;
      if (albumFilter === "favorite" && !p.favorite) return false;
      if (albumFilter === "hidden" && !p.hidden) return false;
      if (albumFilter === "archived" && !p.archived) return false;
      if (albumFilter === "all" && p.archived) return false;
      if (q && !`${p.filename} ${p.alt} ${p.functionName ?? ""} ${p.source}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [
    photos,
    scopedEventId,
    eventFilter,
    functionFilter,
    fileTypeFilter,
    uploadStateFilter,
    albumFilter,
    searchQuery,
  ]);

  const activePhoto: PhotoItem | null = useMemo(
    () => photos.find((p) => p.id === activePhotoId) ?? null,
    [photos, activePhotoId]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllVisible = () => {
    if (selectedIds.length === filteredPhotos.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredPhotos.map((p) => p.id));
    }
  };

  const handleIncomingFiles = async (
    fileList: File[],
    sourceKind: "file-picker" | "local-folder"
  ) => {
    if (fileList.length === 0) return;
    const fn = functionFilter !== "all" ? (functionFilter as EventFunctionName) : undefined;
    const res = await enqueueLocalFiles({
      files: fileList,
      eventId: effectiveEventId,
      functionName: fn,
      sourceKind,
    });
    setUploadQueueOpen(true);
    toast({
      variant: res.unsupported > 0 ? "warning" : "info",
      title: `Queued ${res.added} image(s) for local preview`,
      description: `${res.duplicates} duplicate flag(s), ${res.unsupported} unsupported/RAW skipped.`,
    });
  };

  const handleFolderPick = async () => {
    if (supportsFileSystemAccessApi()) {
      try {
        const result = await pickLocalDirectoryWithFsApi();
        await handleIncomingFiles(result.files, "local-folder");
      } catch (err) {
        if ((err as DOMException)?.name !== "AbortError") {
          toast({
            variant: "error",
            title: "Folder selection failed",
            description: "Browser permission was denied or unavailable. Try the fallback picker.",
          });
        }
      }
    } else {
      folderInputRef.current?.click();
    }
  };

  const runBulk = (
    action: "favorite" | "album-select" | "hide" | "unhide" | "archive" | "delete"
  ) => {
    if (selectedIds.length === 0) return;
    if (action === "delete") {
      setPendingDeleteIds(selectedIds);
      return;
    }
    bulkUpdatePhotos(selectedIds, action);
    toast({
      variant: "success",
      title: `Updated ${selectedIds.length} photo(s)`,
      description: `Applied action: ${action.replace("-", " ")}.`,
    });
    setSelectedIds([]);
  };

  return (
    <div className="space-y-4">
      {/* Drag & drop / local upload zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const list = Array.from(e.dataTransfer.files);
          void handleIncomingFiles(list, "file-picker");
        }}
        className={cn(
          "flex flex-col items-start justify-between gap-4 rounded-[14px] border border-dashed p-4 transition-colors sm:flex-row sm:items-center",
          dragOver
            ? "border-[var(--cs-primary)] bg-[color-mix(in_srgb,var(--cs-primary)_9%,var(--cs-surface))]"
            : "border-[var(--cs-border)] bg-[var(--cs-surface)]"
        )}
      >
        <div className="flex items-start gap-3">
          <div className="cs-tint-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]">
            <UploadCloud className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[13.5px] font-semibold text-[var(--cs-text)]">
                Drop photos or pick a local folder
              </p>
              <Badge variant="primary">
                <Sparkles className="h-3 w-3" /> Event Upload Queue
              </Badge>
            </div>
            <p className="mt-0.5 text-[12px] text-[var(--cs-muted-text)]">
              Supports JPG, PNG, WebP, and TIFF previews. RAW files are flagged unsupported. Files stay in your browser.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>
            Select Files
          </Button>
          <Button size="sm" variant="secondary" onClick={handleFolderPick}>
            <FolderOpen className="h-3.5 w-3.5" />
            Choose Folder
          </Button>
          <Button size="sm" onClick={() => setUploadQueueOpen(true)}>
            Queue ({uploadQueue.length})
          </Button>
          {scopedEventId ? (
            <FaceIndexButton
              eventId={scopedEventId}
              photos={photos}
              variant="secondary"
              size="sm"
            />
          ) : null}
          <input
            id="lib-multi-files"
            name="libraryMultiFiles"
            ref={fileInputRef}
            type="file"
            accept="image/*,.tif,.tiff,.cr2,.cr3,.nef,.arw,.dng"
            multiple
            className="hidden"
            onChange={(e) => {
              const list = e.target.files ? Array.from(e.target.files) : [];
              void handleIncomingFiles(list, "file-picker");
              e.target.value = "";
            }}
          />
          <input
            id="lib-folder-fallback"
            name="libraryFolderFallback"
            ref={folderInputRef}
            type="file"
            multiple
            className="hidden"
            {...({ webkitdirectory: "", directory: "" } as React.InputHTMLAttributes<HTMLInputElement>)}
            onChange={(e) => {
              const list = e.target.files ? Array.from(e.target.files) : [];
              void handleIncomingFiles(list, "local-folder");
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {/* Filters toolbar */}
      <Card className="p-3.5">
        <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
          <div className="relative min-w-[150px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cs-muted-text)]" />
            <input
              id="lib-search-input"
              name="librarySearch"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search filename, function..."
              aria-label="Search photos"
              className="h-9 w-full rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] pr-3 pl-8 text-[12.5px] text-[var(--cs-text)] placeholder:text-[var(--cs-muted-text)] focus:border-[var(--cs-primary)] focus:bg-[var(--cs-surface)] focus:outline-none"
            />
          </div>

          {!scopedEventId ? (
            <select
              id="lib-event-filter"
              name="libraryEventFilter"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              aria-label="Filter by event"
              className="h-9 max-w-[180px] shrink-0 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
            >
              <option value="all">All Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          ) : null}

          <select
            id="lib-function-filter"
            name="libraryFunctionFilter"
            value={functionFilter}
            onChange={(e) => setFunctionFilter(e.target.value)}
            aria-label="Filter by function"
            className="h-9 shrink-0 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
          >
            <option value="all">All Functions</option>
            {EVENT_FUNCTION_OPTIONS.map((fn) => (
              <option key={fn} value={fn}>
                {fn}
              </option>
            ))}
          </select>

          {!compact ? (
            <>
              <select
                id="lib-type-filter"
                name="libraryTypeFilter"
                value={fileTypeFilter}
                onChange={(e) => setFileTypeFilter(e.target.value)}
                aria-label="Filter by file type"
                className="h-9 shrink-0 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
              >
                <option value="all">All Types</option>
                <option value="jpeg">JPG / JPEG</option>
                <option value="png">PNG</option>
                <option value="webp">WebP</option>
                <option value="tiff">TIFF</option>
              </select>

              <select
                id="lib-upload-state-filter"
                name="libraryUploadStateFilter"
                value={uploadStateFilter}
                onChange={(e) => setUploadStateFilter(e.target.value)}
                aria-label="Filter by upload state"
                className="h-9 shrink-0 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
              >
                <option value="all">All States</option>
                <option value="ready">Ready</option>
                <option value="queued">Queued</option>
                <option value="uploading">Uploading</option>
                <option value="paused">Paused</option>
                <option value="failed">Failed</option>
              </select>
            </>
          ) : null}

          <select
            id="lib-album-filter"
            name="libraryAlbumFilter"
            value={albumFilter}
            onChange={(e) => setAlbumFilter(e.target.value)}
            aria-label="Filter by album selection"
            className="h-9 shrink-0 cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-2.5 text-[12.5px] text-[var(--cs-text)]"
          >
            <option value="all">All Active</option>
            <option value="selected">Album Selected</option>
            <option value="favorite">Favorites</option>
            <option value="hidden">Hidden</option>
            <option value="archived">Archived</option>
          </select>

          <div className="inline-flex shrink-0 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-0.5">
            {(["grid", "list"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                aria-label={`${mode} view`}
                className={cn(
                  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px]",
                  viewMode === mode
                    ? "cs-tint-primary"
                    : "text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                )}
              >
                {mode === "grid" ? <LayoutGrid className="h-4 w-4" /> : <List className="h-4 w-4" />}
              </button>
            ))}
          </div>
        </div>

        {/* Bulk action toolbar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cs-border)] pt-3 text-[12px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectAllVisible}
              className="cursor-pointer font-medium text-[var(--cs-primary)] hover:underline"
            >
              {selectedIds.length === filteredPhotos.length && filteredPhotos.length > 0
                ? "Clear selection"
                : `Select all (${filteredPhotos.length})`}
            </button>
            {selectedIds.length > 0 ? (
              <Badge variant="primary">{selectedIds.length} selected</Badge>
            ) : null}
          </div>

          {selectedIds.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => runBulk("favorite")}>
                <Heart className="h-3.5 w-3.5" /> Favorite
              </Button>
              <Button size="sm" variant="secondary" onClick={() => runBulk("album-select")}>
                <BookImage className="h-3.5 w-3.5" /> Album
              </Button>
              <Button size="sm" variant="secondary" onClick={() => runBulk("hide")}>
                <EyeOff className="h-3.5 w-3.5" /> Hide
              </Button>
              <Button size="sm" variant="secondary" onClick={() => runBulk("unhide")}>
                <Eye className="h-3.5 w-3.5" /> Unhide
              </Button>
              <Button size="sm" variant="secondary" onClick={() => runBulk("archive")}>
                <Archive className="h-3.5 w-3.5" /> Archive
              </Button>
              <Button size="sm" variant="destructive" onClick={() => runBulk("delete")}>
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </div>
          ) : null}
        </div>
      </Card>

      {/* Grid or List */}
      {filteredPhotos.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-[14px] font-semibold text-[var(--cs-text)]">No photos match these filters</p>
          <p className="mt-1 text-[12.5px] text-[var(--cs-muted-text)]">
            Clear your filters or add local images via drag-and-drop or the folder picker.
          </p>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredPhotos.map((photo) => {
            const isSelected = selectedIds.includes(photo.id);
            return (
              <Card
                key={photo.id}
                className={cn(
                  "group overflow-hidden transition-all",
                  isSelected && "ring-2 ring-[var(--cs-primary)]",
                  photo.hidden && "opacity-65"
                )}
              >
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setActivePhotoId(photo.id)}
                    className="block w-full cursor-pointer text-left"
                  >
                    <SmartImage
                      src={photo.url}
                      alt={photo.alt}
                      source={photo.source}
                      fallbackLabel={photo.filename}
                      aspectClassName="aspect-[4/3]"
                      imgClassName="group-hover:scale-[1.03]"
                    />
                  </button>

                  {/* Bulk checkbox */}
                  <button
                    type="button"
                    onClick={() => toggleSelect(photo.id)}
                    aria-label={`Select ${photo.filename}`}
                    aria-pressed={isSelected}
                    className={cn(
                      "absolute top-2.5 left-2.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-[7px] border transition-colors",
                      isSelected
                        ? "border-[var(--cs-primary)] bg-[var(--cs-primary)] text-white"
                        : "border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_90%,transparent)] text-transparent hover:border-[var(--cs-primary)]"
                    )}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </button>

                  {/* Favorite toggle */}
                  <button
                    type="button"
                    onClick={() => togglePhotoFavorite(photo.id)}
                    aria-label={photo.favorite ? `Remove favorite from ${photo.filename}` : `Favorite ${photo.filename}`}
                    className="absolute top-2.5 right-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_92%,transparent)] transition-colors"
                  >
                    <Heart
                      className={cn(
                        "h-3.5 w-3.5",
                        photo.favorite ? "fill-[var(--cs-danger)] text-[var(--cs-danger)]" : "text-[var(--cs-muted-text)]"
                      )}
                    />
                  </button>
                </div>

                <div className="space-y-1.5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[12.5px] font-medium text-[var(--cs-text)]">
                      {photo.filename}
                    </p>
                    {photo.albumSelected ? (
                      <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">
                        Album
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--cs-muted-text)]">
                    <span>{photo.functionName ?? "General"}</span>
                    <span className="tabular-nums">{formatBytes(photo.fileSizeBytes)}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--cs-border)] bg-[var(--cs-surface-muted)] text-[11.5px] font-medium uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                  <th className="w-10 py-2.5 pl-4" />
                  <th className="py-2.5 pr-3">Photo</th>
                  <th className="px-3 py-2.5">Function</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5 text-right">Size</th>
                  <th className="px-3 py-2.5">State</th>
                  <th className="py-2.5 pr-4 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cs-border)]">
                {filteredPhotos.map((photo) => {
                  const isSelected = selectedIds.includes(photo.id);
                  return (
                    <tr
                      key={photo.id}
                      onClick={() => setActivePhotoId(photo.id)}
                      className="cursor-pointer text-[13px] hover:bg-[var(--cs-surface-muted)]"
                    >
                      <td className="py-2.5 pl-4" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => toggleSelect(photo.id)}
                          aria-label={`Select ${photo.filename}`}
                          className={cn(
                            "flex h-5 w-5 cursor-pointer items-center justify-center rounded-[5px] border",
                            isSelected
                              ? "border-[var(--cs-primary)] bg-[var(--cs-primary)] text-white"
                              : "border-[var(--cs-border)] text-transparent"
                          )}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                        </button>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 shrink-0 overflow-hidden rounded-[6px] border border-[var(--cs-border)]">
                            <SmartImage src={photo.url} alt={photo.alt} aspectClassName="aspect-[3/2]" />
                          </div>
                          <span className="truncate font-medium text-[var(--cs-text)]">{photo.filename}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[var(--cs-muted-text)]">{photo.functionName ?? "General"}</td>
                      <td className="px-3 py-2.5 text-[var(--cs-muted-text)]">{photo.fileType}</td>
                      <td className="tabular-nums px-3 py-2.5 text-right text-[var(--cs-muted-text)]">
                        {formatBytes(photo.fileSizeBytes)}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant={photo.uploadState === "ready" ? "success" : "warning"} dot className="capitalize">
                          {photo.uploadState}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => togglePhotoFavorite(photo.id)}
                          aria-label={`Toggle favorite for ${photo.filename}`}
                          className="cursor-pointer rounded-[6px] p-1 hover:bg-[var(--cs-surface-muted)]"
                        >
                          <Heart
                            className={cn(
                              "h-4 w-4",
                              photo.favorite ? "fill-[var(--cs-danger)] text-[var(--cs-danger)]" : "text-[var(--cs-muted-text)]"
                            )}
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <PhotoDetailDrawer
        photo={activePhoto}
        eventTitle={events.find((e) => e.id === activePhoto?.eventId)?.title}
        onClose={() => setActivePhotoId(null)}
        onToggleFavorite={togglePhotoFavorite}
        onToggleAlbumSelected={togglePhotoAlbumSelected}
        onDeleteRequest={(id) => setPendingDeleteIds([id])}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteIds)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteIds(null);
        }}
        title="Delete photo(s) from library?"
        description={`This removes ${pendingDeleteIds?.length ?? 0} item(s) from the local demo library. Original files on your device are never deleted.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!pendingDeleteIds) return;
          if (pendingDeleteIds.length === 1) {
            deletePhoto(pendingDeleteIds[0]);
          } else {
            bulkUpdatePhotos(pendingDeleteIds, "delete");
          }
          setSelectedIds((prev) => prev.filter((id) => !pendingDeleteIds.includes(id)));
          toast({
            variant: "info",
            title: `Removed ${pendingDeleteIds.length} photo(s)`,
            description: "Local demo state updated.",
          });
        }}
      />
    </div>
  );
}
