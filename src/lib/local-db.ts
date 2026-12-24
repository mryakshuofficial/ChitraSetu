import { getManifestImageById, MANIFEST_IMAGES } from "./image-manifest";
import type { EventFunctionName, PhotoItem, StudioEvent } from "./events/event-types";

/**
 * Local Seed Database Layer
 * Activated ONLY when Supabase credentials are not configured in `.env.local`.
 * Automatically bypassed the moment live Supabase credentials are supplied.
 */

export interface LocalClientRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  eventsCount: number;
  totalPhotos: number;
  status: "Active" | "Upcoming" | "Completed";
}

export interface LocalTeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Photographer" | "Editor" | "Assistant";
  eventsAssigned: number;
  status: "Active" | "Invited";
  lastActive: string;
}

export const LOCAL_SEED_STORAGE_KEY = "chitrasetu_local_db_v1";

export const LOCAL_SEED_EVENTS: StudioEvent[] = [
  {
    id: "evt-01",
    slug: "aarav-priya-wedding-01",
    title: "Aarav & Priya Wedding",
    eventType: "Wedding",
    date: "18 February 2027",
    venueCity: "Ahmedabad, Gujarat",
    clientNames: "Aarav Desai & Priya Shah",
    description: "Multi-day wedding celebration across Haldi, Mehendi, Sangeet, Wedding ritual, and Reception.",
    coverImage: getManifestImageById("wedding-couple-01"),
    privacyMode: "public-qr",
    status: "Ready",
    functions: [
      { id: "evt-01-haldi", name: "Haldi", date: "17 February 2027", photoCount: 440 },
      { id: "evt-01-mehendi", name: "Mehendi", date: "17 February 2027", photoCount: 510 },
      { id: "evt-01-sangeet", name: "Sangeet", date: "17 February 2027", photoCount: 620 },
      { id: "evt-01-wedding", name: "Wedding", date: "18 February 2027", photoCount: 790 },
      { id: "evt-01-reception", name: "Reception", date: "18 February 2027", photoCount: 480 },
    ],
    photoCount: 2840,
    facesIndexed: 2180,
    guestScans: 412,
    storageGb: 24.6,
    archived: false,
    createdAt: "2026-12-12T09:00:00.000Z",
    updatedAt: "2026-12-20T09:00:00.000Z",
  },
  {
    id: "evt-02",
    slug: "rohan-ananya-mandap-02",
    title: "Rohan & Ananya Floral Mandap",
    eventType: "Wedding",
    date: "14 February 2027",
    venueCity: "Udaipur, Rajasthan",
    clientNames: "Rohan Kulkarni",
    description: "Destination wedding under a floral mandap overlooking Lake Pichola.",
    coverImage: getManifestImageById("wedding-mandap-01"),
    privacyMode: "name-required",
    status: "Ready",
    functions: [
      { id: "evt-02-haldi", name: "Haldi", date: "13 February 2027", photoCount: 520 },
      { id: "evt-02-wedding", name: "Wedding", date: "14 February 2027", photoCount: 1620 },
      { id: "evt-02-reception", name: "Reception", date: "14 February 2027", photoCount: 980 },
    ],
    photoCount: 3120,
    facesIndexed: 2490,
    guestScans: 528,
    storageGb: 28.4,
    archived: false,
    createdAt: "2026-12-08T09:00:00.000Z",
    updatedAt: "2026-12-18T09:00:00.000Z",
  },
  {
    id: "evt-03",
    slug: "meera-kabir-haldi-03",
    title: "Meera & Kabir Haldi Carnival",
    eventType: "Haldi & Mehendi",
    date: "11 February 2027",
    venueCity: "Jaipur, Rajasthan",
    clientNames: "Kabir Malhotra",
    description: "Daytime haldi and mehendi celebration with vibrant courtyard decor.",
    coverImage: getManifestImageById("haldi-celebration-01"),
    privacyMode: "public-qr",
    status: "Processing",
    functions: [
      { id: "evt-03-haldi", name: "Haldi", date: "11 February 2027", photoCount: 740 },
      { id: "evt-03-mehendi", name: "Mehendi", date: "11 February 2027", photoCount: 720 },
    ],
    photoCount: 1460,
    facesIndexed: 1120,
    guestScans: 286,
    storageGb: 13.8,
    archived: false,
    createdAt: "2026-12-05T09:00:00.000Z",
    updatedAt: "2026-12-16T09:00:00.000Z",
  },
  {
    id: "evt-04",
    slug: "dev-nisha-reception-04",
    title: "Dev & Nisha Garland Ceremony",
    eventType: "Reception",
    date: "04 February 2027",
    venueCity: "Surat, Gujarat",
    clientNames: "Dev Patel",
    description: "Evening garland exchange and grand reception.",
    coverImage: getManifestImageById("wedding-garland-01"),
    privacyMode: "link-only",
    status: "Ready",
    functions: [{ id: "evt-04-reception", name: "Reception", date: "04 February 2027", photoCount: 2290 }],
    photoCount: 2290,
    facesIndexed: 1840,
    guestScans: 344,
    storageGb: 19.2,
    archived: false,
    createdAt: "2026-11-28T09:00:00.000Z",
    updatedAt: "2026-12-14T09:00:00.000Z",
  },
  {
    id: "evt-05",
    slug: "vikram-sana-candid-05",
    title: "Vikram & Sana Candid Evening",
    eventType: "Pre-Wedding",
    date: "29 January 2027",
    venueCity: "Mumbai, Maharashtra",
    clientNames: "Vikram Nair",
    description: "Natural-light candid couple session across South Mumbai.",
    coverImage: getManifestImageById("wedding-candid-01"),
    privacyMode: "public-qr",
    status: "Ready",
    functions: [{ id: "evt-05-sangeet", name: "Sangeet", date: "29 January 2027", photoCount: 1640 }],
    photoCount: 1640,
    facesIndexed: 980,
    guestScans: 198,
    storageGb: 14.5,
    archived: false,
    createdAt: "2026-11-21T09:00:00.000Z",
    updatedAt: "2026-12-11T09:00:00.000Z",
  },
  {
    id: "evt-06",
    slug: "isha-arjun-mehendi-06",
    title: "Isha & Arjun Mehendi Morning",
    eventType: "Haldi & Mehendi",
    date: "22 January 2027",
    venueCity: "Pune, Maharashtra",
    clientNames: "Arjun Verma",
    description: "Colorful outdoor mehendi morning with family portraits.",
    coverImage: getManifestImageById("mehendi-group-01"),
    privacyMode: "public-qr",
    status: "Ready",
    functions: [{ id: "evt-06-mehendi", name: "Mehendi", date: "22 January 2027", photoCount: 1820 }],
    photoCount: 1820,
    facesIndexed: 1410,
    guestScans: 264,
    storageGb: 15.9,
    archived: false,
    createdAt: "2026-11-16T09:00:00.000Z",
    updatedAt: "2026-12-09T09:00:00.000Z",
  },
];

