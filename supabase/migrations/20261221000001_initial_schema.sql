-- =============================================================================
-- ChitraSetu — Phase 3 Production Multi-Tenant Schema
-- Migration 00001: Core tables, enums, constraints, triggers, and indexes
--
-- Tenant Hierarchy:
--   Studio (workspace) -> Clients -> Events (isolated security & storage boundary)
--
-- Platform Super Admin:
--   Isolated via profiles.platform_role ('USER' | 'SUPER_ADMIN').
--   Public signup CANNOT set SUPER_ADMIN (enforced by trigger in migration 00002).
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.platform_role as enum ('USER', 'SUPER_ADMIN');
create type public.account_status as enum ('active', 'suspended', 'pending');
create type public.studio_role as enum ('Owner', 'Admin', 'Photographer', 'Editor', 'Assistant');
create type public.event_status as enum ('Draft', 'Uploading', 'Processing', 'Ready', 'Archived', 'Failed');
create type public.event_privacy_mode as enum ('public-qr', 'link-only', 'name-required');
create type public.storage_provider_type as enum (
  'supabase-managed',
  'google-drive',
  'local-folder',
  'external-drive',
  'nas',
  's3-compatible',
  'custom-server'
);
create type public.storage_connection_status as enum (
  'not-configured',
  'disconnected',
  'connected',
  'error',
  'revoked'
);
create type public.upload_batch_status as enum ('queued', 'uploading', 'paused', 'completed', 'failed', 'cancelled');
create type public.photo_status as enum ('queued', 'uploading', 'processing', 'ready', 'hidden', 'archived', 'failed');
create type public.face_job_status as enum ('queued', 'processing', 'completed', 'failed', 'unavailable');
create type public.smtp_encryption as enum ('none', 'starttls', 'ssl');

-- ---------------------------------------------------------------------------
-- Helper trigger: updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text,
  phone text,
  avatar_url text,
  platform_role public.platform_role not null default 'USER',
  status public.account_status not null default 'active',
  password_set boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_platform_role on public.profiles(platform_role);
create index idx_profiles_status on public.profiles(status);
create unique index idx_profiles_email_unique on public.profiles(lower(email)) where email is not null;
create unique index idx_profiles_phone_unique on public.profiles(phone) where phone is not null;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Studios / Workspaces
-- ---------------------------------------------------------------------------
create table public.studios (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  slug text not null unique,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  status public.account_status not null default 'active',
  storage_quota_bytes bigint not null default 536870912000, -- 500 GB default quota
  plan_tier text not null default 'standard',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create index idx_studios_owner_id on public.studios(owner_id);
create index idx_studios_status on public.studios(status);
create index idx_studios_created_at on public.studios(created_at desc);

create trigger trg_studios_updated_at
  before update on public.studios
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Studio Members (RBAC)
-- ---------------------------------------------------------------------------
create table public.studio_members (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.studio_role not null default 'Photographer',
  invited_by uuid references public.profiles(id) on delete set null,
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, user_id)
);

create index idx_studio_members_user_id on public.studio_members(user_id);
create index idx_studio_members_studio_id on public.studio_members(studio_id);

create trigger trg_studio_members_updated_at
  before update on public.studio_members
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Clients (scoped to studio_id)
-- ---------------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  name text not null check (char_length(trim(name)) >= 2),
  email text,
  phone text,
  city text,
  notes text,
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create index idx_clients_studio_id on public.clients(studio_id);
create index idx_clients_created_at on public.clients(created_at desc);

create trigger trg_clients_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Events (isolated security & storage boundary)
-- ---------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  slug text not null unique,
  title text not null check (char_length(trim(title)) >= 3),
  event_type text not null default 'Wedding',
  event_date date,
  venue_city text not null,
  client_names text not null,
  description text default '',
  cover_photo_url text,
  privacy_mode public.event_privacy_mode not null default 'public-qr',
  status public.event_status not null default 'Draft',
  qr_enabled boolean not null default true,
  qr_token text not null default encode(gen_random_bytes(16), 'hex'),
  qr_rotated_at timestamptz not null default now(),
  is_demo_seed boolean not null default false,
  photo_count integer not null default 0,
  storage_used_bytes bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create index idx_events_studio_id on public.events(studio_id);
