import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/env";

async function resolveAuthenticatedStudio() {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return { ok: false as const, response: NextResponse.json({ code: "NOT_CONFIGURED", error: "Supabase is not configured." }, { status: 503 }) };
  }
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  if (!supabase || !admin) {
    return { ok: false as const, response: NextResponse.json({ error: "Auth unavailable." }, { status: 503 }) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false as const, response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  }

  const { data: membership } = await admin
    .from("studio_members")
    .select("studio_id, role")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership?.studio_id) {
    return { ok: false as const, response: NextResponse.json({ error: "No active studio membership found." }, { status: 403 }) };
  }

  return { ok: true as const, admin, studioId: membership.studio_id, role: membership.role };
}

export async function GET(request: Request) {
  const ctx = await resolveAuthenticatedStudio();
  if (!ctx.ok) return ctx.response;

  const url = new URL(request.url);
  const eventIdFilter = url.searchParams.get("eventId")?.trim() || null;

  const { data: events } = await ctx.admin
    .from("events")
    .select("id, slug, title, event_date, venue_city, photo_count, faces_indexed_count, guest_scans_count, status")
    .eq("studio_id", ctx.studioId)
    .is("archived_at", null)
    .order("created_at", { ascending: false });

  const studioEvents = events ?? [];
  const eventIds = studioEvents.map((e) => e.id);
  const eventTitleMap = new Map(studioEvents.map((e) => [e.id, e.title]));

  if (eventIds.length === 0) {
    return NextResponse.json({
      summary: {
        totalScans: 0,
        uniqueGuests: 0,
        totalMatchesDelivered: 0,
        totalIndexedFaces: 0,
        totalPhotos: 0,
      },
      events: [],
      guests: [],
      scanLogs: [],
    });
  }

  const targetIds = eventIdFilter && eventIds.includes(eventIdFilter) ? [eventIdFilter] : eventIds;

  const [guestsRes, logsRes] = await Promise.all([
    ctx.admin
      .from("guest_profiles")
      .select("id, event_id, display_name, auth_provider, total_scans, last_matched_count, last_scanned_at, created_at, deleted_at")
      .in("event_id", targetIds)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(200),
    ctx.admin
      .from("guest_scan_logs")
      .select("id, event_id, guest_id, guest_name, scan_status, matched_count, indexed_faces_at_scan, best_confidence_band, device_type, user_agent_summary, scanned_at")
      .eq("studio_id", ctx.studioId)
      .in("event_id", targetIds)
      .order("scanned_at", { ascending: false })
      .limit(200),
  ]);

  const guests = (guestsRes.data ?? []).map((g) => ({
    ...g,
    eventTitle: eventTitleMap.get(g.event_id) ?? "Event",
  }));
  const scanLogs = (logsRes.data ?? []).map((l) => ({
    ...l,
    eventTitle: eventTitleMap.get(l.event_id) ?? "Event",
  }));

  const scopedEvents = studioEvents.filter((e) => targetIds.includes(e.id));

  return NextResponse.json({
    summary: {
      totalScans: scanLogs.length,
      uniqueGuests: guests.length,
      totalMatchesDelivered: scanLogs.reduce((s, l) => s + Number(l.matched_count ?? 0), 0),
      totalIndexedFaces: scopedEvents.reduce((s, e) => s + Number(e.faces_indexed_count ?? 0), 0),
      totalPhotos: scopedEvents.reduce((s, e) => s + Number(e.photo_count ?? 0), 0),
    },
    events: studioEvents,
    guests,
    scanLogs,
  });
}

export async function DELETE(request: Request) {
  const ctx = await resolveAuthenticatedStudio();
  if (!ctx.ok) return ctx.response;
  if (!["Owner", "Admin"].includes(ctx.role)) {
    return NextResponse.json({ error: "Only Studio Owners or Admins can delete guest records." }, { status: 403 });
  }

  const url = new URL(request.url);
  const guestId = url.searchParams.get("guestId");
  if (!guestId) {
    return NextResponse.json({ error: "guestId is required." }, { status: 400 });
  }

  // Verify guest belongs to an event inside this studio
  const { data: guest } = await ctx.admin
    .from("guest_profiles")
    .select("id, event_id, events!inner(studio_id)")
    .eq("id", guestId)
    .maybeSingle();

  const evObj = guest?.events as { studio_id?: string } | Array<{ studio_id?: string }> | undefined;
  const guestStudioId = Array.isArray(evObj) ? evObj[0]?.studio_id : evObj?.studio_id;
  if (!guest || guestStudioId !== ctx.studioId) {
    return NextResponse.json({ error: "Guest record not found in your studio." }, { status: 404 });
  }

  await ctx.admin.from("face_match_results").delete().eq("guest_id", guestId);
  await ctx.admin
    .from("guest_consents")
    .update({ withdrawn_at: new Date().toISOString(), consent_granted: false })
    .eq("guest_id", guestId);
  await ctx.admin
    .from("guest_profiles")
    .update({ deleted_at: new Date().toISOString(), opaque_session_token_hash: null })
    .eq("id", guestId);

  return NextResponse.json({ ok: true, guestId });
}
