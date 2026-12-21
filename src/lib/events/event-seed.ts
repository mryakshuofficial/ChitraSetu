import { MANIFEST_IMAGES } from "@/lib/image-manifest";
import { DEMO_EVENTS } from "@/lib/demo-data";
import type {
  EventFunctionItem,
  EventLifecycleStatus,
  PhotoItem,
  StudioEvent,
} from "./event-types";

function mapInitialStatus(old: string): EventLifecycleStatus {
  if (old === "Indexing") return "Processing";
  if (old === "Draft") return "Draft";
  return "Ready";
}

function makeSlug(id: string, title: string): string {
  const base = title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  return `${base}-${id.replace("evt-", "")}`;
}

function defaultFunctionsFor(evId: string, category: string, totalPhotos: number, date: string): EventFunctionItem[] {
  if (category === "Wedding") {
    return [
      { id: `${evId}-haldi`, name: "Haldi", date, photoCount: Math.round(totalPhotos * 0.16) },
      { id: `${evId}-mehendi`, name: "Mehendi", date, photoCount: Math.round(totalPhotos * 0.18) },
      { id: `${evId}-sangeet`, name: "Sangeet", date, photoCount: Math.round(totalPhotos * 0.22) },
      { id: `${evId}-wedding`, name: "Wedding", date, photoCount: Math.round(totalPhotos * 0.28) },
      { id: `${evId}-reception`, name: "Reception", date, photoCount: Math.round(totalPhotos * 0.16) },
    ];
  }
  if (category === "Haldi & Mehendi") {
    return [
      { id: `${evId}-haldi`, name: "Haldi", date, photoCount: Math.round(totalPhotos * 0.5) },
      { id: `${evId}-mehendi`, name: "Mehendi", date, photoCount: Math.round(totalPhotos * 0.5) },
    ];
  }
  if (category === "Reception") {
    return [{ id: `${evId}-reception`, name: "Reception", date, photoCount: totalPhotos }];
  }
  return [{ id: `${evId}-wedding`, name: "Wedding", date, photoCount: totalPhotos }];
}

export function buildSeedEvents(): StudioEvent[] {
  const now = "2026-12-20T09:00:00.000Z";
  return DEMO_EVENTS.map((ev, index) => ({
    id: ev.id,
    slug: makeSlug(ev.id, ev.title),
    title: ev.title,
    eventType: ev.category,
    date: ev.date,
    venueCity: ev.location,
    clientNames: ev.clientName,
    description:
      index === 0
        ? "Full multi-day wedding celebration captured across Haldi, Mehendi, Sangeet, Wedding ritual, and Reception."
        : `${ev.category} coverage captured in ${ev.location} with QR-ready guest gallery preview.`,
    coverImage: ev.coverImage,
    privacyMode: index % 3 === 0 ? "public-qr" : index % 3 === 1 ? "name-required" : "link-only",
    status: mapInitialStatus(ev.status),
    functions: defaultFunctionsFor(ev.id, ev.category, ev.photos, ev.date),
    photoCount: ev.photos,
    facesIndexed: ev.facesIndexed,
    guestScans: ev.guestScans,
    storageGb: ev.storageGb,
    archived: false,
    createdAt: now,
    updatedAt: now,
  }));
}

export function buildSeedPhotos(events: StudioEvent[]): PhotoItem[] {
  const fnCycle = ["Haldi", "Mehendi", "Sangeet", "Wedding", "Reception"] as const;
  const photos: PhotoItem[] = [];

  events.forEach((ev, eIdx) => {
    // Seed 3-4 representative manifest photos per event (no extra external URLs)
    const count = eIdx === 0 ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const img = MANIFEST_IMAGES[(eIdx + i) % MANIFEST_IMAGES.length];
      const fn = ev.functions[i % ev.functions.length]?.name ?? fnCycle[i % fnCycle.length];
      photos.push({
        id: `ph-${ev.id}-${i + 1}`,
        eventId: ev.id,
        functionName: fn,
        filename: `CS_${ev.id.replace("evt-", "")}_${fn.toLowerCase()}_0${i + 1}.jpg`,
        alt: img.alt,
        url: img.url,
        source: img.source,
        sourceKind: "manifest-demo",
        fileType: "image/jpeg",
        fileSizeBytes: (4.2 + ((eIdx + i) % 5) * 0.8) * 1024 * 1024,
        width: 1920,
        height: 1280,
        isDuplicate: false,
        uploadState: ev.status === "Draft" ? "queued" : "ready",
        favorite: i === 0,
        albumSelected: i < 2,
        hidden: false,
        archived: false,
        capturedAt: new Date(Date.UTC(2027, 1, 18 - eIdx, 10 + i, 15)).toISOString(),
      });
    }
  });

  return photos;
}
