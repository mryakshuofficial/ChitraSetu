import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";

/**
 * Public read-only endpoint returning ONLY a safe snapshot for an active QR-enabled event.
 * Never returns studio members, storage credentials, client contact PII, or embeddings.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIpFromHeaders(request.headers);
  const limit = checkRateLimit(`guest-get:${ip}:${slug}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ code: "NOT_CONFIGURED", error: "Database not configured." }, { status: 503 });
  }

  const { data: event, error } = await admin
    .from("events")
    .select(
      "id, slug, title, event_type, event_date, venue_city, client_names, description, cover_photo_url, privacy_mode, status, qr_enabled, archived_at"
    )
    .eq("slug", slug)
    .single();

  if (error || !event || event.archived_at || !event.qr_enabled) {
    return NextResponse.json({ error: "This event QR link is unavailable or revoked." }, { status: 404 });
  }

  const { data: functions } = await admin
    .from("event_functions")
    .select("id, name, function_date")
    .eq("event_id", event.id)
    .order("sort_order", { ascending: true });

  return NextResponse.json({
    event: {
      id: event.id,
      slug: event.slug,
      title: event.title,
      eventType: event.event_type,
      date: event.event_date,
      venueCity: event.venue_city,
      clientNames: event.client_names,
      description: event.description,
      coverPhotoUrl: event.cover_photo_url,
      privacyMode: event.privacy_mode,
      status: event.status,
      functions: functions ?? [],
    },
  });
}
