-- =============================================================================
-- ChitraSetu — Ensure Explicit Schema & Table Grants (Supabase Postgres 17)
-- Migration 20261223000001
-- RLS policies remain strictly enforced on EVERY table for anon & authenticated.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all routines in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Ensure future tables created in public also receive proper grants
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;

-- Lock down platform_smtp_settings and face_embeddings from authenticated/anon at grant level too
revoke all on table public.platform_smtp_settings from anon, authenticated;
revoke all on table public.face_embeddings from anon, authenticated;
