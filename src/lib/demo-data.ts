/**
 * Type definitions kept for shared dashboard components.
 * All hardcoded fake/demo arrays have been removed.
 * Live data is loaded strictly from PostgreSQL via Supabase APIs.
 */

import type { ManifestImage } from "./image-manifest";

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
  role: "Owner" | "Admin" | "Photographer" | "Editor" | "Assistant";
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
