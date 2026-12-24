-- =============================================================================
-- ChitraSetu — Local Development Seed (PostgreSQL / Supabase CLI)
-- ---------------------------------------------------------------------------
-- Usage (local Supabase only — DO NOT run against production):
--   npx supabase start
--   npx supabase db reset
--
-- Inserts sample studio, clients, events, functions, photos (manifest URLs),
-- and storage assignments so local development feels realistic immediately.
-- Zero hardcoded passwords are included.
-- =============================================================================

do $$
declare
  v_owner_id uuid;
  v_studio_id uuid := '10000000-0000-4000-8000-000000000001';
  v_client_1 uuid := '20000000-0000-4000-8000-000000000001';
  v_client_2 uuid := '20000000-0000-4000-8000-000000000002';
  v_client_3 uuid := '20000000-0000-4000-8000-000000000003';
  v_event_1 uuid := '30000000-0000-4000-8000-000000000001';
  v_event_2 uuid := '30000000-0000-4000-8000-000000000002';
  v_event_3 uuid := '30000000-0000-4000-8000-000000000003';
  v_event_4 uuid := '30000000-0000-4000-8000-000000000004';
  v_event_5 uuid := '30000000-0000-4000-8000-000000000005';
begin
  -- Reuse first existing auth user if present; otherwise exit gracefully.
  select id into v_owner_id from auth.users order by created_at asc limit 1;
  if v_owner_id is null then
    raise notice 'No auth.users found yet. Create a user first, then re-run seed.sql.';
    return;
  end if;

  insert into public.profiles (id, full_name, email, platform_role, status)
  values (v_owner_id, 'Yash Mehta', 'yash@lenscraft.local', 'USER', 'active')
  on conflict (id) do nothing;

  insert into public.studios (id, name, slug, owner_id, status, plan_tier)
  values (v_studio_id, 'LensCraft Studio', 'lenscraft-studio', v_owner_id, 'active', 'pro')
  on conflict (id) do nothing;

  insert into public.studio_members (studio_id, user_id, role, status)
  values (v_studio_id, v_owner_id, 'Owner', 'active')
  on conflict (studio_id, user_id) do nothing;

  insert into public.clients (id, studio_id, name, email, phone, city, status)
  values
    (v_client_1, v_studio_id, 'Aarav Desai & Priya Shah', 'aarav.priya@example.com', '+91 98250 44120', 'Ahmedabad', 'active'),
    (v_client_2, v_studio_id, 'Rohan Kulkarni', 'rohan.k@example.com', '+91 98201 77832', 'Udaipur', 'active'),
    (v_client_3, v_studio_id, 'Kabir Malhotra', 'kabir.m@example.com', '+91 99100 55210', 'Jaipur', 'active')
  on conflict (id) do nothing;

  insert into public.events (
    id, studio_id, client_id, slug, title, event_type, event_date, venue_city,
    client_names, description, cover_photo_url, privacy_mode, status, qr_enabled,
    is_demo_seed, photo_count, storage_used_bytes
  )
  values
    (
      v_event_1, v_studio_id, v_client_1, 'aarav-priya-wedding-01',
      'Aarav & Priya Wedding', 'Wedding', '2027-02-18', 'Ahmedabad, Gujarat',
      'Aarav Desai & Priya Shah',
      'Multi-day wedding celebration captured across Haldi, Mehendi, Sangeet, Wedding ritual, and Reception.',
      'https://cdn0.weddingwire.in/article/0315/3_2/1920/jpg/115130-cineloveproductions-305090372-472221081586520-4948258079573148946-n.jpeg',
      'public-qr', 'Ready', true, true, 2840, 26414047232
    ),
    (
      v_event_2, v_studio_id, v_client_2, 'rohan-ananya-mandap-02',
      'Rohan & Ananya Floral Mandap', 'Wedding', '2027-02-14', 'Udaipur, Rajasthan',
      'Rohan Kulkarni',
      'Destination wedding under a floral mandap overlooking Lake Pichola.',
      'https://theweddingfactorwithneha.com.au/wp-content/uploads/2025/10/IMG_3655.jpeg',
      'name-required', 'Ready', true, true, 3120, 30494267801
    ),
    (
      v_event_3, v_studio_id, v_client_3, 'meera-kabir-haldi-03',
      'Meera & Kabir Haldi Carnival', 'Haldi & Mehendi', '2027-02-11', 'Jaipur, Rajasthan',
      'Kabir Malhotra',
      'Daytime haldi and mehendi celebration with vibrant courtyard decor.',
      'https://images.squarespace-cdn.com/content/v1/52dbc2b2e4b049da570105f6/1596814208405-1DO87CRO3A65P5T0TFAN/Sam%26Ekta_Destination%2BWedding%2BPhotographers10.jpg',
      'public-qr', 'Processing', true, true, 1460, 14817637171
    ),
    (
      v_event_4, v_studio_id, v_client_1, 'dev-nisha-reception-04',
      'Dev & Nisha Garland Ceremony', 'Reception', '2027-02-04', 'Surat, Gujarat',
      'Dev Patel',
      'Evening garland exchange and grand reception.',
      'https://filmfare.wwmindia.com/content/2022/jan/sanyamalhotra11642663792.jpg',
      'link-only', 'Ready', true, true, 2290, 20615843020
    ),
    (
      v_event_5, v_studio_id, v_client_2, 'isha-arjun-mehendi-05',
      'Isha & Arjun Mehendi Morning', 'Haldi & Mehendi', '2027-01-22', 'Pune, Maharashtra',
      'Arjun Verma',
      'Colorful outdoor mehendi morning with family portraits.',
      'https://www.fearlessphotographers.com/images/photogs/joseph-radhik-gallery-4537.jpg',
      'public-qr', 'Ready', true, true, 1820, 17072495001
    )
  on conflict (id) do nothing;

  insert into public.event_storage_assignments (studio_id, event_id, provider, object_prefix, status)
  values
    (v_studio_id, v_event_1, 'supabase-managed', 'studio/' || v_studio_id || '/event/' || v_event_1, 'connected'),
    (v_studio_id, v_event_2, 'supabase-managed', 'studio/' || v_studio_id || '/event/' || v_event_2, 'connected'),
    (v_studio_id, v_event_3, 'google-drive', 'studio/' || v_studio_id || '/event/' || v_event_3, 'not-configured'),
    (v_studio_id, v_event_4, 'supabase-managed', 'studio/' || v_studio_id || '/event/' || v_event_4, 'connected'),
    (v_studio_id, v_event_5, 'supabase-managed', 'studio/' || v_studio_id || '/event/' || v_event_5, 'connected')
  on conflict (event_id) do nothing;

  insert into public.event_functions (studio_id, event_id, name, function_date, sort_order)
  values
    (v_studio_id, v_event_1, 'Haldi', '2027-02-17', 0),
    (v_studio_id, v_event_1, 'Mehendi', '2027-02-17', 1),
    (v_studio_id, v_event_1, 'Sangeet', '2027-02-17', 2),
    (v_studio_id, v_event_1, 'Wedding', '2027-02-18', 3),
    (v_studio_id, v_event_1, 'Reception', '2027-02-18', 4),
    (v_studio_id, v_event_2, 'Wedding', '2027-02-14', 0),
    (v_studio_id, v_event_3, 'Haldi', '2027-02-11', 0),
    (v_studio_id, v_event_3, 'Mehendi', '2027-02-11', 1)
  on conflict (event_id, name) do nothing;

  insert into public.audit_logs (actor_user_id, actor_role, studio_id, event_id, action, target_type, target_id, metadata)
  values
    (v_owner_id, 'Owner', v_studio_id, v_event_1, 'event.published', 'events', v_event_1::text, '{"source":"seed.sql"}'::jsonb),
    (v_owner_id, 'Owner', v_studio_id, v_event_2, 'event.storage.assigned', 'event_storage_assignments', v_event_2::text, '{"provider":"supabase-managed"}'::jsonb)
  on conflict do nothing;
end $$;
