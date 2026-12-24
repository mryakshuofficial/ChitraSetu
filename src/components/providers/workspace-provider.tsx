"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  createEventSlug,
  type EventFunctionItem,
  type EventFunctionName,
  type EventLifecycleStatus,
  type EventPrivacyMode,
  type EventType,
  type GuestProfileRecord,
  type PhotoItem,
  type PhotoSourceKind,
  type StudioEvent,
} from "@/lib/events/event-types";
import type { ManifestImage } from "@/lib/image-manifest";
import type { StorageConnection, StorageProviderId, UploadItem } from "@/lib/storage/storage-types";
import {
  checkSupportedImageFile,
  computeShortSha256,
  INITIAL_STORAGE_CONNECTIONS,
  readImageDimensions,
} from "@/lib/storage/storage-adapters";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  LOCAL_SEED_EVENTS,
  LOCAL_SEED_PHOTOS,
  LOCAL_SEED_STORAGE_KEY,
} from "@/lib/local-db";
import { useAuth } from "./auth-provider";

export interface EventFormInput {
  title: string;
  eventType: EventType;
  date: string;
  venueCity: string;
  clientNames: string;
  description: string;
  coverImage: ManifestImage;
  privacyMode: EventPrivacyMode;
  status: EventLifecycleStatus;
  selectedFunctions: EventFunctionName[];
}

interface WorkspaceContextValue {
  hydrated: boolean;
  configured: boolean;
  events: StudioEvent[];
  photos: PhotoItem[];
  guestProfiles: GuestProfileRecord[];
  storageConnections: Record<StorageProviderId, StorageConnection>;
  uploadQueue: UploadItem[];
  uploadQueueOpen: boolean;
  setUploadQueueOpen: (open: boolean) => void;
  refreshWorkspace: () => Promise<void>;

  createEvent: (input: EventFormInput) => Promise<StudioEvent | null>;
  updateEvent: (id: string, input: Partial<EventFormInput>) => Promise<void>;
  archiveEvent: (id: string, archived: boolean) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  getEventById: (id: string) => StudioEvent | undefined;
  getEventBySlug: (slug: string) => StudioEvent | undefined;

  togglePhotoFavorite: (id: string) => void;
  togglePhotoAlbumSelected: (id: string) => void;
  bulkUpdatePhotos: (
    ids: string[],
    action: "favorite" | "unfavorite" | "album-select" | "hide" | "unhide" | "archive" | "delete"
  ) => void;
  deletePhoto: (id: string) => void;

  updateStorageConnection: (providerId: StorageProviderId, patch: Partial<StorageConnection>) => void;
  disconnectStorage: (providerId: StorageProviderId) => void;

  enqueueLocalFiles: (params: {
    files: File[];
    eventId: string;
    functionName?: EventFunctionName;
    sourceKind: PhotoSourceKind;
  }) => Promise<{ added: number; unsupported: number; duplicates: number }>;
  startQueueItem: (id: string) => void;
  pauseQueueItem: (id: string) => void;
  resumeQueueItem: (id: string) => void;
  cancelQueueItem: (id: string) => void;
  retryQueueItem: (id: string) => void;
  removeQueueItem: (id: string) => void;
  startAllQueued: () => void;
  clearCompletedQueue: () => void;

  saveGuestProfile: (profile: Omit<GuestProfileRecord, "id" | "createdAt">) => GuestProfileRecord;
  getGuestProfilesForEvent: (eventSlug: string) => GuestProfileRecord[];
  deleteGuestProfile: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const EMPTY_COVER: ManifestImage = {
  id: "none",
  category: "event",
  alt: "Event cover",
  url: "",
  source: "",
  sourcePage: "",
  use: [],
};

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const { user } = useAuth();

  const [hydrated, setHydrated] = useState(false);
  const [events, setEvents] = useState<StudioEvent[]>([]);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [guestProfiles, setGuestProfiles] = useState<GuestProfileRecord[]>([]);
  const [storageConnections, setStorageConnections] = useState<
    Record<StorageProviderId, StorageConnection>
  >(INITIAL_STORAGE_CONNECTIONS);
  const [uploadQueue, setUploadQueue] = useState<UploadItem[]>([]);
  const [uploadQueueOpen, setUploadQueueOpen] = useState(false);

  const objectUrlsRef = useRef<Set<string>>(new Set());