create index idx_events_client_id on public.events(client_id);
create index idx_events_slug on public.events(slug);
create index idx_events_status on public.events(status);
create index idx_events_created_at on public.events(created_at desc);
create index idx_events_studio_status on public.events(studio_id, status);

create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. Event Functions / Sub-Events
-- ---------------------------------------------------------------------------
create table public.event_functions (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  function_date date,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, name)
);

create index idx_event_functions_event_id on public.event_functions(event_id);
create index idx_event_functions_studio_id on public.event_functions(studio_id);

create trigger trg_event_functions_updated_at
  before update on public.event_functions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Studio-Level Storage Connections (encrypted secrets server-side ONLY)
-- ---------------------------------------------------------------------------
create table public.storage_connections (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  provider public.storage_provider_type not null,
  label text not null,
  status public.storage_connection_status not null default 'not-configured',
  bucket_or_folder_ref text,
  endpoint_url text,
  region text,
  encrypted_credentials text, -- AES-256-GCM ciphertext; NEVER returned to browser
  last_sync_at timestamptz,
  last_error text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_storage_connections_studio_id on public.storage_connections(studio_id);

create trigger trg_storage_connections_updated_at
  before update on public.storage_connections
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. Per-Event Storage Assignments (strictly isolated per event!)
-- ---------------------------------------------------------------------------
create table public.event_storage_assignments (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null unique references public.events(id) on delete cascade,
  connection_id uuid references public.storage_connections(id) on delete set null,
  provider public.storage_provider_type not null default 'supabase-managed',
  object_prefix text not null, -- e.g. studio/{studio_id}/event/{event_id}
  external_folder_id text,
  explicit_connection_reuse boolean not null default false,
  status public.storage_connection_status not null default 'connected',
  last_verified_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_event_storage_studio_id on public.event_storage_assignments(studio_id);
create index idx_event_storage_event_id on public.event_storage_assignments(event_id);

create trigger trg_event_storage_assignments_updated_at
  before update on public.event_storage_assignments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 9. Photos & Derivatives
-- ---------------------------------------------------------------------------
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  function_id uuid references public.event_functions(id) on delete set null,
  filename text not null,
  object_key text not null, -- Immutable original path inside event prefix
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes >= 0),
  width integer,
  height integer,
  sha256_hash text,
  status public.photo_status not null default 'queued',
  is_published_to_guest boolean not null default false,
  is_favorite boolean not null default false,
  captured_at timestamptz,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (event_id, object_key)
);

create index idx_photos_event_id on public.photos(event_id);
create index idx_photos_studio_id on public.photos(studio_id);
create index idx_photos_event_status on public.photos(event_id, status);
create index idx_photos_sha256 on public.photos(event_id, sha256_hash) where sha256_hash is not null;
create index idx_photos_created_at on public.photos(created_at desc);

create trigger trg_photos_updated_at
  before update on public.photos
  for each row execute function public.set_updated_at();

create table public.photo_assets (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  variant text not null check (variant in ('thumbnail', 'preview', 'export')),
  object_key text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes >= 0),
  width integer,
  height integer,
  created_at timestamptz not null default now(),
  unique (photo_id, variant)
);

create index idx_photo_assets_photo_id on public.photo_assets(photo_id);
create index idx_photo_assets_event_id on public.photo_assets(event_id);

