import rawDesignSystem from "../../design-system.json";
import { getManifestImageById, type ManifestImage } from "./image-manifest";

export type EventStatus = "Ready" | "Indexing" | "Draft";
export type EventCategory = "Wedding" | "Pre-Wedding" | "Haldi & Mehendi" | "Reception" | "Corporate";

export interface EventRecord {
  id: string;
  title: string;
  clientName: string;
  category: EventCategory;
  date: string;
  location: string;
  photos: number;
  facesIndexed: number;
  guestScans: number;
  status: EventStatus;
  coverImage: ManifestImage;
  storageGb: number;
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: "upload" | "indexing" | "qr" | "album" | "team";
}

export interface UploadSeriesPoint {
  label: string;
  uploads: number;
  indexed: number;
}

export interface CategorySlice {
  name: EventCategory;
  count: number;
  percentage: number;
  colorVar: string;
}

export interface StorageBreakdownItem {
  id: string;
  label: string;
  usedGb: number;
  sharePercent: number;
  colorVar: string;
  description: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  eventsCount: number;
  totalPhotos: number;
  lastEventDate: string;
  status: "Active" | "Completed" | "Upcoming";
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Lead Photographer" | "Editor" | "Assistant";
  eventsAssigned: number;
  status: "Active" | "Invited";
  lastActive: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
}

/** Exact summary card values from design-system.json */
export const DASHBOARD_SUMMARY_CARDS = rawDesignSystem.designSystem
  ? rawDesignSystem.dashboardContent.summaryCards
  : [];

export const STORAGE_QUOTA = {
  usedGb: 186,
  totalGb: 500,
  availableGb: 314,
  usedPercent: 37.2,
} as const;

export const DEMO_EVENTS: EventRecord[] = [
  {
    id: "evt-01",
    title: rawDesignSystem.dashboardContent.sampleEvent.title, // "Aarav & Priya Wedding"
    clientName: "Aarav Desai & Priya Shah",
    category: "Wedding",
    date: rawDesignSystem.dashboardContent.sampleEvent.date, // "18 February 2027"
    location: rawDesignSystem.dashboardContent.sampleEvent.location, // "Ahmedabad, Gujarat"
    photos: rawDesignSystem.dashboardContent.sampleEvent.photos, // 2840
    facesIndexed: 2180,
    guestScans: 412,
    status: "Ready",
    coverImage: getManifestImageById("wedding-couple-01"),
    storageGb: 24.6,
  },
  {
    id: "evt-02",
    title: "Rohan & Ananya Floral Mandap",
    clientName: "Rohan Kulkarni",
    category: "Wedding",
    date: "14 February 2027",
    location: "Udaipur, Rajasthan",
    photos: 3120,
    facesIndexed: 2490,
    guestScans: 528,
    status: "Ready",
    coverImage: getManifestImageById("wedding-mandap-01"),
    storageGb: 28.4,
  },
  {
    id: "evt-03",
    title: "Meera & Kabir Haldi Carnival",
    clientName: "Kabir Malhotra",
    category: "Haldi & Mehendi",
    date: "11 February 2027",
    location: "Jaipur, Rajasthan",
    photos: 1460,
    facesIndexed: 1120,
    guestScans: 286,
    status: "Indexing",
    coverImage: getManifestImageById("haldi-celebration-01"),
    storageGb: 13.8,
  },
  {
    id: "evt-04",
    title: "Dev & Nisha Garland Ceremony",
    clientName: "Dev Patel",
    category: "Reception",
    date: "04 February 2027",
    location: "Surat, Gujarat",
    photos: 2290,
    facesIndexed: 1840,
    guestScans: 344,
    status: "Ready",
    coverImage: getManifestImageById("wedding-garland-01"),
    storageGb: 19.2,
  },
  {
    id: "evt-05",
    title: "Vikram & Sana Candid Evening",
    clientName: "Vikram Nair",
    category: "Pre-Wedding",
    date: "29 January 2027",
    location: "Mumbai, Maharashtra",
    photos: 1640,
    facesIndexed: 980,
    guestScans: 198,
    status: "Indexing",
    coverImage: getManifestImageById("wedding-candid-01"),
    storageGb: 14.5,
  },
  {
    id: "evt-06",
    title: "Isha & Arjun Mehendi Morning",
    clientName: "Arjun Verma",
    category: "Haldi & Mehendi",
    date: "22 January 2027",
    location: "Pune, Maharashtra",
    photos: 1820,
    facesIndexed: 1410,
    guestScans: 264,
    status: "Ready",
    coverImage: getManifestImageById("mehendi-group-01"),
    storageGb: 15.9,
  },
  {
    id: "evt-07",
    title: "Tanvi & Siddharth Traditional Rituals",
    clientName: "Siddharth Rao",
    category: "Wedding",
    date: "16 January 2027",
    location: "Vadodara, Gujarat",
    photos: 2540,
    facesIndexed: 0,
    guestScans: 0,
    status: "Draft",
    coverImage: getManifestImageById("wedding-ritual-02"),
    storageGb: 21.1,
  },
];

