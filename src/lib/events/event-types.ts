import type { ManifestImage } from "@/lib/image-manifest";

export type EventLifecycleStatus =
  | "Draft"
  | "Uploading"
  | "Processing"
  | "Ready"
  | "Archived"
  | "Failed";

export type EventType =
  | "Wedding"
  | "Pre-Wedding"
  | "Haldi & Mehendi"
  | "Reception"
  | "Corporate";

export type EventFunctionName =
  | "Haldi"
  | "Mehendi"
  | "Sangeet"
  | "Wedding"
  | "Reception";

export type EventPrivacyMode = "public-qr" | "link-only" | "name-required";

export interface EventFunctionItem {
  id: string;
  name: EventFunctionName;
  date: string;
  photoCount: number;
}

export interface StudioEvent {
  id: string;
  slug: string;
  title: string;
  eventType: EventType;
  date: string; // Display or ISO YYYY-MM-DD
  venueCity: string;
  clientNames: string;
  description: string;
  coverImage: ManifestImage;
  privacyMode: EventPrivacyMode;
  status: EventLifecycleStatus;
  functions: EventFunctionItem[];
  photoCount: number;
  facesIndexed: number;
  guestScans: number;
  storageGb: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PhotoUploadState =
  | "ready"
  | "queued"
  | "uploading"
  | "paused"
  | "failed"
  | "cancelled";

export type PhotoSourceKind =
  | "manifest-demo"
  | "local-folder"
  | "external-drive"
  | "file-picker";

export interface PhotoItem {
  id: string;
  eventId: string;
  functionName?: EventFunctionName;
  filename: string;
  alt: string;
  url: string; // Manifest URL or local object URL (ephemeral)
  source: string;
  sourceKind: PhotoSourceKind;
  fileType: string; // e.g. "image/jpeg"
  fileSizeBytes: number;
  width?: number;
  height?: number;
  sha256Short?: string;
  isDuplicate: boolean;
  duplicateOfId?: string;
  uploadState: PhotoUploadState;
  favorite: boolean;
  albumSelected: boolean;
  hidden: boolean;
  archived: boolean;
  capturedAt: string; // ISO date string
  isLocalEphemeral?: boolean;
  facesDetected?: number;
  faceIndexedAt?: string | null;
  publishedToGuest?: boolean;
}

export interface GuestProfileRecord {
  id: string;
  eventId: string;
  eventSlug: string;
  displayName: string;
  authProvider: "manual-demo" | "google";
  /** Never store raw OAuth access/refresh tokens in browser storage */
  providerSubject?: string;
  consentGranted: boolean;
  consentVersion: string;
  consentTimestamp: string;
  createdAt: string;
}

/** Public-safe subset exposed to `/guest/[slug]` routes — never leaks studio internals */
export interface PublicEventSnapshot {
  id: string;
  slug: string;
  title: string;
  eventType: EventType;
  date: string;
  venueCity: string;
  clientNames: string;
  description: string;
  coverImage: ManifestImage;
  privacyMode: EventPrivacyMode;
  status: EventLifecycleStatus;
  functions: EventFunctionItem[];
}

export const EVENT_FUNCTION_OPTIONS: EventFunctionName[] = [
  "Haldi",
  "Mehendi",
  "Sangeet",
  "Wedding",
  "Reception",
];

export const EVENT_STATUS_OPTIONS: EventLifecycleStatus[] = [
  "Draft",
  "Uploading",
  "Processing",
  "Ready",
  "Archived",
  "Failed",
];

export const EVENT_PRIVACY_LABELS: Record<EventPrivacyMode, { label: string; description: string }> = {
  "public-qr": {
    label: "Public QR Access",
    description: "Any guest who scans the event QR can view after consenting.",
  },
  "link-only": {
    label: "Direct Link Only",
    description: "Hidden from listings; accessible only with the exact event link.",
  },
  "name-required": {
    label: "Guest Name Required",
    description: "Guests must provide a display name and consent before browsing.",
  },
};

export function createEventSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "event"}-${suffix}`;
}

export function toPublicEventSnapshot(ev: StudioEvent): PublicEventSnapshot {
  return {
    id: ev.id,
    slug: ev.slug,
    title: ev.title,
    eventType: ev.eventType,
    date: ev.date,
    venueCity: ev.venueCity,
    clientNames: ev.clientNames,
    description: ev.description,
    coverImage: ev.coverImage,
    privacyMode: ev.privacyMode,
    status: ev.status,
    functions: ev.functions,
  };
}
