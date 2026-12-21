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
import { buildSeedEvents, buildSeedPhotos } from "@/lib/events/event-seed";
import type { ManifestImage } from "@/lib/image-manifest";
import type { StorageConnection, StorageProviderId, UploadItem } from "@/lib/storage/storage-types";
import {
  checkSupportedImageFile,
  computeShortSha256,
  INITIAL_STORAGE_CONNECTIONS,
  readImageDimensions,
} from "@/lib/storage/storage-adapters";

const STORAGE_KEYS = {
  events: "chitrasetu_phase2_events_v1",
  photos: "chitrasetu_phase2_photos_v1",
  guests: "chitrasetu_phase2_guests_v1",
  connections: "chitrasetu_phase2_storage_connections_v1",
} as const;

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
  events: StudioEvent[];
  photos: PhotoItem[];
  guestProfiles: GuestProfileRecord[];
  storageConnections: Record<StorageProviderId, StorageConnection>;
  uploadQueue: UploadItem[];
  uploadQueueOpen: boolean;
  setUploadQueueOpen: (open: boolean) => void;

  // Event CRUD
  createEvent: (input: EventFormInput) => StudioEvent;
  updateEvent: (id: string, input: Partial<EventFormInput>) => void;
  archiveEvent: (id: string, archived: boolean) => void;
  deleteEvent: (id: string) => void;
  getEventById: (id: string) => StudioEvent | undefined;
  getEventBySlug: (slug: string) => StudioEvent | undefined;

  // Photo actions
  togglePhotoFavorite: (id: string) => void;
  togglePhotoAlbumSelected: (id: string) => void;
  bulkUpdatePhotos: (
    ids: string[],
    action: "favorite" | "unfavorite" | "album-select" | "hide" | "unhide" | "archive" | "delete"
  ) => void;
  deletePhoto: (id: string) => void;

  // Storage connections
  updateStorageConnection: (providerId: StorageProviderId, patch: Partial<StorageConnection>) => void;
  disconnectStorage: (providerId: StorageProviderId) => void;

  // Upload Queue (LOCAL DEMO SIMULATION — no server upload)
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

  // Guest Profiles (separate from studio auth)
  saveGuestProfile: (profile: Omit<GuestProfileRecord, "id" | "createdAt">) => GuestProfileRecord;
  getGuestProfilesForEvent: (eventSlug: string) => GuestProfileRecord[];
  deleteGuestProfile: (id: string) => void;
  resetPhase2DemoData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function makeFunctions(names: EventFunctionName[], eventId: string, date: string, existing?: EventFunctionItem[]): EventFunctionItem[] {
  const unique = names.length > 0 ? Array.from(new Set(names)) : (["Wedding"] as EventFunctionName[]);
  return unique.map((name) => {
    const found = existing?.find((f) => f.name === name);
    return found ?? { id: `${eventId}-${name.toLowerCase()}`, name, date, photoCount: 0 };
  });
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [events, setEvents] = useState<StudioEvent[]>(() => buildSeedEvents());
  const [photos, setPhotos] = useState<PhotoItem[]>(() => buildSeedPhotos(buildSeedEvents()));
  const [guestProfiles, setGuestProfiles] = useState<GuestProfileRecord[]>([]);
  const [storageConnections, setStorageConnections] = useState<
    Record<StorageProviderId, StorageConnection>
  >(INITIAL_STORAGE_CONNECTIONS);
  const [uploadQueue, setUploadQueue] = useState<UploadItem[]>([]);
  const [uploadQueueOpen, setUploadQueueOpen] = useState(false);

  const objectUrlsRef = useRef<Set<string>>(new Set());
  const uploadTimersRef = useRef<Map<string, number>>(new Map());

  // Hydrate persisted demo data from localStorage
  useEffect(() => {
    try {
      const savedEvents = window.localStorage.getItem(STORAGE_KEYS.events);
      const parsedEvents: StudioEvent[] = savedEvents ? JSON.parse(savedEvents) : buildSeedEvents();
      setEvents(parsedEvents);

      const savedPhotos = window.localStorage.getItem(STORAGE_KEYS.photos);
      if (savedPhotos) {
        const parsedPhotos: PhotoItem[] = JSON.parse(savedPhotos);
        // Never keep dead ephemeral blob URLs after reload
        setPhotos(parsedPhotos.filter((p) => !p.isLocalEphemeral));
      } else {
        setPhotos(buildSeedPhotos(parsedEvents));
      }

      const savedGuests = window.localStorage.getItem(STORAGE_KEYS.guests);
      if (savedGuests) {
        setGuestProfiles(JSON.parse(savedGuests));
      }

      const savedConnections = window.localStorage.getItem(STORAGE_KEYS.connections);
      if (savedConnections) {
        setStorageConnections({
          ...INITIAL_STORAGE_CONNECTIONS,
          ...JSON.parse(savedConnections),
        });
      }
    } catch {
      const seed = buildSeedEvents();
      setEvents(seed);
      setPhotos(buildSeedPhotos(seed));
    }
    setHydrated(true);
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
    } catch {
      // Ignore storage quota errors
    }
  }, [events, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      // Only persist non-ephemeral manifest items so blob URLs never break after reload
      const persistable = photos.filter((p) => !p.isLocalEphemeral);
      window.localStorage.setItem(STORAGE_KEYS.photos, JSON.stringify(persistable));
    } catch {
      // Ignore quota errors
    }
  }, [photos, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.guests, JSON.stringify(guestProfiles));
    } catch {
      // Ignore quota errors
    }
  }, [guestProfiles, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.connections, JSON.stringify(storageConnections));
    } catch {
      // Ignore quota errors
    }
  }, [storageConnections, hydrated]);

  // Cleanup timers and blob URLs on unmount
  useEffect(() => {
    const timers = uploadTimersRef.current;
    const urls = objectUrlsRef.current;
    return () => {
      timers.forEach((id) => window.clearInterval(id));
      timers.clear();
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const stopTimer = useCallback((id: string) => {
    const existing = uploadTimersRef.current.get(id);
    if (existing !== undefined) {
      window.clearInterval(existing);
      uploadTimersRef.current.delete(id);
    }
  }, []);

  const runSimulatedUpload = useCallback(
    (id: string) => {
      stopTimer(id);
      setUploadQueue((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: "uploading", errorMessage: undefined } : item
        )
      );

      const timer = window.setInterval(() => {
        setUploadQueue((prev) => {
          const target = prev.find((item) => item.id === id);
          if (!target || target.status !== "uploading") {
            stopTimer(id);
            return prev;
          }

          const step = 12 + Math.floor(Math.random() * 14);
          const nextProgress = Math.min(100, target.progress + step);

          if (nextProgress >= 100) {
            stopTimer(id);
            // Add completed local preview item to the event photo library
            if (target.supported && target.previewUrl) {
              const newPhoto: PhotoItem = {
                id: `ph-local-${target.id}`,
                eventId: target.eventId,
                functionName: target.functionName,
                filename: target.fileName,
                alt: `Local preview of ${target.fileName}`,
                url: target.previewUrl,
                source: "Local Folder (Demo Preview)",
                sourceKind: target.sourceKind,
                fileType: target.mimeType || `image/${target.extension}`,
                fileSizeBytes: target.fileSizeBytes,
                width: target.width,
                height: target.height,
                sha256Short: target.sha256Short,
                isDuplicate: target.isDuplicate,
                uploadState: "ready",
                favorite: false,
                albumSelected: false,
                hidden: false,
                archived: false,
                capturedAt: new Date().toISOString(),
                isLocalEphemeral: true,
              };
              setPhotos((oldPhotos) =>
                oldPhotos.some((p) => p.id === newPhoto.id) ? oldPhotos : [newPhoto, ...oldPhotos]
              );
              setEvents((oldEvents) =>
                oldEvents.map((ev) =>
                  ev.id === target.eventId
                    ? { ...ev, photoCount: ev.photoCount + 1, updatedAt: new Date().toISOString() }
                    : ev
                )
              );
            }
            return prev.map((item) =>
              item.id === id ? { ...item, progress: 100, status: "completed" } : item
            );
          }

          return prev.map((item) =>
            item.id === id ? { ...item, progress: nextProgress } : item
          );
        });
      }, 240);

      uploadTimersRef.current.set(id, timer);
    },
    [stopTimer]
  );

  // Event CRUD
  const createEvent = useCallback((input: EventFormInput): StudioEvent => {
    const id = `evt-${Date.now().toString(36)}`;
    const now = new Date().toISOString();
    const newEvent: StudioEvent = {
      id,
      slug: createEventSlug(input.title),
      title: input.title.trim(),
      eventType: input.eventType,
      date: input.date,
      venueCity: input.venueCity.trim(),
      clientNames: input.clientNames.trim(),
      description: input.description.trim(),
      coverImage: input.coverImage,
      privacyMode: input.privacyMode,
      status: input.status,
      functions: makeFunctions(input.selectedFunctions, id, input.date),
      photoCount: 0,
      facesIndexed: 0,
      guestScans: 0,
      storageGb: 0,
      archived: input.status === "Archived",
      createdAt: now,
      updatedAt: now,
    };
    setEvents((prev) => [newEvent, ...prev]);
    return newEvent;
  }, []);

  const updateEvent = useCallback((id: string, input: Partial<EventFormInput>) => {
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== id) return ev;
        const nextStatus = input.status ?? ev.status;
        return {
          ...ev,
          ...(input.title !== undefined ? { title: input.title.trim() } : {}),
          ...(input.eventType !== undefined ? { eventType: input.eventType } : {}),
          ...(input.date !== undefined ? { date: input.date } : {}),
          ...(input.venueCity !== undefined ? { venueCity: input.venueCity.trim() } : {}),
          ...(input.clientNames !== undefined ? { clientNames: input.clientNames.trim() } : {}),
          ...(input.description !== undefined ? { description: input.description.trim() } : {}),
          ...(input.coverImage !== undefined ? { coverImage: input.coverImage } : {}),
          ...(input.privacyMode !== undefined ? { privacyMode: input.privacyMode } : {}),
          status: nextStatus,
          archived: nextStatus === "Archived" ? true : ev.archived && !input.status ? true : false,
          ...(input.selectedFunctions
            ? { functions: makeFunctions(input.selectedFunctions, ev.id, input.date ?? ev.date, ev.functions) }
            : {}),
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, []);

  const archiveEvent = useCallback((id: string, archived: boolean) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === id
          ? {
              ...ev,
              archived,
              status: archived ? "Archived" : "Ready",
              updatedAt: new Date().toISOString(),
            }
          : ev
      )
    );
  }, []);

  const deleteEvent = useCallback((id: string) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
    setPhotos((prev) => prev.filter((ph) => ph.eventId !== id));
  }, []);

  const getEventById = useCallback((id: string) => events.find((e) => e.id === id), [events]);
  const getEventBySlug = useCallback((slug: string) => events.find((e) => e.slug === slug), [events]);

  // Photo actions
  const togglePhotoFavorite = useCallback((id: string) => {
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)));
  }, []);

  const togglePhotoAlbumSelected = useCallback((id: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, albumSelected: !p.albumSelected } : p))
    );
  }, []);

  const deletePhoto = useCallback((id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const bulkUpdatePhotos = useCallback(
    (
      ids: string[],
      action: "favorite" | "unfavorite" | "album-select" | "hide" | "unhide" | "archive" | "delete"
    ) => {
      const idSet = new Set(ids);
      setPhotos((prev) => {
        if (action === "delete") return prev.filter((p) => !idSet.has(p.id));
        return prev.map((p) => {
          if (!idSet.has(p.id)) return p;
          switch (action) {
            case "favorite":
              return { ...p, favorite: true };
            case "unfavorite":
              return { ...p, favorite: false };
            case "album-select":
              return { ...p, albumSelected: true };
            case "hide":
              return { ...p, hidden: true };
            case "unhide":
              return { ...p, hidden: false };
            case "archive":
              return { ...p, archived: true };
            default:
              return p;
          }
        });
      });
    },
    []
  );

  // Storage connections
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

  // Upload queue (local preview simulation)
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
        photos
          .filter((p) => p.eventId === eventId && p.sha256Short)
          .map((p) => p.sha256Short!)
      );
      uploadQueue.forEach((q) => {
        if (q.eventId === eventId) {
          existingKeys.add(`${q.fileName.toLowerCase()}::${q.fileSizeBytes}`);
          if (q.sha256Short) existingHashes.add(q.sha256Short);
        }
      });

      const newItems: UploadItem[] = [];

      for (const file of files) {
        const check = checkSupportedImageFile(file);
        const key = `${file.name.toLowerCase()}::${file.size}`;
        const sha256Short = check.supported ? await computeShortSha256(file) : undefined;

        const isDupByHash = Boolean(sha256Short && existingHashes.has(sha256Short));
        const isDupByMeta = existingKeys.has(key);
        const isDuplicate = isDupByHash || isDupByMeta;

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
          duplicateReason: isDupByHash
            ? `Exact SHA-256 match (${sha256Short})`
            : isDupByMeta
              ? "Matching filename & size in this event"
              : undefined,
          supported: check.supported,
          addedAt: new Date().toISOString(),
          fileRef: file,
        });
      }

      setUploadQueue((prev) => [...newItems, ...prev]);
      return { added, unsupported, duplicates };
    },
    [photos, uploadQueue]
  );

  const startQueueItem = useCallback(
    (id: string) => {
      const target = uploadQueue.find((i) => i.id === id);
      if (!target || !target.supported) return;
      runSimulatedUpload(id);
    },
    [uploadQueue, runSimulatedUpload]
  );

  const pauseQueueItem = useCallback(
    (id: string) => {
      stopTimer(id);
      setUploadQueue((prev) =>
        prev.map((item) => (item.id === id && item.status === "uploading" ? { ...item, status: "paused" } : item))
      );
    },
    [stopTimer]
  );

  const resumeQueueItem = useCallback(
    (id: string) => {
      runSimulatedUpload(id);
    },
    [runSimulatedUpload]
  );

  const cancelQueueItem = useCallback(
    (id: string) => {
      stopTimer(id);
      setUploadQueue((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: "cancelled" } : item))
      );
    },
    [stopTimer]
  );

  const retryQueueItem = useCallback(
    (id: string) => {
      setUploadQueue((prev) =>
        prev.map((item) => (item.id === id ? { ...item, progress: 0, status: "queued", errorMessage: undefined } : item))
      );
      window.setTimeout(() => runSimulatedUpload(id), 80);
    },
    [runSimulatedUpload]
  );

  const removeQueueItem = useCallback(
    (id: string) => {
      stopTimer(id);
      setUploadQueue((prev) => prev.filter((item) => item.id !== id));
    },
    [stopTimer]
  );

  const startAllQueued = useCallback(() => {
    uploadQueue.forEach((item) => {
      if (item.supported && (item.status === "queued" || item.status === "paused")) {
        runSimulatedUpload(item.id);
      }
    });
  }, [uploadQueue, runSimulatedUpload]);

  const clearCompletedQueue = useCallback(() => {
    setUploadQueue((prev) => prev.filter((item) => item.status !== "completed" && item.status !== "cancelled"));
  }, []);

  // Guest profile CRUD
  const saveGuestProfile = useCallback(
    (profile: Omit<GuestProfileRecord, "id" | "createdAt">): GuestProfileRecord => {
      const record: GuestProfileRecord = {
        ...profile,
        id: `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setGuestProfiles((prev) => [record, ...prev]);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === profile.eventId ? { ...ev, guestScans: ev.guestScans + 1 } : ev
        )
      );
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

  const resetPhase2DemoData = useCallback(() => {
    const seed = buildSeedEvents();
    setEvents(seed);
    setPhotos(buildSeedPhotos(seed));
    setGuestProfiles([]);
    setStorageConnections(INITIAL_STORAGE_CONNECTIONS);
    setUploadQueue([]);
    try {
      Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore errors
    }
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        hydrated,
        events,
        photos,
        guestProfiles,
        storageConnections,
        uploadQueue,
        uploadQueueOpen,
        setUploadQueueOpen,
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
        resetPhase2DemoData,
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