export const UPLOAD_ACTIVITY_SERIES: Record<"7D" | "30D" | "90D", UploadSeriesPoint[]> = {
  "7D": [
    { label: "Mon", uploads: 640, indexed: 580 },
    { label: "Tue", uploads: 920, indexed: 810 },
    { label: "Wed", uploads: 780, indexed: 740 },
    { label: "Thu", uploads: 1340, indexed: 1180 },
    { label: "Fri", uploads: 1560, indexed: 1390 },
    { label: "Sat", uploads: 2120, indexed: 1860 },
    { label: "Sun", uploads: 1840, indexed: 1620 },
  ],
  "30D": [
    { label: "Wk 1", uploads: 4820, indexed: 4210 },
    { label: "Wk 2", uploads: 6140, indexed: 5380 },
    { label: "Wk 3", uploads: 5490, indexed: 4920 },
    { label: "Wk 4", uploads: 8360, indexed: 7410 },
    { label: "Wk 5", uploads: 7120, indexed: 6390 },
    { label: "Wk 6", uploads: 9440, indexed: 8250 },
  ],
  "90D": [
    { label: "Sep", uploads: 11200, indexed: 9600 },
    { label: "Oct", uploads: 14800, indexed: 12900 },
    { label: "Nov", uploads: 18400, indexed: 15700 },
    { label: "Dec", uploads: 22190, indexed: 18940 },
  ],
};

export const EVENTS_BY_CATEGORY: CategorySlice[] = [
  { name: "Wedding", count: 10, percentage: 42, colorVar: "var(--cs-chart-1)" },
  { name: "Haldi & Mehendi", count: 5, percentage: 21, colorVar: "var(--cs-chart-2)" },
  { name: "Pre-Wedding", count: 4, percentage: 17, colorVar: "var(--cs-chart-3)" },
  { name: "Reception", count: 3, percentage: 12, colorVar: "var(--cs-chart-4)" },
  { name: "Corporate", count: 2, percentage: 8, colorVar: "var(--cs-chart-5)" },
];

/** Sums strictly to 186 GB used of 500 GB total */
export const STORAGE_BREAKDOWN: StorageBreakdownItem[] = [
  {
    id: "st-raw",
    label: "Event Originals (RAW & JPEG)",
    usedGb: 112,
    sharePercent: 60.2,
    colorVar: "var(--cs-chart-1)",
    description: "Full-resolution uploads across 24 events",
  },
  {
    id: "st-thumb",
    label: "Optimized Previews & Web",
    usedGb: 34,
    sharePercent: 18.3,
    colorVar: "var(--cs-chart-2)",
    description: "Fast-loading mobile gallery assets",
  },
  {
    id: "st-index",
    label: "Face Index Cache (Demo)",
    usedGb: 22,
    sharePercent: 11.8,
    colorVar: "var(--cs-chart-3)",
    description: "Placeholder quota for AI indexing metadata",
  },
  {
    id: "st-export",
    label: "Album Selections & ZIPs",
    usedGb: 18,
    sharePercent: 9.7,
    colorVar: "var(--cs-chart-4)",
    description: "Client-approved print and download packages",
  },
];

