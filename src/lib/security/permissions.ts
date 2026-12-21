import type { PlatformRole, StudioRole } from "@/lib/supabase/database.types";

export const ALLOWED_UPLOAD_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/tiff",
]);

export const MAX_UPLOAD_BYTES = 80 * 1024 * 1024; // 80 MiB

export const STUDIO_PERMISSION_MATRIX: Record<
  StudioRole,
  {
    manageStudio: boolean;
    manageMembers: boolean;
    manageStorage: boolean;
    createEditEvents: boolean;
    deleteEvents: boolean;
    uploadPhotos: boolean;
    publishToGuest: boolean;
    viewAuditLogs: boolean;
  }
> = {
  Owner: {
    manageStudio: true,
    manageMembers: true,
    manageStorage: true,
    createEditEvents: true,
    deleteEvents: true,
    uploadPhotos: true,
    publishToGuest: true,
    viewAuditLogs: true,
  },
  Admin: {
    manageStudio: true,
    manageMembers: true,
    manageStorage: true,
    createEditEvents: true,
    deleteEvents: true,
    uploadPhotos: true,
    publishToGuest: true,
    viewAuditLogs: true,
  },
  Photographer: {
    manageStudio: false,
    manageMembers: false,
    manageStorage: true,
    createEditEvents: true,
    deleteEvents: false,
    uploadPhotos: true,
    publishToGuest: true,
    viewAuditLogs: false,
  },
  Editor: {
    manageStudio: false,
    manageMembers: false,
    manageStorage: false,
    createEditEvents: false,
    deleteEvents: false,
    uploadPhotos: true,
    publishToGuest: false,
    viewAuditLogs: false,
  },
  Assistant: {
    manageStudio: false,
    manageMembers: false,
    manageStorage: false,
    createEditEvents: false,
    deleteEvents: false,
    uploadPhotos: false,
    publishToGuest: false,
    viewAuditLogs: false,
  },
};

export function canPerformStudioAction(
  role: StudioRole | null | undefined,
  action: keyof (typeof STUDIO_PERMISSION_MATRIX)["Owner"]
): boolean {
  if (!role) return false;
  return Boolean(STUDIO_PERMISSION_MATRIX[role]?.[action]);
}

export function isSuperAdminRole(role: PlatformRole | null | undefined): boolean {
  return role === "SUPER_ADMIN";
}

export function sanitizeObjectFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? "upload.jpg";
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/\.{2,}/g, ".")
    .replace(/^-+|-+$/g, "");
  return cleaned.slice(0, 120) || "upload.jpg";
}

/**
 * Generates strictly isolated per-studio, per-event storage object keys:
 *   studio/{studioId}/event/{eventId}/{prefix}/{timestamp}-{safeFilename}
 */
export function buildEventStoragePath(params: {
  studioId: string;
  eventId: string;
  prefix: "originals" | "previews" | "thumbnails" | "exports";
  filename: string;
}): string {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(params.studioId) || !uuidRegex.test(params.eventId)) {
    throw new Error("Invalid studioId or eventId for storage path isolation.");
  }
  const safeName = sanitizeObjectFilename(params.filename);
  const stamp = Date.now().toString(36);
  return `studio/${params.studioId}/event/${params.eventId}/${params.prefix}/${stamp}-${safeName}`;
}

export function validatePathBelongsToEvent(
  objectKey: string,
  studioId: string,
  eventId: string
): boolean {
  const expectedPrefix = `studio/${studioId}/event/${eventId}/`;
  return objectKey.startsWith(expectedPrefix) && !objectKey.includes("..");
}
