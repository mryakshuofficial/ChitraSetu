import type { PhotoItem, StudioEvent } from "./event-types";

/**
 * Automatic demo seeding is disabled for production cleanliness.
 * Empty workspaces must start with 0 events and 0 photos.
 */
export function buildSeedEvents(): StudioEvent[] {
  return [];
}

export function buildSeedPhotos(): PhotoItem[] {
  return [];
}
