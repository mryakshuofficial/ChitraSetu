import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";
import { verifyGuestSessionForEvent } from "@/lib/guest/guest-session";
import {
  classifyMatchMetrics,
  compareDescriptorBands,
  cosineSimilarity,
  euclideanDistance,
  FACE_EMBEDDING_DIM,
  filterByIdentityMargin,
  fuseQueryDescriptors,
  isValidDescriptor,
  parseVectorLiteral,
  summarizeUserAgent,
  type ConfidenceBand,
} from "@/lib/face/face-math";

const descriptorSchema = z.array(z.number().finite()).length(FACE_EMBEDDING_DIM);

const matchRequestSchema = z.union([
  z.object({
    descriptor: descriptorSchema,
    descriptors: z.array(descriptorSchema).min(1).max(3).optional(),
  }),
  z.object({
    descriptor: descriptorSchema.optional(),
    descriptors: z.array(descriptorSchema).min(1).max(3),
  }),
]);

async function recordScanLog(params: {
  admin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>;
  studioId: string;
  eventId: string;
  guestId: string;
  guestName: string;
  scanStatus: "matched" | "no_match" | "waiting_index" | "error";
  matchedCount: number;
  indexedFacesAtScan: number;
  bestConfidenceBand: ConfidenceBand | null;
  userAgent: string | null;
}) {
  const { deviceType, summary } = summarizeUserAgent(params.userAgent);
  const now = new Date().toISOString();

  await params.admin.from("guest_scan_logs").insert({
    studio_id: params.studioId,
    event_id: params.eventId,
    guest_id: params.guestId,
    guest_name: params.guestName,
    scan_status: params.scanStatus,
    matched_count: params.matchedCount,
    indexed_faces_at_scan: params.indexedFacesAtScan,
    best_confidence_band: params.bestConfidenceBand,
    device_type: deviceType,
    user_agent_summary: summary,
    scanned_at: now,
  });

  const { data: guestRow } = await params.admin
    .from("guest_profiles")
    .select("total_scans")
    .eq("id", params.guestId)
    .maybeSingle();

  await params.admin
    .from("guest_profiles")
    .update({
      total_scans: Number(guestRow?.total_scans ?? 0) + 1,
      last_matched_count: params.matchedCount,
      last_scanned_at: now,
    })
    .eq("id", params.guestId);

  const { count: totalEventScans } = await params.admin
    .from("guest_scan_logs")
    .select("id", { count: "exact", head: true })
    .eq("event_id", params.eventId);

  await params.admin
    .from("events")
    .update({ guest_scans_count: totalEventScans ?? 0 })
    .eq("id", params.eventId);
}

