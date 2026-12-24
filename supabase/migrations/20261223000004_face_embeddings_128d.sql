-- =============================================================================
-- ChitraSetu — 128-D Face Embeddings Schema (@vladmandic/face-api, MIT)
-- Migration 00004
--
-- Updates `public.face_embeddings` to store 128-dimensional descriptors produced
-- by the bundled local @vladmandic/face-api recognition model (no external API
-- receives guest selfies). Keeps strict client deny-all RLS and service_role-only
-- access. Adds face indexing status columns on `public.photos` and a unique
-- constraint on `public.face_match_results` for idempotent re-matching.
-- =============================================================================

create extension if not exists vector;

-- Recreate face_embeddings with vector(128) if empty (safe guard).
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'face_embeddings'
      and column_name = 'embedding'
      and udt_name = 'vector'
  ) then
    if (select count(*) from public.face_embeddings) = 0 then
      drop index if exists public.idx_face_embeddings_hnsw;
      alter table public.face_embeddings
        alter column embedding type vector(128);
      create index if not exists idx_face_embeddings_hnsw
        on public.face_embeddings using hnsw (embedding vector_cosine_ops);
    end if;
  end if;
end $$;

alter table public.photos
  add column if not exists faces_detected integer not null default 0,
  add column if not exists face_indexed_at timestamptz;

alter table public.events
  add column if not exists faces_indexed_count integer not null default 0;

-- Ensure one match row per (event_id, guest_id, photo_id) for clean upserts.
create unique index if not exists idx_face_match_results_unique_triplet
  on public.face_match_results(event_id, guest_id, photo_id);

-- Strict privileges: NEVER allow anon or authenticated direct access to embeddings.
alter table public.face_embeddings enable row level security;
revoke all on table public.face_embeddings from anon, authenticated;
grant select, insert, update, delete on table public.face_embeddings to service_role;

-- Explicit table grants for service_role on guest & match tables (Postgres 17 hardening).
grant select, insert, update, delete on table public.face_match_results to service_role;
grant select, insert, update, delete on table public.guest_profiles to service_role;
grant select, insert, update, delete on table public.guest_consents to service_role;
grant select, insert, update, delete on table public.guest_event_access to service_role;
grant select, insert, update, delete on table public.photos to service_role;
grant select, insert, update, delete on table public.events to service_role;