export const LOCAL_SEED_PHOTOS: PhotoItem[] = LOCAL_SEED_EVENTS.flatMap((ev, eIdx) => {
  const fnList: EventFunctionName[] = ev.functions.map((f) => f.name);
  return MANIFEST_IMAGES.slice(0, eIdx === 0 ? 6 : 4).map((img, i) => ({
    id: `local-ph-${ev.id}-${i + 1}`,
    eventId: ev.id,
    functionName: fnList[i % fnList.length] ?? "Wedding",
    filename: `CS_${ev.id.replace("evt-", "")}_${String(i + 1).padStart(2, "0")}.jpg`,
    alt: img.alt,
    url: MANIFEST_IMAGES[(eIdx + i) % MANIFEST_IMAGES.length].url,
    source: MANIFEST_IMAGES[(eIdx + i) % MANIFEST_IMAGES.length].source,
    sourceKind: "manifest-demo" as const,
    fileType: "image/jpeg",
    fileSizeBytes: (4.4 + ((eIdx + i) % 4) * 0.9) * 1024 * 1024,
    width: 1920,
    height: 1280,
    isDuplicate: false,
    uploadState: "ready" as const,
    favorite: i === 0,
    albumSelected: i < 2,
    hidden: false,
    archived: false,
    capturedAt: ev.updatedAt,
  }));
});

export const LOCAL_SEED_CLIENTS: LocalClientRecord[] = [
  { id: "cli-01", name: "Aarav Desai & Priya Shah", email: "aarav.priya@example.com", phone: "+91 98250 44120", city: "Ahmedabad", eventsCount: 3, totalPhotos: 4120, status: "Active" },
  { id: "cli-02", name: "Rohan Kulkarni", email: "rohan.k@example.com", phone: "+91 98201 77832", city: "Udaipur", eventsCount: 2, totalPhotos: 3640, status: "Active" },
  { id: "cli-03", name: "Kabir Malhotra", email: "kabir.m@example.com", phone: "+91 99100 55210", city: "Jaipur", eventsCount: 2, totalPhotos: 2480, status: "Upcoming" },
  { id: "cli-04", name: "Dev Patel", email: "dev.patel@example.com", phone: "+91 98791 33409", city: "Surat", eventsCount: 1, totalPhotos: 2290, status: "Completed" },
  { id: "cli-05", name: "Vikram Nair", email: "vikram.nair@example.com", phone: "+91 98192 66411", city: "Mumbai", eventsCount: 1, totalPhotos: 1640, status: "Active" },
];

