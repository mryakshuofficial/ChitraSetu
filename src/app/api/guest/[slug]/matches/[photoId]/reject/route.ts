import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { verifyGuestSessionForEvent } from "@/lib/guest/guest-session";

/**
 * Allows a guest to mark a suggested match as "Not me" so it is hidden from their gallery.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string; photoId: string }> }
) {
  const { slug, photoId } = await context.params;
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const { data: event } = await admin
    .from("events")
    .select("id")
    .eq("slug", slug)
    .single();
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const session = await verifyGuestSessionForEvent(admin, slug, event.id);
  if (!session) {
    return NextResponse.json({ error: "Guest session required." }, { status: 401 });
  }

  await admin
    .from("face_match_results")
    .update({ guest_rejected: true, reported_reason: "not_me" })
    .eq("event_id", event.id)
    .eq("guest_id", session.guestId)
    .eq("photo_id", photoId);

  return NextResponse.json({ ok: true, photoId });
}
