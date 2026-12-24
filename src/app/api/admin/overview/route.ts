import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/security/server-auth";
import {
  isEncryptionKeyConfigured,
  isFaceMatchServiceConfigured,
  isGoogleOAuthConfigured,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/env";

function buildMonthlySeries<T extends { created_at: string }>(rows: T[]) {
  const counts = new Map<string, number>();
  rows.forEach((row) => {
    const dt = new Date(row.created_at);
    if (Number.isNaN(dt.getTime())) return;
    const key = dt.toLocaleString("en-US", { month: "short", year: "2-digit" });
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
}

export async function GET() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient()!;

  const [studiosRes, usersRes, eventsRes, photosRes, assignmentsRes, smtpRes, logsRes] =
    await Promise.all([
      admin
        .from("studios")
        .select("id, name, slug, status, storage_quota_bytes, plan_tier, created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      admin
        .from("profiles")
        .select("id, full_name, email, phone, platform_role, status, created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      admin
        .from("events")
        .select("id, studio_id, title, slug, event_type, status, photo_count, storage_used_bytes, created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      admin.from("photos").select("id", { count: "exact", head: true }),
      admin.from("event_storage_assignments").select("provider"),
      admin
        .from("platform_smtp_settings")
        .select("enabled, last_test_status, last_test_at")
        .eq("id", 1)
        .single(),
      admin
        .from("audit_logs")
        .select("id, actor_role, action, target_type, target_id, metadata, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const studios = studiosRes.data ?? [];
  const users = usersRes.data ?? [];
  const events = eventsRes.data ?? [];
  const logs = logsRes.data ?? [];

  const totalStorageBytes = events.reduce((sum, ev) => sum + Number(ev.storage_used_bytes ?? 0), 0);
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const newStudios30d = studios.filter((s) => new Date(s.created_at).getTime() >= thirtyDaysAgo).length;

  // Real category distribution from PostgreSQL events
  const categoryMap = new Map<string, number>();
  events.forEach((ev) => {
    const key = ev.event_type || "Other";
    categoryMap.set(key, (categoryMap.get(key) ?? 0) + 1);
  });
  const eventCategories = Array.from(categoryMap.entries()).map(([name, count]) => ({
    name,
    count,
  }));

  // Real storage provider distribution from PostgreSQL event_storage_assignments
  const providerMap = new Map<string, number>();
  (assignmentsRes.data ?? []).forEach((row) => {
    const key = row.provider || "supabase-managed";
    providerMap.set(key, (providerMap.get(key) ?? 0) + 1);
  });
  const storageProviders = Array.from(providerMap.entries()).map(([provider, count]) => ({
    provider,
    count,
  }));

  // Real monthly storage consumption series
  const storageByMonth = new Map<string, number>();
  events.forEach((ev) => {
    const dt = new Date(ev.created_at);
    if (Number.isNaN(dt.getTime())) return;
    const key = dt.toLocaleString("en-US", { month: "short", year: "2-digit" });
    storageByMonth.set(key, (storageByMonth.get(key) ?? 0) + Number(ev.storage_used_bytes ?? 0));
  });
  const storageSeries = Array.from(storageByMonth.entries()).map(([label, bytes]) => ({
    label,
    gb: Number((bytes / (1024 * 1024 * 1024)).toFixed(2)),
  }));

  return NextResponse.json({
    metrics: {
      studiosCount: studios.length,
      newStudios30d,
      usersCount: users.length,
      eventsCount: events.length,
      photosCount: photosRes.count ?? 0,
      totalStorageBytes,
    },
    charts: {
      studioGrowth: buildMonthlySeries(studios),
      userGrowth: buildMonthlySeries(users),
      eventGrowth: buildMonthlySeries(events),
      storageSeries,
      eventCategories,
      storageProviders,
    },
    studios,
    users,
    events,
    logs,
    integrations: {
      supabasePublic: isSupabaseConfigured(),
      supabaseServiceRole: isServiceRoleConfigured(),
      encryptionKey: isEncryptionKeyConfigured(),
      googleOAuth: isGoogleOAuthConfigured(),
      faceMatchService: isFaceMatchServiceConfigured(),
      smtpEnabled: Boolean(smtpRes.data?.enabled),
      smtpStatus: smtpRes.data?.last_test_status ?? "untested",
      smtpLastTestAt: smtpRes.data?.last_test_at ?? null,
    },
  });
}
