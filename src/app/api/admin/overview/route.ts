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

export async function GET() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient()!;

  const [studiosRes, usersRes, eventsRes, smtpRes, logsRes] = await Promise.all([
    admin.from("studios").select("id, name, slug, status, storage_quota_bytes, plan_tier, created_at").order("created_at", { ascending: false }).limit(50),
    admin.from("profiles").select("id, full_name, email, phone, platform_role, status, created_at").order("created_at", { ascending: false }).limit(50),
    admin.from("events").select("id, studio_id, title, slug, status, photo_count, storage_used_bytes, created_at").order("created_at", { ascending: false }).limit(50),
    admin.from("platform_smtp_settings").select("enabled, last_test_status, last_test_at").eq("id", 1).single(),
    admin.from("audit_logs").select("id, actor_role, action, target_type, target_id, metadata, created_at").order("created_at", { ascending: false }).limit(40),
  ]);

  const totalStorageBytes = (eventsRes.data ?? []).reduce(
    (sum, ev) => sum + Number(ev.storage_used_bytes ?? 0),
    0
  );

  return NextResponse.json({
    metrics: {
      studiosCount: studiosRes.data?.length ?? 0,
      usersCount: usersRes.data?.length ?? 0,
      eventsCount: eventsRes.data?.length ?? 0,
      totalStorageBytes,
    },
    studios: studiosRes.data ?? [],
    users: usersRes.data ?? [],
    events: eventsRes.data ?? [],
    logs: logsRes.data ?? [],
    integrations: {
      supabasePublic: isSupabaseConfigured(),
      supabaseServiceRole: isServiceRoleConfigured(),
      encryptionKey: isEncryptionKeyConfigured(),
      googleOAuth: isGoogleOAuthConfigured(),
      faceMatchService: isFaceMatchServiceConfigured(),
      smtpEnabled: Boolean(smtpRes.data?.enabled),
      smtpStatus: smtpRes.data?.last_test_status ?? "untested",
    },
  });
}
