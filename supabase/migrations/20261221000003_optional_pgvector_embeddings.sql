-- =============================================================================
-- ChitraSetu — Optional pgvector Face Embeddings Schema
-- Migration 00003
--
-- Creates the vector extension and `public.face_embeddings` table with strict
-- client deny-all RLS so only the server-side face-matching worker (using
-- service_role) can ever read or write embeddings.
--
-- Embedding arrays and similarity scores are NEVER exposed to public clients.
-- Populate this table ONLY after an approved, commercially licensed face model
-- and privacy/retention compliance review are configured.
-- =============================================================================

create extension if not exists vector;

create table if not exists public.face_embeddings (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  embedding vector(512) not null,
  model_version text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

alter table public.face_embeddings enable row level security;

drop policy if exists face_embeddings_deny_client on public.face_embeddings;
create policy face_embeddings_deny_client on public.face_embeddings
  for all using (false) with check (false);

create index if not exists idx_face_embeddings_event_id on public.face_embeddings(event_id);
create index if not exists idx_face_embeddings_studio_id on public.face_embeddings(studio_id);
create index if not exists idx_face_embeddings_hnsw
  on public.face_embeddings using hnsw (embedding vector_cosine_ops);