export const RECENT_ACTIVITY: ActivityItem[] = [
  {
    id: "act-1",
    title: "2,840 photos ready in Aarav & Priya Wedding",
    description: "Gallery status updated to Ready for guest QR preview.",
    timestamp: "12 min ago",
    type: "upload",
  },
  {
    id: "act-2",
    title: "Demo face indexing completed",
    description: "2,180 faces mapped in simulated local index.",
    timestamp: "46 min ago",
    type: "indexing",
  },
  {
    id: "act-3",
    title: "Event QR card downloaded",
    description: "Rohan & Ananya Floral Mandap print kit exported.",
    timestamp: "2 hours ago",
    type: "qr",
  },
  {
    id: "act-4",
    title: "Album shortlist updated",
    description: "Client approved 84 favorites for print proofing.",
    timestamp: "5 hours ago",
    type: "album",
  },
  {
    id: "act-5",
    title: "Team member invited",
    description: "Riya Joshi added as Lead Photographer (demo).",
    timestamp: "Yesterday",
    type: "team",
  },
];

export const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "not-1",
    title: "Upload batch complete (Demo)",
    detail: "Aarav & Priya Wedding now displays 2,840 photos.",
    time: "12m ago",
    read: false,
  },
  {
    id: "not-2",
    title: "Indexing preview paused",
    detail: "Meera & Kabir Haldi Carnival is waiting at 77% in demo queue.",
    time: "1h ago",
    read: false,
  },
  {
    id: "not-3",
    title: "Storage milestone reached",
    detail: "Your workspace is at 37% capacity (186 GB of 500 GB).",
    time: "1d ago",
    read: true,
  },
];

export const DEMO_CLIENTS: ClientRecord[] = [
  {
    id: "cli-1",
    name: "Aarav Desai & Priya Shah",
    email: "aarav.priya@example.com",
    phone: "+91 98250 44120",
    city: "Ahmedabad",
    eventsCount: 3,
    totalPhotos: 4120,
    lastEventDate: "18 Feb 2027",
    status: "Active",
  },
  {
    id: "cli-2",
    name: "Rohan Kulkarni",
    email: "rohan.k@example.com",
    phone: "+91 98201 77832",
    city: "Udaipur",
    eventsCount: 2,
    totalPhotos: 3640,
    lastEventDate: "14 Feb 2027",
    status: "Active",
  },
  {
    id: "cli-3",
    name: "Kabir Malhotra",
    email: "kabir.m@example.com",
    phone: "+91 99100 55210",
    city: "Jaipur",
    eventsCount: 2,
    totalPhotos: 2480,
    lastEventDate: "11 Feb 2027",
    status: "Upcoming",
  },
  {
    id: "cli-4",
    name: "Dev Patel",
    email: "dev.patel@example.com",
    phone: "+91 98791 33409",
    city: "Surat",
    eventsCount: 1,
    totalPhotos: 2290,
    lastEventDate: "04 Feb 2027",
    status: "Completed",
  },
  {
    id: "cli-5",
    name: "Vikram Nair",
    email: "vikram.nair@example.com",
    phone: "+91 98192 66411",
    city: "Mumbai",
    eventsCount: 1,
    totalPhotos: 1640,
    lastEventDate: "29 Jan 2027",
    status: "Active",
  },
];

export const DEMO_TEAM: TeamMember[] = [
  {
    id: "tm-1",
    name: "Yash Mehta",
    email: "yash@lenscraftstudio.in",
    role: "Owner",
    eventsAssigned: 24,
    status: "Active",
    lastActive: "Online now",
  },
  {
    id: "tm-2",
    name: "Riya Joshi",
    email: "riya@lenscraftstudio.in",
    role: "Lead Photographer",
    eventsAssigned: 14,
    status: "Active",
    lastActive: "18 min ago",
  },
  {
    id: "tm-3",
    name: "Karan Bhatt",
    email: "karan@lenscraftstudio.in",
    role: "Editor",
    eventsAssigned: 19,
    status: "Active",
    lastActive: "2 hours ago",
  },
  {
    id: "tm-4",
    name: "Sneha Iyer",
    email: "sneha@lenscraftstudio.in",
    role: "Assistant",
    eventsAssigned: 6,
    status: "Invited",
    lastActive: "Invite pending",
  },
];
