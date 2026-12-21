-- =============================================================================
-- ChitraSetu — Phase 3 Row Level Security (RLS), Role Guards & Private Storage
-- Migration 00002
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Security-definer helper functions (resolve strictly from auth.uid())
-- ---------------------------------------------------------------------------
create or replace function public.is_platform_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and platform_role = 'SUPER_ADMIN'
      and status = 'active'
  );
$$;

create or replace function public.is_studio_member(p_studio_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.studio_members
    where studio_id = p_studio_id
      and user_id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.has_studio_role(p_studio_id uuid, p_roles public.studio_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.studio_members
    where studio_id = p_studio_id
      and user_id = auth.uid()
      and status = 'active'
      and role = any(p_roles)
  );
$$;

-- ---------------------------------------------------------------------------
-- CRITICAL: Prevent privilege escalation on profiles.platform_role
-- Public registration & regular admins CANNOT set or modify SUPER_ADMIN.
-- Only service_role (bootstrap script / server) can assign SUPER_ADMIN.
-- ---------------------------------------------------------------------------
create or replace function public.prevent_platform_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' and new.platform_role <> 'USER' then
    raise exception 'Public registration cannot assign privileged platform roles.';
  end if;

  if tg_op = 'UPDATE' and new.platform_role is distinct from old.platform_role then
    raise exception 'Platform role changes require privileged server-side authorization.';
  end if;

  return new;
end;
$$;

create trigger trg_profiles_prevent_role_escalation
  before insert or update on public.profiles
  for each row execute function public.prevent_platform_role_escalation();

-- ---------------------------------------------------------------------------
-- Enable RLS on EVERY tenant-owned and platform table
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.studios enable row level security;
alter table public.studio_members enable row level security;
alter table public.clients enable row level security;
alter table public.events enable row level security;
alter table public.event_functions enable row level security;
alter table public.storage_connections enable row level security;
alter table public.event_storage_assignments enable row level security;
alter table public.photos enable row level security;
alter table public.photo_assets enable row level security;
alter table public.upload_batches enable row level security;
alter table public.upload_items enable row level security;
alter table public.guest_profiles enable row level security;
alter table public.guest_event_access enable row level security;
alter table public.guest_consents enable row level security;
alter table public.face_jobs enable row level security;
alter table public.face_match_results enable row level security;
alter table public.album_selections enable row level security;
alter table public.platform_settings enable row level security;
alter table public.platform_smtp_settings enable row level security;
alter table public.audit_logs enable row level security;

-- ---------------------------------------------------------------------------
-- Profiles policies
-- ---------------------------------------------------------------------------
create policy profiles_select_own_or_admin on public.profiles
  for select using (id = auth.uid() or public.is_platform_super_admin());

create policy profiles_insert_self on public.profiles
  for insert with check (id = auth.uid() and platform_role = 'USER');

create policy profiles_update_self_or_admin on public.profiles
  for update using (id = auth.uid() or public.is_platform_super_admin())
  with check (id = auth.uid() or public.is_platform_super_admin());

-- ---------------------------------------------------------------------------
-- Studios policies
-- ---------------------------------------------------------------------------
create policy studios_select_member_or_admin on public.studios
  for select using (public.is_studio_member(id) or public.is_platform_super_admin());

create policy studios_insert_owner on public.studios
  for insert with check (owner_id = auth.uid());

create policy studios_update_owner_or_admin on public.studios
  for update using (
    public.has_studio_role(id, array['Owner', 'Admin']::public.studio_role[])
    or public.is_platform_super_admin()
  );

-- ---------------------------------------------------------------------------
-- Studio members policies
-- ---------------------------------------------------------------------------
create policy studio_members_select on public.studio_members
  for select using (public.is_studio_member(studio_id) or public.is_platform_super_admin());

create policy studio_members_manage on public.studio_members
  for all using (
    public.has_studio_role(studio_id, array['Owner', 'Admin']::public.studio_role[])
    or public.is_platform_super_admin()
  )
  with check (
    public.has_studio_role(studio_id, array['Owner', 'Admin']::public.studio_role[])
    or public.is_platform_super_admin()
  );

-- ---------------------------------------------------------------------------
-- Clients policies
-- ---------------------------------------------------------------------------
create policy clients_select on public.clients
  for select using (public.is_studio_member(studio_id) or public.is_platform_super_admin());

create policy clients_write on public.clients
  for all using (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer']::public.studio_role[]))
  with check (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer']::public.studio_role[]));

-- ---------------------------------------------------------------------------
-- Events & Event Functions policies
-- (Public guest snapshots MUST go through server-side API /api/guest/[slug]
--  checking qr_enabled + privacy_mode so guests never list studio tables!)
-- ---------------------------------------------------------------------------
create policy events_select on public.events
  for select using (public.is_studio_member(studio_id) or public.is_platform_super_admin());

create policy events_insert on public.events
  for insert with check (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer']::public.studio_role[]));

create policy events_update on public.events
  for update using (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer']::public.studio_role[]))
  with check (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer']::public.studio_role[]));

create policy events_delete on public.events
  for delete using (public.has_studio_role(studio_id, array['Owner', 'Admin']::public.studio_role[]));

create policy event_functions_select on public.event_functions
  for select using (public.is_studio_member(studio_id) or public.is_platform_super_admin());

create policy event_functions_write on public.event_functions
  for all using (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer']::public.studio_role[]))
  with check (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer']::public.studio_role[]));

-- ---------------------------------------------------------------------------
-- Storage connections & per-event assignments
-- Note: encrypted_credentials must NEVER be selected to browser clients!
-- ---------------------------------------------------------------------------
create policy storage_connections_select on public.storage_connections
  for select using (public.has_studio_role(studio_id, array['Owner', 'Admin']::public.studio_role[]) or public.is_platform_super_admin());

create policy storage_connections_write on public.storage_connections
  for all using (public.has_studio_role(studio_id, array['Owner', 'Admin']::public.studio_role[]))
  with check (public.has_studio_role(studio_id, array['Owner', 'Admin']::public.studio_role[]));

create policy event_storage_assignments_select on public.event_storage_assignments
  for select using (public.is_studio_member(studio_id) or public.is_platform_super_admin());

create policy event_storage_assignments_write on public.event_storage_assignments
  for all using (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer']::public.studio_role[]))
  with check (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer']::public.studio_role[]));

-- ---------------------------------------------------------------------------
-- Photos, Assets, Upload Batches & Items
-- ---------------------------------------------------------------------------
create policy photos_select on public.photos
  for select using (public.is_studio_member(studio_id) or public.is_platform_super_admin());

create policy photos_write on public.photos
  for all using (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer', 'Editor']::public.studio_role[]))
  with check (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer', 'Editor']::public.studio_role[]));

create policy photo_assets_select on public.photo_assets
  for select using (public.is_studio_member(studio_id) or public.is_platform_super_admin());

create policy upload_batches_all on public.upload_batches
  for all using (public.is_studio_member(studio_id))
  with check (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer', 'Editor']::public.studio_role[]));

create policy upload_items_all on public.upload_items
  for all using (public.is_studio_member(studio_id))
  with check (public.has_studio_role(studio_id, array['Owner', 'Admin', 'Photographer', 'Editor']::public.studio_role[]));

-- ---------------------------------------------------------------------------
-- Guest Profiles, Access & Consents (studio members can view count/summary for their own events only;
-- public guest actions MUST execute through rate-limited server routes with service_role!)
-- ---------------------------------------------------------------------------
create policy guest_profiles_studio_read on public.guest_profiles
  for select using (
    exists (
      select 1 from public.events e
      where e.id = guest_profiles.event_id
        and (public.is_studio_member(e.studio_id) or public.is_platform_super_admin())
    )
  );

create policy guest_event_access_studio_read on public.guest_event_access
  for select using (
    exists (
      select 1 from public.events e
      where e.id = guest_event_access.event_id
        and (public.is_studio_member(e.studio_id) or public.is_platform_super_admin())
    )
  );

create policy guest_consents_studio_read on public.guest_consents
  for select using (
    exists (
      select 1 from public.events e
      where e.id = guest_consents.event_id
        and (public.is_studio_member(e.studio_id) or public.is_platform_super_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- Face Jobs & Match Results & Album Selections
-- ---------------------------------------------------------------------------
create policy face_jobs_select on public.face_jobs
  for select using (public.is_studio_member(studio_id) or public.is_platform_super_admin());

create policy face_match_results_studio_read on public.face_match_results
  for select using (
    exists (
      select 1 from public.events e
      where e.id = face_match_results.event_id
        and (public.is_studio_member(e.studio_id) or public.is_platform_super_admin())
    )
  );

create policy album_selections_studio_all on public.album_selections
  for all using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

-- ---------------------------------------------------------------------------
-- Platform Settings & Global SMTP (SUPER_ADMIN ONLY — studios CANNOT access!)
-- ---------------------------------------------------------------------------
create policy platform_settings_super_admin_only on public.platform_settings
  for all using (public.is_platform_super_admin())
  with check (public.is_platform_super_admin());

-- Strict isolation: SMTP credentials readable/writable ONLY by service_role server APIs
-- (Super Admin UI talks exclusively through server-side /api/admin/smtp which masks password!)
create policy platform_smtp_deny_direct_client on public.platform_smtp_settings
  for all using (false)
  with check (false);

-- ---------------------------------------------------------------------------
-- Audit Logs (append-only for service/authorized actors; read by own studio admins or SUPER_ADMIN)
-- ---------------------------------------------------------------------------
create policy audit_logs_select on public.audit_logs
  for select using (
    public.is_platform_super_admin()
    or (studio_id is not null and public.has_studio_role(studio_id, array['Owner', 'Admin']::public.studio_role[]))
  );

create policy audit_logs_insert_authenticated on public.audit_logs
  for insert with check (auth.uid() = actor_user_id or auth.role() = 'service_role');

-- ---------------------------------------------------------------------------
-- Supabase Private Storage Bucket & Event-Scoped Policies
-- Path pattern: studio/{studio_id}/event/{event_id}/{originals|previews|thumbnails|exports}/{filename}
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chitrasetu-events',
  'chitrasetu-events',
  false, -- STRICTLY PRIVATE; serve via short-lived signed URLs only
  83886080, -- 80 MiB
  array['image/jpeg', 'image/png', 'image/webp', 'image/tiff']
)
on conflict (id) do nothing;

create policy cs_storage_read_member on storage.objects
  for select using (
    bucket_id = 'chitrasetu-events'
    and (storage.foldername(name))[1] = 'studio'
    and (storage.foldername(name))[3] = 'event'
    and public.is_studio_member(((storage.foldername(name))[2])::uuid)
    and exists (
      select 1 from public.events e
      where e.id = ((storage.foldername(name))[4])::uuid
        and e.studio_id = ((storage.foldername(name))[2])::uuid
    )
  );

create policy cs_storage_insert_member on storage.objects
  for insert with check (
    bucket_id = 'chitrasetu-events'
    and (storage.foldername(name))[1] = 'studio'
    and (storage.foldername(name))[3] = 'event'
    and (storage.foldername(name))[5] in ('originals', 'previews', 'thumbnails', 'exports')
    and public.has_studio_role(
      ((storage.foldername(name))[2])::uuid,
      array['Owner', 'Admin', 'Photographer', 'Editor']::public.studio_role[]
    )
    and exists (
      select 1 from public.events e
      where e.id = ((storage.foldername(name))[4])::uuid
        and e.studio_id = ((storage.foldername(name))[2])::uuid
    )
  );

create policy cs_storage_delete_owner_admin on storage.objects
  for delete using (
    bucket_id = 'chitrasetu-events'
    and (storage.foldername(name))[1] = 'studio'
    and (storage.foldername(name))[3] = 'event'
    and public.has_studio_role(
      ((storage.foldername(name))[2])::uuid,
      array['Owner', 'Admin']::public.studio_role[]
    )
  );
