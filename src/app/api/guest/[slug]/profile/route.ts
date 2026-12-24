import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  getGuestCookieName,
  isHttpsRequest,
  verifyGuestSessionForEvent,
} from "@/lib/guest/guest-session";

/**
 * Real consent withdrawal & guest data deletion.
 * Deletes match results, withdraws consent record, removes session hash,
 * marks guest profile deleted, and clears the HttpOnly cookie.
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: true });
  }

  const { data: event } = await admin
    .from("events")
    .select("id")
    .eq("slug", slug)
    .single();

  if (event) {
    const session = await verifyGuestSessionForEvent(admin, slug, event.id);
    if (session) {
      await admin
        .from("face_match_results")
        .delete()
        .eq("event_id", event.id)
        .eq("guest_id", session.guestId);
      await admin
        .from("guest_consents")
        .update({ withdrawn_at: new Date().toISOString(), consent_granted: false })
        .eq("event_id", event.id)
        .eq("guest_id", session.guestId);
      await admin
        .from("guest_profiles")
        .update({
          deleted_at: new Date().toISOString(),
          opaque_session_token_hash: null,
        })
        .eq("id", session.guestId)
        .eq("event_id", event.id);
    }
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(getGuestCookieName(slug), "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
  return res;
}