-- ---------------------------------------------------------------------------
-- 10. Upload Batches & Items
-- ---------------------------------------------------------------------------
create table public.upload_batches (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  provider public.storage_provider_type not null default 'supabase-managed',
  status public.upload_batch_status not null default 'queued',
  total_files integer not null default 0,
  completed_files integer not null default 0,
  failed_files integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_upload_batches_event_id on public.upload_batches(event_id);

create trigger trg_upload_batches_updated_at
  before update on public.upload_batches
  for each row execute function public.set_updated_at();

create table public.upload_items (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  batch_id uuid not null references public.upload_batches(id) on delete cascade,
  photo_id uuid references public.photos(id) on delete set null,
  filename text not null,
  object_key text not null,
  mime_type text not null,
  file_size_bytes bigint not null,
  sha256_hash text,
  progress smallint not null default 0 check (progress between 0 and 100),
  status public.upload_batch_status not null default 'queued',
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_upload_items_batch_id on public.upload_items(batch_id);
create index idx_upload_items_event_id on public.upload_items(event_id);

create trigger trg_upload_items_updated_at
  before update on public.upload_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 11. Guest Identity, Access & Biometric Consent
-- ---------------------------------------------------------------------------
create table public.guest_profiles (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) >= 2),
  auth_provider text not null check (auth_provider in ('manual', 'google')),
  provider_subject text, -- Verified OAuth sub ONLY; NEVER store raw tokens
  opaque_session_token_hash text, -- SHA-256 hash of HttpOnly guest session token
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index idx_guest_profiles_event_id on public.guest_profiles(event_id);

create trigger trg_guest_profiles_updated_at
  before update on public.guest_profiles
  for each row execute function public.set_updated_at();

create table public.guest_event_access (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null references public.guest_profiles(id) on delete cascade,
  granted_via text not null check (granted_via in ('qr', 'link', 'oauth')),
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (event_id, guest_id)
);

create index idx_guest_event_access_event_id on public.guest_event_access(event_id);

create table public.guest_consents (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null references public.guest_profiles(id) on delete cascade,
  policy_version text not null,
  consent_granted boolean not null,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  selfie_retention_expires_at timestamptz
);

create index idx_guest_consents_guest_id on public.guest_consents(guest_id);
create index idx_guest_consents_event_id on public.guest_consents(event_id);

-- ---------------------------------------------------------------------------
-- 12. Face Jobs & Match Results (NO raw embeddings exposed to public clients!)
-- ---------------------------------------------------------------------------
create table public.face_jobs (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid references public.guest_profiles(id) on delete cascade,
  job_type text not null check (job_type in ('index-event', 'match-guest-selfie')),
  model_name text,
  status public.face_job_status not null default 'unavailable',
  error_message text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index idx_face_jobs_event_id on public.face_jobs(event_id);

create table public.face_match_results (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null references public.guest_profiles(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  confidence_band text not null check (confidence_band in ('high', 'medium', 'low')),
  guest_rejected boolean not null default false,
  reported_reason text,
  created_at timestamptz not null default now(),
  unique (guest_id, photo_id)
);

create index idx_face_match_results_guest_id on public.face_match_results(guest_id);
create index idx_face_match_results_event_id on public.face_match_results(event_id);

-- ---------------------------------------------------------------------------
-- 13. Album Selections
-- ---------------------------------------------------------------------------
create table public.album_selections (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  selected_by_user_id uuid references public.profiles(id) on delete set null,
  selected_by_guest_id uuid references public.guest_profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  unique (event_id, photo_id)
);

create index idx_album_selections_event_id on public.album_selections(event_id);

-- ---------------------------------------------------------------------------
-- 14. Platform Settings & Encrypted Global SMTP (SUPER_ADMIN ONLY)
-- ---------------------------------------------------------------------------
create table public.platform_settings (
  id integer primary key default 1 check (id = 1),
  platform_name text not null default 'ChitraSetu',
  default_storage_quota_bytes bigint not null default 536870912000,
  allow_public_registration boolean not null default true,
  require_email_verification boolean not null default true,
  guest_selfie_retention_hours integer not null default 24,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id) values (1) on conflict (id) do nothing;

create table public.platform_smtp_settings (
  id integer primary key default 1 check (id = 1),
  enabled boolean not null default false,
  host text,
  port integer check (port is null or (port between 1 and 65535)),
  username text,
  encrypted_password text, -- AES-256-GCM ciphertext; NEVER exposed in browser APIs
  encryption public.smtp_encryption not null default 'starttls',
  sender_name text not null default 'ChitraSetu',
  sender_email text,
  last_test_status text not null default 'untested' check (last_test_status in ('untested', 'ok', 'failed')),
  last_test_at timestamptz,
  last_test_error text,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.platform_smtp_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 15. Security & Audit Logs (Append-only)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  actor_role text,
  studio_id uuid references public.studios(id) on delete set null,
  event_id uuid references public.events(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb, -- NEVER log passwords, tokens, selfies, or embeddings
  created_at timestamptz not null default now()
);

create index idx_audit_logs_studio_id on public.audit_logs(studio_id);
create index idx_audit_logs_actor_id on public.audit_logs(actor_user_id);
create index idx_audit_logs_created_at on public.audit_logs(created_at desc);