export const LOCAL_SEED_TEAM: LocalTeamMember[] = [
  { id: "tm-01", name: "Yash Mehta", email: "yash@lenscraftstudio.in", role: "Owner", eventsAssigned: 24, status: "Active", lastActive: "Online now" },
  { id: "tm-02", name: "Riya Joshi", email: "riya@lenscraftstudio.in", role: "Photographer", eventsAssigned: 14, status: "Active", lastActive: "18 min ago" },
  { id: "tm-03", name: "Karan Bhatt", email: "karan@lenscraftstudio.in", role: "Editor", eventsAssigned: 19, status: "Active", lastActive: "2 hours ago" },
  { id: "tm-04", name: "Sneha Iyer", email: "sneha@lenscraftstudio.in", role: "Assistant", eventsAssigned: 6, status: "Invited", lastActive: "Invite pending" },
];

export const LOCAL_SEED_UPLOAD_SERIES = [
  { label: "Wk 1", uploads: 1420 },
  { label: "Wk 2", uploads: 2180 },
  { label: "Wk 3", uploads: 1890 },
  { label: "Wk 4", uploads: 2840 },
  { label: "Wk 5", uploads: 2460 },
  { label: "Wk 6", uploads: 3120 },
];

export const LOCAL_SEED_ACTIVITY = [
  { id: "act-1", action: "event.published", target_type: "Aarav & Priya Wedding", created_at: "2026-12-22T11:20:00.000Z" },
  { id: "act-2", action: "photos.batch_uploaded", target_type: "Rohan & Ananya Floral Mandap", created_at: "2026-12-21T16:40:00.000Z" },
  { id: "act-3", action: "event.qr_generated", target_type: "Meera & Kabir Haldi Carnival", created_at: "2026-12-20T10:15:00.000Z" },
  { id: "act-4", action: "album.selection_updated", target_type: "Dev & Nisha Garland Ceremony", created_at: "2026-12-19T14:05:00.000Z" },
];

export const LOCAL_SEED_ADMIN_SNAPSHOT = {
  metrics: {
    studiosCount: 12,
    newStudios30d: 4,
    usersCount: 38,
    eventsCount: 46,
    photosCount: 13170,
    totalStorageBytes: 116.4 * 1024 * 1024 * 1024,
  },
  charts: {
    studioGrowth: [
      { label: "Aug 26", count: 2 },
      { label: "Sep 26", count: 4 },
      { label: "Oct 26", count: 6 },
      { label: "Nov 26", count: 8 },
      { label: "Dec 26", count: 12 },
    ],
    userGrowth: [
      { label: "Aug 26", count: 7 },
      { label: "Sep 26", count: 13 },
      { label: "Oct 26", count: 21 },
      { label: "Nov 26", count: 29 },
      { label: "Dec 26", count: 38 },
    ],
    eventGrowth: [
      { label: "Aug 26", count: 6 },
      { label: "Sep 26", count: 9 },
      { label: "Oct 26", count: 11 },
      { label: "Nov 26", count: 10 },
      { label: "Dec 26", count: 10 },
    ],
    storageSeries: [
      { label: "Aug 26", gb: 18.4 },
      { label: "Sep 26", gb: 39.2 },
      { label: "Oct 26", gb: 64.8 },
      { label: "Nov 26", gb: 91.5 },
      { label: "Dec 26", gb: 116.4 },
    ],
    eventCategories: [
      { name: "Wedding", count: 22 },
      { name: "Haldi & Mehendi", count: 11 },
      { name: "Pre-Wedding", count: 7 },
      { name: "Reception", count: 4 },
      { name: "Corporate", count: 2 },
    ],
    storageProviders: [
      { provider: "supabase-managed", count: 31 },
      { provider: "google-drive", count: 11 },
      { provider: "local-folder", count: 4 },
    ],
  },
  studios: [
    { id: "st-1", name: "LensCraft Studio", status: "active", plan_tier: "pro", created_at: "2026-12-01T09:00:00.000Z" },
    { id: "st-2", name: "Velvet Frame Weddings", status: "active", plan_tier: "standard", created_at: "2026-11-22T09:00:00.000Z" },
    { id: "st-3", name: "Loom & Light Films", status: "active", plan_tier: "pro", created_at: "2026-11-10T09:00:00.000Z" },
    { id: "st-4", name: "Kala Drishti Photography", status: "active", plan_tier: "standard", created_at: "2026-10-28T09:00:00.000Z" },
  ],
  logs: [
    { id: "l-1", action: "studio.created", target_type: "studios", actor_role: "Owner", created_at: "2026-12-22T12:10:00.000Z" },
    { id: "l-2", action: "event.storage.assigned", target_type: "event_storage_assignments", actor_role: "Owner", created_at: "2026-12-21T16:40:00.000Z" },
    { id: "l-3", action: "platform.settings.viewed", target_type: "platform_settings", actor_role: "SUPER_ADMIN", created_at: "2026-12-20T09:30:00.000Z" },
  ],
};
