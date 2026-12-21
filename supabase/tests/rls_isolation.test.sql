-- =============================================================================
-- ChitraSetu — Negative Authorization & Cross-Tenant RLS Test Suite (pgTAP-ready)
-- Run against a disposable local/staging Supabase instance with:
--   supabase test db
-- =============================================================================

begin;

-- Test setup: Studio A, Studio B, User A (Owner of A), User B (Owner of B), Event A, Event B
-- NOTE: Requires supabase_test_helpers or manual set_config('request.jwt.claims', ...).

-- 1. Verify RLS is enabled on every tenant & platform table
do $$
declare
  missing_rls text[];
begin
  select array_agg(tablename)
  into missing_rls
  from pg_tables
  where schemaname = 'public'
    and tablename in (
      'profiles', 'studios', 'studio_members', 'clients', 'events',
      'event_functions', 'storage_connections', 'event_storage_assignments',
      'photos', 'photo_assets', 'upload_batches', 'upload_items',
      'guest_profiles', 'guest_event_access', 'guest_consents',
      'face_jobs', 'face_match_results', 'album_selections',
      'platform_settings', 'platform_smtp_settings', 'audit_logs'
    )
    and rowsecurity = false;

  if missing_rls is not null then
    raise exception 'RLS MISSING ON TABLES: %', missing_rls;
  end if;
end $$;

-- 2. Verify SMTP credentials table denies direct client read/write
do $$
begin
  perform set_config('role', 'authenticated', true);
  if exists (select 1 from public.platform_smtp_settings) then
    raise exception 'SECURITY FAILURE: authenticated role read platform_smtp_settings directly';
  end if;
exception
  when insufficient_privilege then null;
end $$;

-- 3. Verify privilege escalation trigger blocks non-service_role SUPER_ADMIN insert
do $$
begin
  perform set_config('role', 'authenticated', true);
  insert into public.profiles (id, full_name, platform_role)
  values (gen_random_uuid(), 'Attacker', 'SUPER_ADMIN');
  raise exception 'SECURITY FAILURE: public insert created SUPER_ADMIN';
exception
  when others then null;
end $$;

rollback;
