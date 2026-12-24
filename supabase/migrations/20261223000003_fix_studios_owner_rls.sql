-- =============================================================================
-- ChitraSetu — Fix First-Studio Onboarding RLS Policies
-- Migration 20261223000003
-- Allows an authenticated owner to:
--   1. SELECT the studio row immediately on INSERT...RETURNING before membership row exists.
--   2. INSERT their initial Owner membership row into studio_members safely.
-- =============================================================================

drop policy if exists studios_select_member_or_admin on public.studios;
create policy studios_select_member_or_admin on public.studios
  for select using (
    owner_id = auth.uid()
    or public.is_studio_member(id)
    or public.is_platform_super_admin()
  );

drop policy if exists studio_members_manage on public.studio_members;
create policy studio_members_manage on public.studio_members
  for all using (
    public.has_studio_role(studio_id, array['Owner', 'Admin']::public.studio_role[])
    or public.is_platform_super_admin()
  )
  with check (
    public.has_studio_role(studio_id, array['Owner', 'Admin']::public.studio_role[])
    or public.is_platform_super_admin()
    or exists (
      select 1 from public.studios s
      where s.id = studio_members.studio_id
        and s.owner_id = auth.uid()
    )
  );
