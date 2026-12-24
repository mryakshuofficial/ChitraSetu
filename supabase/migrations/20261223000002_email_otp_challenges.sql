-- =============================================================================
-- ChitraSetu — Custom SMTP Email OTP Challenges (Server-Only)
-- Migration 20261223000002
-- Stores ONLY SHA-256 hashes of 6-digit OTP codes with expiry & attempt limits.
-- Locked down strictly to service_role (never accessible from browser clients).
-- =============================================================================

create table if not exists public.email_otp_challenges (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_email_otp_email_created
  on public.email_otp_challenges(lower(email), created_at desc);

alter table public.email_otp_challenges enable row level security;

drop policy if exists email_otp_deny_client on public.email_otp_challenges;
create policy email_otp_deny_client on public.email_otp_challenges
  for all using (false) with check (false);

revoke all on table public.email_otp_challenges from anon, authenticated;
grant all on table public.email_otp_challenges to service_role;
