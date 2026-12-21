/**
 * Generated-shape TypeScript definitions matching:
 *   supabase/migrations/20261221000001_initial_schema.sql
 *
 * When a live Supabase project is linked, regenerate with:
 *   npx supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts
 */

export type PlatformRole = "USER" | "SUPER_ADMIN";
export type AccountStatus = "active" | "suspended" | "pending";
export type StudioRole = "Owner" | "Admin" | "Photographer" | "Editor" | "Assistant";
export type DbEventStatus = "Draft" | "Uploading" | "Processing" | "Ready" | "Archived" | "Failed";
export type DbPrivacyMode = "public-qr" | "link-only" | "name-required";
export type DbStorageProvider =
  | "supabase-managed"
  | "google-drive"
  | "local-folder"
  | "external-drive"
  | "nas"
  | "s3-compatible"
  | "custom-server";
export type DbSmtpEncryption = "none" | "starttls" | "ssl";

export interface DbProfile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  platform_role: PlatformRole;
  status: AccountStatus;
  password_set: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbStudio {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  status: AccountStatus;
  storage_quota_bytes: number;
  plan_tier: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface DbStudioMember {
  id: string;
  studio_id: string;
  user_id: string;
  role: StudioRole;
  invited_by: string | null;
  status: AccountStatus;
  created_at: string;
  updated_at: string;
}

export interface DbClient {
  id: string;
  studio_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  notes: string | null;
  status: AccountStatus;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface DbEvent {
  id: string;
  studio_id: string;
  client_id: string | null;
  slug: string;
  title: string;
  event_type: string;
  event_date: string | null;
  venue_city: string;
  client_names: string;
  description: string;
  cover_photo_url: string | null;
  privacy_mode: DbPrivacyMode;
  status: DbEventStatus;
  qr_enabled: boolean;
  qr_token: string;
  qr_rotated_at: string;
  is_demo_seed: boolean;
  photo_count: number;
  storage_used_bytes: number;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface DbEventStorageAssignment {
  id: string;
  studio_id: string;
  event_id: string;
  connection_id: string | null;
  provider: DbStorageProvider;
  object_prefix: string;
  external_folder_id: string | null;
  explicit_connection_reuse: boolean;
  status: "not-configured" | "disconnected" | "connected" | "error" | "revoked";
  last_verified_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbPlatformSmtpSettings {
  id: number;
  enabled: boolean;
  host: string | null;
  port: number | null;
  username: string | null;
  encrypted_password: string | null;
  encryption: DbSmtpEncryption;
  sender_name: string;
  sender_email: string | null;
  last_test_status: "untested" | "ok" | "failed";
  last_test_at: string | null;
  last_test_error: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface DbAuditLog {
  id: string;
  actor_user_id: string | null;
  actor_role: string | null;
  studio_id: string | null;
  event_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}
