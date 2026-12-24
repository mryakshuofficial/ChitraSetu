import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { verifyGuestSessionForEvent } from "@/lib/guest/guest-session";
import { compareDescriptorBands, type ConfidenceBand } from "@/lib/face/face-math";

/**
 * STRICT PRIVACY: Returns ONLY the signed-in guest's own non-rejected matched photos.
 * Public browsing of all event photos (`mode=all`) is intentionally disabled so
 * guests can NEVER view or download other people's photos.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const url = new URL(request.url);
  if (url.searchParams.get("mode") === "all") {
    return NextResponse.json(
      { error: "Guests can only view their own selfie-matched photos." },
      { status: 403 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ code: "NOT_CONFIGURED", error: "Database not configured." }, { status: 503 });
  }

  const { data: event } = await admin
    .from("events")
    .select("id, qr_enabled, archived_at")
    .eq("slug", slug)
    .single();

  if (!event || event.archived_at || !event.qr_enabled) {
    return NextResponse.json({ error: "Event unavailable." }, { status: 404 });
  }

  const [publishedCountRes, indexedCountRes, session] = await Promise.all([
    admin
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("event_id", event.id)
      .eq("is_published_to_guest", true)
      .eq("status", "ready")
      .is("archived_at", null),
    admin
      .from("face_embeddings")
      .select("id", { count: "exact", head: true })
      .eq("event_id", event.id),
    verifyGuestSessionForEvent(admin, slug, event.id),
  ]);

  if (!session) {
    return NextResponse.json({
      matches: [],
      publishedPhotoCount: publishedCountRes.count ?? 0,
      indexedFaceCount: indexedCountRes.count ?? 0,
    });
  }

  const { data: matchRows } = await admin
    .from("face_match_results")
    .select("photo_id, confidence_band, guest_rejected, photos(id, filename, object_key, is_published_to_guest, status, archived_at, event_functions(name))")
    .eq("event_id", event.id)
    .eq("guest_id", session.guestId)
    .eq("guest_rejected", false);

  type JoinedPhoto = {
    id: string;
    filename: string;
    object_key: string;
    is_published_to_guest?: boolean;
    status?: string;
    archived_at?: string | null;
    event_functions?: { name?: string } | Array<{ name?: string }> | null;
  };

  const unwrapPhoto = (raw: unknown): JoinedPhoto | null => {
    if (!raw) return null;
    if (Array.isArray(raw)) return (raw[0] as JoinedPhoto) ?? null;
    return raw as JoinedPhoto;
  };

  const valid = (matchRows ?? []).filter((r) => {
    const p = unwrapPhoto(r.photos);
    return p && p.is_published_to_guest && p.status === "ready" && !p.archived_at;
  });

  const keys = valid
    .map((r) => unwrapPhoto(r.photos)?.object_key ?? "")
    .filter(Boolean);
  const signedMap = new Map<string, string>();
  if (keys.length > 0) {
    const { data: signed } = await admin.storage.from("chitrasetu-events").createSignedUrls(keys, 900);
    for (const s of signed ?? []) {
      if (s.path && s.signedUrl) signedMap.set(s.path, s.signedUrl);
    }
  }

  const matches = valid
    .map((r) => {
      const p = unwrapPhoto(r.photos)!;
      const fnObj = p.event_functions;
      return {
        photoId: p.id,
        filename: p.filename,
        functionName: (Array.isArray(fnObj) ? fnObj[0]?.name : fnObj?.name) ?? "Event",
        confidenceBand: r.confidence_band as ConfidenceBand,
        url: signedMap.get(p.object_key) ?? "",
      };
    })
    .filter((m) => Boolean(m.url))
    .sort((a, b) => compareDescriptorBands(a.confidenceBand, b.confidenceBand));

  return NextResponse.json({
    matches,
    publishedPhotoCount: publishedCountRes.count ?? 0,
    indexedFaceCount: indexedCountRes.count ?? 0,
  });
}