  const refreshWorkspace = useCallback(async () => {
    if (!configured) {
      // Load local seed DB (persisted in localStorage) until Supabase credentials are supplied
      try {
        const raw = window.localStorage.getItem(LOCAL_SEED_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { events?: StudioEvent[]; photos?: PhotoItem[] };
          setEvents(parsed.events && parsed.events.length > 0 ? parsed.events : LOCAL_SEED_EVENTS);
          setPhotos(parsed.photos && parsed.photos.length > 0 ? parsed.photos : LOCAL_SEED_PHOTOS);
        } else {
          setEvents(LOCAL_SEED_EVENTS);
          setPhotos(LOCAL_SEED_PHOTOS);
        }
      } catch {
        setEvents(LOCAL_SEED_EVENTS);
        setPhotos(LOCAL_SEED_PHOTOS);
      }
      setHydrated(true);
      return;
    }

    if (!user?.studioId) {
      setEvents([]);
      setPhotos([]);
      setHydrated(true);
      return;
    }

    const client = createSupabaseBrowserClient();
    if (!client) {
      setEvents([]);
      setPhotos([]);
      setHydrated(true);
      return;
    }

    try {
      const [eventsRes] = await Promise.all([
        client
          .from("events")
          .select(
            "id, slug, title, event_type, event_date, venue_city, client_names, description, cover_photo_url, privacy_mode, status, photo_count, faces_indexed_count, guest_scans_count, storage_used_bytes, archived_at, created_at, updated_at, event_functions(id, name, function_date)"
          )
          .eq("studio_id", user.studioId)
          .order("updated_at", { ascending: false }),
      ]);

      const mappedEvents: StudioEvent[] = (eventsRes.data ?? []).map((row) => {
        const fns = (row.event_functions as Array<{ id: string; name: EventFunctionName; function_date: string | null }> | null) ?? [];
        const coverUrl = row.cover_photo_url ?? "";
        return {
          id: row.id,
          slug: row.slug,
          title: row.title,
          eventType: (row.event_type as EventType) ?? "Wedding",
          date: row.event_date ?? "",
          venueCity: row.venue_city,
          clientNames: row.client_names,
          description: row.description ?? "",
          coverImage: coverUrl ? { ...EMPTY_COVER, url: coverUrl, alt: row.title } : EMPTY_COVER,
          privacyMode: (row.privacy_mode as EventPrivacyMode) ?? "public-qr",
          status: (row.status as EventLifecycleStatus) ?? "Draft",
          functions: fns.map((f): EventFunctionItem => ({
            id: f.id,
            name: f.name,
            date: f.function_date ?? row.event_date ?? "",
            photoCount: 0,
          })),
          photoCount: row.photo_count ?? 0,
          facesIndexed: Number(row.faces_indexed_count ?? 0),
          guestScans: Number(row.guest_scans_count ?? 0),
          storageGb: Number((Number(row.storage_used_bytes ?? 0) / (1024 * 1024 * 1024)).toFixed(2)),
          archived: Boolean(row.archived_at),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        };
      });

      const fnNameById = new Map<string, EventFunctionName>();
      for (const ev of mappedEvents) {
        for (const f of ev.functions) {
          fnNameById.set(f.id, f.name);
        }
      }

      // Fetch real short-lived signed URLs + face index status per event
      const photoBatches = await Promise.all(
        mappedEvents.map(async (ev) => {
          try {
            const res = await fetch(`/api/events/${ev.id}/photos`, { cache: "no-store" });
            if (!res.ok) return [];
            const json = (await res.json()) as {
              photos?: Array<{
                id: string;
                event_id: string;
                function_id: string | null;
                filename: string;
                mime_type: string;
                file_size_bytes: number;
                width: number | null;
                height: number | null;
                sha256_hash: string | null;
                status: string;
                is_published_to_guest: boolean;
                is_favorite: boolean;
                faces_detected: number | null;
                face_indexed_at: string | null;
                captured_at: string | null;
                archived_at: string | null;
                created_at: string;
                url: string;
              }>;
            };
            return (json.photos ?? []).map((p): PhotoItem => ({
              id: p.id,
              eventId: p.event_id,
              functionName: p.function_id ? fnNameById.get(p.function_id) : undefined,
              filename: p.filename,
              alt: p.filename,
              url: p.url ?? "",
              source: "Managed Storage",
              sourceKind: "file-picker",
              fileType: p.mime_type,
              fileSizeBytes: Number(p.file_size_bytes ?? 0),
              width: p.width ?? undefined,
              height: p.height ?? undefined,
              sha256Short: p.sha256_hash ?? undefined,
              isDuplicate: false,
              uploadState: p.status === "ready" ? "ready" : p.status === "failed" ? "failed" : "queued",
              favorite: Boolean(p.is_favorite),
              albumSelected: false,
              hidden: p.status === "hidden",
              archived: Boolean(p.archived_at),
              capturedAt: p.captured_at ?? p.created_at ?? new Date().toISOString(),
              facesDetected: Number(p.faces_detected ?? 0),
              faceIndexedAt: p.face_indexed_at ?? null,
              publishedToGuest: Boolean(p.is_published_to_guest),
            }));
          } catch {
            return [];
          }
        })
      );

      setEvents(mappedEvents);
      setPhotos(photoBatches.flat());
    } finally {
      setHydrated(true);
    }
  }, [configured, user?.studioId]);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  useEffect(() => {
    if (!hydrated || configured) return;
    try {
      const persistPhotos = photos.filter((p) => !p.isLocalEphemeral);
      window.localStorage.setItem(
        LOCAL_SEED_STORAGE_KEY,
        JSON.stringify({ events, photos: persistPhotos })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [events, photos, hydrated, configured]);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  const createEvent = useCallback(
    async (input: EventFormInput): Promise<StudioEvent | null> => {
      if (!configured) {
        const id = `evt-${Date.now().toString(36)}`;
        const now = new Date().toISOString();
        const localEvent: StudioEvent = {
          id,
          slug: createEventSlug(input.title),
          title: input.title.trim(),
          eventType: input.eventType,
          date: input.date || "",
          venueCity: input.venueCity.trim(),
          clientNames: input.clientNames.trim(),
          description: input.description.trim(),
          coverImage: input.coverImage,
          privacyMode: input.privacyMode,
          status: input.status,
          functions: input.selectedFunctions.map((name) => ({
            id: `${id}-${name.toLowerCase()}`,
            name,
            date: input.date || "",
            photoCount: 0,
          })),
          photoCount: 0,
          facesIndexed: 0,
          guestScans: 0,
          storageGb: 0,
          archived: input.status === "Archived",
          createdAt: now,
          updatedAt: now,
        };
        setEvents((prev) => [localEvent, ...prev]);
        return localEvent;
      }

      if (!user?.studioId) return null;
      const client = createSupabaseBrowserClient();
      if (!client) return null;

      const slug = createEventSlug(input.title);
      const { data, error } = await client
        .from("events")
        .insert({
          studio_id: user.studioId,
          slug,
          title: input.title.trim(),
          event_type: input.eventType,
          event_date: input.date || null,
          venue_city: input.venueCity.trim(),
          client_names: input.clientNames.trim(),
          description: input.description.trim(),
          cover_photo_url: input.coverImage.url || null,
          privacy_mode: input.privacyMode,
          status: input.status,
        })
        .select("id, slug, created_at, updated_at")
        .single();

      if (error || !data) return null;

      if (input.selectedFunctions.length > 0) {
        await client.from("event_functions").insert(
          input.selectedFunctions.map((name, idx) => ({
            studio_id: user.studioId!,
            event_id: data.id,
            name,
            function_date: input.date || null,
            sort_order: idx,
          }))
        );
      }

      // Initialize isolated per-event storage assignment row
      await client.from("event_storage_assignments").insert({
        studio_id: user.studioId,
        event_id: data.id,
        provider: "supabase-managed",
        object_prefix: `studio/${user.studioId}/event/${data.id}`,
        status: "connected",
      });

      await refreshWorkspace();
      return getEventById(data.id) ?? null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [configured, user?.studioId, refreshWorkspace]
  );

  const updateEvent = useCallback(
    async (id: string, input: Partial<EventFormInput>) => {
      if (!configured) {
        setEvents((prev) =>
          prev.map((ev) =>
            ev.id === id
              ? {
                  ...ev,
                  ...(input.title !== undefined ? { title: input.title.trim() } : {}),
                  ...(input.eventType !== undefined ? { eventType: input.eventType } : {}),
                  ...(input.date !== undefined ? { date: input.date } : {}),
                  ...(input.venueCity !== undefined ? { venueCity: input.venueCity.trim() } : {}),
                  ...(input.clientNames !== undefined ? { clientNames: input.clientNames.trim() } : {}),
                  ...(input.description !== undefined ? { description: input.description.trim() } : {}),
                  ...(input.coverImage !== undefined ? { coverImage: input.coverImage } : {}),
                  ...(input.privacyMode !== undefined ? { privacyMode: input.privacyMode } : {}),
                  ...(input.status !== undefined ? { status: input.status, archived: input.status === "Archived" } : {}),
                  updatedAt: new Date().toISOString(),
                }
              : ev
          )
        );
        return;
      }
      if (!user?.studioId) return;
      const client = createSupabaseBrowserClient();
      if (!client) return;

      await client
        .from("events")
        .update({
          ...(input.title !== undefined ? { title: input.title.trim() } : {}),
          ...(input.eventType !== undefined ? { event_type: input.eventType } : {}),
          ...(input.date !== undefined ? { event_date: input.date || null } : {}),
          ...(input.venueCity !== undefined ? { venue_city: input.venueCity.trim() } : {}),
          ...(input.clientNames !== undefined ? { client_names: input.clientNames.trim() } : {}),
          ...(input.description !== undefined ? { description: input.description.trim() } : {}),
          ...(input.privacyMode !== undefined ? { privacy_mode: input.privacyMode } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
        })
        .eq("id", id)
        .eq("studio_id", user.studioId);

      await refreshWorkspace();
    },
    [configured, user?.studioId, refreshWorkspace]
  );

  const archiveEvent = useCallback(
    async (id: string, archived: boolean) => {
      if (!configured) {
        setEvents((prev) =>
          prev.map((ev) =>
            ev.id === id
              ? { ...ev, archived, status: archived ? "Archived" : "Ready", updatedAt: new Date().toISOString() }
              : ev
          )
        );
        return;
      }
      if (!user?.studioId) return;
      const client = createSupabaseBrowserClient();
      if (!client) return;

      await client
        .from("events")
        .update({
          archived_at: archived ? new Date().toISOString() : null,
          status: archived ? "Archived" : "Ready",
        })
        .eq("id", id)
        .eq("studio_id", user.studioId);

      await refreshWorkspace();
    },
    [configured, user?.studioId, refreshWorkspace]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      if (!configured) {
        setEvents((prev) => prev.filter((ev) => ev.id !== id));
        setPhotos((prev) => prev.filter((ph) => ph.eventId !== id));
        return;
      }
      if (!user?.studioId) return;
      const client = createSupabaseBrowserClient();
      if (!client) return;

      await client.from("events").delete().eq("id", id).eq("studio_id", user.studioId);
      await refreshWorkspace();
    },
    [configured, user?.studioId, refreshWorkspace]
  );

  const getEventById = useCallback((id: string) => events.find((e) => e.id === id), [events]);
  const getEventBySlug = useCallback((slug: string) => events.find((e) => e.slug === slug), [events]);

  const togglePhotoFavorite = useCallback((id: string) => {
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)));
    if (configured) {
      const client = createSupabaseBrowserClient();
      const target = photos.find((p) => p.id === id);
      if (client && target) {
        void client.from("photos").update({ is_favorite: !target.favorite }).eq("id", id);
      }
    }
  }, [configured, photos]);

  const togglePhotoAlbumSelected = useCallback((id: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, albumSelected: !p.albumSelected } : p))
    );
  }, []);

  const deletePhoto = useCallback((id: string) => {
    const target = photos.find((p) => p.id === id);
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    if (configured && target) {
      void fetch(`/api/events/${target.eventId}/photos/${id}`, { method: "DELETE" }).then(() =>
        refreshWorkspace()
      );
    }
  }, [configured, photos, refreshWorkspace]);

  const bulkUpdatePhotos = useCallback(
    (
      ids: string[],
      action: "favorite" | "unfavorite" | "album-select" | "hide" | "unhide" | "archive" | "delete"
    ) => {
      const idSet = new Set(ids);
      const affected = photos.filter((p) => idSet.has(p.id));
      setPhotos((prev) => {
        if (action === "delete") return prev.filter((p) => !idSet.has(p.id));
        return prev.map((p) => {
          if (!idSet.has(p.id)) return p;
          switch (action) {
            case "favorite": return { ...p, favorite: true };
            case "unfavorite": return { ...p, favorite: false };
            case "album-select": return { ...p, albumSelected: true };
            case "hide": return { ...p, hidden: true };
            case "unhide": return { ...p, hidden: false };
            case "archive": return { ...p, archived: true };
            default: return p;
          }
        });
      });

      if (configured && affected.length > 0) {
        if (action === "delete") {
          const byEvent = new Map<string, string[]>();
          for (const p of affected) {
            const arr = byEvent.get(p.eventId) ?? [];
            arr.push(p.id);
            byEvent.set(p.eventId, arr);
          }
          void Promise.all(
            Array.from(byEvent.entries()).map(([eventId, photoIds]) =>
              fetch(`/api/events/${eventId}/photos`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ photoIds }),
              })
            )
          ).then(() => refreshWorkspace());
        } else if (action === "favorite" || action === "unfavorite" || action === "hide" || action === "unhide" || action === "archive") {
          void Promise.all(
            affected.map((p) =>
              fetch(`/api/events/${p.eventId}/photos/${p.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(
                  action === "favorite"
                    ? { isFavorite: true }
                    : action === "unfavorite"
                      ? { isFavorite: false }
                      : action === "hide"
                        ? { status: "hidden" }
                        : action === "unhide"
                          ? { status: "ready" }
                          : { archived: true }
                ),
              })
            )
          );
        }
      }
    },
    [configured, photos, refreshWorkspace]
  );

  const updateStorageConnection = useCallback(
    (providerId: StorageProviderId, patch: Partial<StorageConnection>) => {
      setStorageConnections((prev) => ({
        ...prev,
        [providerId]: { ...prev[providerId], ...patch },
      }));
    },
    []
  );

  const disconnectStorage = useCallback((providerId: StorageProviderId) => {
    setStorageConnections((prev) => ({
      ...prev,
      [providerId]: INITIAL_STORAGE_CONNECTIONS[providerId],
    }));
  }, []);

  /**
   * Real local file inspection + exact duplicate detection.
   * Files are ONLY queued locally until uploaded via `/api/events/[id]/uploads/sign`.
   */
  const enqueueLocalFiles = useCallback(
    async ({
      files,
      eventId,
      functionName,
      sourceKind,
    }: {
      files: File[];
      eventId: string;
      functionName?: EventFunctionName;
      sourceKind: PhotoSourceKind;
    }) => {
      let added = 0;
      let unsupported = 0;
      let duplicates = 0;

      const existingKeys = new Set(
        photos
          .filter((p) => p.eventId === eventId)
          .map((p) => `${p.filename.toLowerCase()}::${Math.round(p.fileSizeBytes)}`)
      );
      const existingHashes = new Set(
        photos.filter((p) => p.eventId === eventId && p.sha256Short).map((p) => p.sha256Short!)
      );

      const newItems: UploadItem[] = [];
      for (const file of files) {
        const check = checkSupportedImageFile(file);
        const key = `${file.name.toLowerCase()}::${file.size}`;
        const sha256Short = check.supported ? await computeShortSha256(file) : undefined;
        const isDuplicate = Boolean(sha256Short && existingHashes.has(sha256Short)) || existingKeys.has(key);

        existingKeys.add(key);
        if (sha256Short) existingHashes.add(sha256Short);

        let previewUrl: string | undefined;
        let dims: { width: number; height: number } | undefined;

        if (check.supported) {
          previewUrl = URL.createObjectURL(file);
          objectUrlsRef.current.add(previewUrl);
          if (check.extension !== "tif" && check.extension !== "tiff") {
            dims = await readImageDimensions(previewUrl);
          }
          added += 1;
          if (isDuplicate) duplicates += 1;
        } else {
          unsupported += 1;
        }

        newItems.push({
          id: `uq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          eventId,
          functionName,
          sourceKind,
          fileName: file.name,
          fileSizeBytes: file.size,
          mimeType: file.type || (check.extension ? `image/${check.extension}` : "application/octet-stream"),
          extension: check.extension,
          progress: 0,
          status: check.supported ? "queued" : "unsupported",
          errorMessage: check.reason,
          previewUrl,
          width: dims?.width,
          height: dims?.height,
          sha256Short,
          isDuplicate,
          duplicateReason: isDuplicate ? "Matching filename/size or SHA-256 hash" : undefined,
          supported: check.supported,
          addedAt: new Date().toISOString(),
          fileRef: file,
        });
      }

      setUploadQueue((prev) => [...newItems, ...prev]);
      return { added, unsupported, duplicates };
    },
    [photos]
  );

  // Real server-authorized upload using signed upload URLs — NEVER fakes progress or completion!
  const performRealSignedUpload = useCallback(async (id: string) => {
    const target = uploadQueue.find((item) => item.id === id);
    if (!target || !target.supported || !target.fileRef) return;

    setUploadQueue((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "uploading", errorMessage: undefined } : item
      )
    );

    try {
      const signRes = await fetch(`/api/events/${target.eventId}/uploads/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: target.fileName,
          mimeType: target.mimeType,
          fileSizeBytes: target.fileSizeBytes,
          prefix: "originals",
          sha256Hash: target.sha256Short,
        }),
      });
      const signJson = await signRes.json();
      if (!signRes.ok) {
        throw new Error(signJson.error ?? "Upload authorization failed.");
      }

      const putRes = await fetch(signJson.signedUrl, {
        method: "PUT",
        headers: { "Content-Type": target.mimeType },
        body: target.fileRef,
      });
      if (!putRes.ok) {
        throw new Error(`Storage provider rejected upload (${putRes.status}).`);
      }

      const completeRes = await fetch(`/api/events/${target.eventId}/uploads/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objectKey: signJson.objectKey,
          filename: target.fileName,
          mimeType: target.mimeType,
          fileSizeBytes: target.fileSizeBytes,
          width: target.width,
          height: target.height,
          sha256Hash: target.sha256Short,
          functionName: target.functionName,
          publishToGuest: true,
        }),
      });
      const completeJson = await completeRes.json().catch(() => ({}));
      if (!completeRes.ok) {
        throw new Error(completeJson.error ?? "Failed to finalize photo record.");
      }

      setUploadQueue((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, progress: 100, status: "completed", errorMessage: undefined } : item
        )
      );
      await refreshWorkspace();
    } catch (err) {
      setUploadQueue((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "failed",
                errorMessage: err instanceof Error ? err.message : "Upload failed.",
              }
            : item
        )
      );
    }
  }, [uploadQueue, refreshWorkspace]);

  const startQueueItem = useCallback((id: string) => { void performRealSignedUpload(id); }, [performRealSignedUpload]);
  const pauseQueueItem = useCallback((id: string) => {
    setUploadQueue((prev) => prev.map((i) => (i.id === id && i.status === "uploading" ? { ...i, status: "paused" } : i)));
  }, []);
  const resumeQueueItem = useCallback((id: string) => { void performRealSignedUpload(id); }, [performRealSignedUpload]);
  const cancelQueueItem = useCallback((id: string) => {
    setUploadQueue((prev) => prev.map((i) => (i.id === id ? { ...i, status: "cancelled" } : i)));
  }, []);
  const retryQueueItem = useCallback((id: string) => { void performRealSignedUpload(id); }, [performRealSignedUpload]);
  const removeQueueItem = useCallback((id: string) => {
    setUploadQueue((prev) => prev.filter((i) => i.id !== id));
  }, []);
  const startAllQueued = useCallback(() => {
    uploadQueue.forEach((item) => {
      if (item.supported && (item.status === "queued" || item.status === "paused")) {
        void performRealSignedUpload(item.id);
      }
    });
  }, [uploadQueue, performRealSignedUpload]);
  const clearCompletedQueue = useCallback(() => {
    setUploadQueue((prev) => prev.filter((i) => i.status !== "completed" && i.status !== "cancelled"));
  }, []);

  const saveGuestProfile = useCallback(
    (profile: Omit<GuestProfileRecord, "id" | "createdAt">): GuestProfileRecord => {
      const record: GuestProfileRecord = {
        ...profile,
        id: `guest-${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
      };
      setGuestProfiles((prev) => [record, ...prev]);
      return record;
    },
    []
  );
  const getGuestProfilesForEvent = useCallback(
    (eventSlug: string) => guestProfiles.filter((g) => g.eventSlug === eventSlug),
    [guestProfiles]
  );
  const deleteGuestProfile = useCallback((id: string) => {
    setGuestProfiles((prev) => prev.filter((g) => g.id !== id));
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        hydrated,
        configured,
        events,
        photos,
        guestProfiles,
        storageConnections,
        uploadQueue,
        uploadQueueOpen,
        setUploadQueueOpen,
        refreshWorkspace,
        createEvent,
        updateEvent,
        archiveEvent,
        deleteEvent,
        getEventById,
        getEventBySlug,
        togglePhotoFavorite,
        togglePhotoAlbumSelected,
        bulkUpdatePhotos,
        deletePhoto,
        updateStorageConnection,
        disconnectStorage,
        enqueueLocalFiles,
        startQueueItem,
        pauseQueueItem,
        resumeQueueItem,
        cancelQueueItem,
        retryQueueItem,
        removeQueueItem,
        startAllQueued,
        clearCompletedQueue,
        saveGuestProfile,
        getGuestProfilesForEvent,
        deleteGuestProfile,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