/**
 * Precision-first server-side face matching (v3) scoped STRICTLY to the single event.
 *
 * SECURITY & ACCURACY:
 *  - Fuses original + mirrored selfie descriptors via TTA averaging (never `min()` inflation).
 *  - Requires BOTH Euclidean L2 distance AND Cosine Similarity to pass strict calibrated tiers.
 *  - Applies adaptive best-match margin pruning to block borderline impostors.
 *  - Removes stale non-rejected match rows on re-scan so old loose matches disappear cleanly.
 *  - Never returns raw embeddings or numeric distance scores.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIpFromHeaders(request.headers);
  const limit = checkRateLimit(`guest-match:${ip}:${slug}`, 25, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many scan requests. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = matchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid selfie face descriptor." },
      { status: 400 }
    );
  }

  const rawDescriptors: number[][] = [];
  if (parsed.data.descriptors && parsed.data.descriptors.length > 0) {
    rawDescriptors.push(...parsed.data.descriptors);
  } else if (parsed.data.descriptor) {
    rawDescriptors.push(parsed.data.descriptor);
  }

  if (rawDescriptors.length === 0 || !rawDescriptors.every(isValidDescriptor)) {
    return NextResponse.json({ error: "Invalid selfie descriptor values." }, { status: 400 });
  }

  // Fuse original + mirrored selfie embeddings via Test-Time Augmentation averaging
  const queryVector = fuseQueryDescriptors(rawDescriptors);

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ code: "NOT_CONFIGURED", error: "Database not configured." }, { status: 503 });
  }

  const { data: event } = await admin
    .from("events")
    .select("id, studio_id, title, qr_enabled, archived_at")
    .eq("slug", slug)
    .single();

  if (!event || event.archived_at || !event.qr_enabled) {
    return NextResponse.json({ error: "This event QR link is unavailable or revoked." }, { status: 404 });
  }

  const session = await verifyGuestSessionForEvent(admin, slug, event.id);
  if (!session) {
    return NextResponse.json(
      { error: "Please complete guest consent before scanning your selfie." },
      { status: 401 }
    );
  }

  const userAgent = request.headers.get("user-agent");

  const [photosRes, embeddingsRes, existingRejectionsRes] = await Promise.all([
    admin
      .from("photos")
      .select("id, filename, object_key, function_id, event_functions(name)")
      .eq("event_id", event.id)
      .eq("is_published_to_guest", true)
      .eq("status", "ready")
      .is("archived_at", null),
    admin
      .from("face_embeddings")
      .select("photo_id, embedding")
      .eq("event_id", event.id),
    admin
      .from("face_match_results")
      .select("photo_id, guest_rejected")
      .eq("event_id", event.id)
      .eq("guest_id", session.guestId),
  ]);

  const publishedPhotos = photosRes.data ?? [];
  const publishedMap = new Map(publishedPhotos.map((p) => [p.id, p]));
  const rejectedSet = new Set(
    (existingRejectionsRes.data ?? []).filter((r) => r.guest_rejected).map((r) => r.photo_id)
  );
  const embeddings = embeddingsRes.data ?? [];

  if (publishedPhotos.length === 0 || embeddings.length === 0) {
    await recordScanLog({
      admin,
      studioId: event.studio_id,
      eventId: event.id,
      guestId: session.guestId,
      guestName: session.displayName,
      scanStatus: "waiting_index",
      matchedCount: 0,
      indexedFacesAtScan: embeddings.length,
      bestConfidenceBand: null,
      userAgent,
    });

    return NextResponse.json({
      ok: true,
      publishedPhotoCount: publishedPhotos.length,
      indexedFaceCount: embeddings.length,
      matches: [],
    });
  }

  // Dual-metric gate: BOTH Euclidean L2 distance AND Cosine Similarity must pass
  const bestByPhoto = new Map<
    string,
    { photoId: string; distance: number; cosineSim: number; band: ConfidenceBand }
  >();

  for (const row of embeddings) {
    if (!publishedMap.has(row.photo_id)) continue;
    const vec = parseVectorLiteral(row.embedding);
    if (!vec) continue;
    const dist = euclideanDistance(queryVector, vec);
    const cos = cosineSimilarity(queryVector, vec);
    const band = classifyMatchMetrics(dist, cos);
    if (!band) continue;
    const prev = bestByPhoto.get(row.photo_id);
    if (!prev || dist < prev.distance) {
      bestByPhoto.set(row.photo_id, {
        photoId: row.photo_id,
        distance: dist,
        cosineSim: cos,
        band,
      });
    }
  }

  // Adaptive identity margin pruning (drops borderline impostors far from the guest's tight cluster)
  const acceptedCandidates = filterByIdentityMargin(Array.from(bestByPhoto.values()));
  const acceptedPhotoIds = new Set(acceptedCandidates.map((c) => c.photoId));

  // Clear any stale non-rejected rows from previous looser scans before saving the fresh v3 set
  await admin
    .from("face_match_results")
    .delete()
    .eq("event_id", event.id)
    .eq("guest_id", session.guestId)
    .eq("guest_rejected", false);

  if (acceptedCandidates.length > 0) {
    await admin.from("face_match_results").upsert(
      acceptedCandidates.map((info) => ({
        event_id: event.id,
        guest_id: session.guestId,
        photo_id: info.photoId,
        confidence_band: info.band,
        guest_rejected: rejectedSet.has(info.photoId),
      })),
      { onConflict: "event_id,guest_id,photo_id" }
    );
  }

  const visibleEntries = acceptedCandidates
    .filter((c) => !rejectedSet.has(c.photoId))
    .filter((c) => acceptedPhotoIds.has(c.photoId));

  const objectKeys = visibleEntries
    .map((c) => publishedMap.get(c.photoId)?.object_key ?? "")
    .filter(Boolean);

  const signedMap = new Map<string, string>();
  if (objectKeys.length > 0) {
    const { data: signedList } = await admin.storage
      .from("chitrasetu-events")
      .createSignedUrls(objectKeys, 900); // 15 min expiry
    for (const s of signedList ?? []) {
      if (s.path && s.signedUrl) signedMap.set(s.path, s.signedUrl);
    }
  }

  const matches = visibleEntries
    .sort((a, b) => a.distance - b.distance)
    .map((info) => {
      const photo = publishedMap.get(info.photoId)!;
      const fnObj = photo.event_functions as { name?: string } | Array<{ name?: string }> | null;
      const functionName = Array.isArray(fnObj) ? fnObj[0]?.name : fnObj?.name;
      return {
        photoId: info.photoId,
        filename: photo.filename,
        functionName: functionName ?? "Event",
        confidenceBand: info.band,
        url: signedMap.get(photo.object_key) ?? "",
      };
    })
    .filter((m) => Boolean(m.url))
    .sort((a, b) => compareDescriptorBands(a.confidenceBand, b.confidenceBand));

  const bestBand = matches.length > 0 ? matches[0].confidenceBand : null;

  await recordScanLog({
    admin,
    studioId: event.studio_id,
    eventId: event.id,
    guestId: session.guestId,
    guestName: session.displayName,
    scanStatus: matches.length > 0 ? "matched" : "no_match",
    matchedCount: matches.length,
    indexedFacesAtScan: embeddings.length,
    bestConfidenceBand: bestBand,
    userAgent,
  });

  return NextResponse.json({
    ok: true,
    publishedPhotoCount: publishedPhotos.length,
    indexedFaceCount: embeddings.length,
    matches,
  });
}
