import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import {
  isFaceMatchServiceConfigured,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/env";

/**
 * Real PostgreSQL-backed Studio Dashboard Overview API.
 * Strictly scopes all reads to the authenticated user's active studio memberships.
 * Returns zero counts and empty arrays when the database has no records.
 */
export async function GET() {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return NextResponse.json(
      { code: "NOT_CONFIGURED", error: "Supabase credentials are not configured." },
      { status: 503 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  if (!supabase || !admin) {
    return NextResponse.json({ error: "Backend client unavailable." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: memberships } = await admin
    .from("studio_members")
    .select("studio_id, role")
    .eq("user_id", user.id)
    .eq("status", "active");

  const studioIds = (memberships ?? []).map((m) => m.studio_id);
  if (studioIds.length === 0) {
    return NextResponse.json({
      metrics: {
        eventsCount: 0,
        clientsCount: 0,
        photosCount: 0,
        facesIndexed: null,
        storageUsedBytes: 0,
        storageQuotaBytes: 0,
      },
      faceRecognitionConfigured: isFaceMatchServiceConfigured(),
      uploadSeries: [],
      categorySeries: [],
      recentEvents: [],
      recentActivity: [],
    });
  }

  const [studiosRes, clientsRes, eventsRes, photosRes, logsRes] = await Promise.all([
    admin.from("studios").select("id, storage_quota_bytes").in("id", studioIds),
    admin.from("clients").select("id", { count: "exact", head: true }).in("studio_id", studioIds),
    admin
      .from("events")
      .select("id, slug, title, event_type, event_date, venue_city, status, photo_count, storage_used_bytes, cover_photo_url, created_at")
      .in("studio_id", studioIds)
      .is("archived_at", null)
      .order("created_at", { ascending: false }),
    admin
      .from("photos")
      .select("id, created_at, file_size_bytes")
      .in("studio_id", studioIds)
      .is("archived_at", null),
    admin
      .from("audit_logs")
      .select("id, action, target_type, created_at")
      .in("studio_id", studioIds)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const events = eventsRes.data ?? [];
  const photos = photosRes.data ?? [];
  const storageQuotaBytes = (studiosRes.data ?? []).reduce(
    (sum, s) => sum + Number(s.storage_quota_bytes ?? 0),
    0
  );
  const storageUsedBytes = photos.reduce((sum, p) => sum + Number(p.file_size_bytes ?? 0), 0);

  const catMap = new Map<string, number>();
  events.forEach((ev) => {
    const k = ev.event_type || "Other";
    catMap.set(k, (catMap.get(k) ?? 0) + 1);
  });

  const uploadMap = new Map<string, number>();
  photos.forEach((p) => {
    const dt = new Date(p.created_at);
    if (Number.isNaN(dt.getTime())) return;
    const label = dt.toLocaleString("en-US", { month: "short", day: "numeric" });
    uploadMap.set(label, (uploadMap.get(label) ?? 0) + 1);
  });

  return NextResponse.json({
    metrics: {
      eventsCount: events.length,
      clientsCount: clientsRes.count ?? 0,
      photosCount: photos.length,
      facesIndexed: isFaceMatchServiceConfigured() ? 0 : null,
      storageUsedBytes,
      storageQuotaBytes,
    },
    faceRecognitionConfigured: isFaceMatchServiceConfigured(),
    uploadSeries: Array.from(uploadMap.entries()).map(([label, uploads]) => ({ label, uploads })),
    categorySeries: Array.from(catMap.entries()).map(([name, count]) => ({ name, count })),
    recentEvents: events.slice(0, 6),
    recentActivity: logsRes.data ?? [],
  });
}
