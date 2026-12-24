-- =============================================================================
-- ChitraSetu — Guest Scan Analytics & Logging
-- Migration 00005
--
-- Adds `public.guest_scan_logs` to record every guest QR selfie scan for the
-- studio's AI Face Search analytics console, plus summary columns on
-- `public.guest_profiles` and `public.events`.
-- Strict RLS: studio members read ONLY their own studio's rows; anon denied.
-- =============================================================================

create table if not exists public.guest_scan_logs (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid references public.guest_profiles(id) on delete set null,
  guest_name text not null,
  scan_status text not null check (scan_status in ('matched', 'no_match', 'waiting_index', 'error')),
  matched_count integer not null default 0,
  indexed_faces_at_scan integer not null default 0,
  best_confidence_band text check (best_confidence_band is null or best_confidence_band in ('high', 'medium', 'low')),
  device_type text not null default 'mobile' check (device_type in ('mobile', 'tablet', 'desktop')),
  user_agent_summary text,
  scanned_at timestamptz not null default now()
);

create index if not exists idx_guest_scan_logs_studio_scanned
  on public.guest_scan_logs(studio_id, scanned_at desc);
create index if not exists idx_guest_scan_logs_event_scanned
  on public.guest_scan_logs(event_id, scanned_at desc);
create index if not exists idx_guest_scan_logs_guest
  on public.guest_scan_logs(guest_id);

alter table public.guest_profiles
  add column if not exists total_scans integer not null default 0,
  add column if not exists last_matched_count integer not null default 0,
  add column if not exists last_scanned_at timestamptz;

alter table public.events
  add column if not exists guest_scans_count integer not null default 0;

alter table public.guest_scan_logs enable row level security;

drop policy if exists guest_scan_logs_select_studio_member on public.guest_scan_logs;
create policy guest_scan_logs_select_studio_member on public.guest_scan_logs
  for select using (
    exists (
      select 1 from public.studio_members m
      where m.studio_id = guest_scan_logs.studio_id
        and m.user_id = auth.uid()
        and m.status = 'active'
    )
  );

revoke all on table public.guest_scan_logs from anon;
grant select on table public.guest_scan_logs to authenticated;
grant select, insert, update, delete on table public.guest_scan_logs to service_role;
