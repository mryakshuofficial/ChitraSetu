import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";

const disconnectSchema = z.object({ eventId: z.string().uuid() });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = disconnectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid eventId is required." }, { status: 400 });
  }

  const auth = await requireEventStudioAccess(parsed.data.eventId, ["Owner", "Admin", "Photographer"]);
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient()!;
  await admin
    .from("event_storage_assignments")
    .update({
      provider: "supabase-managed",
      connection_id: null,
      external_folder_id: null,
      status: "disconnected",
      last_error: null,
    })
    .eq("event_id", parsed.data.eventId)
    .eq("studio_id", auth.studioId);

  await admin.from("audit_logs").insert({
    actor_user_id: auth.userId,
    actor_role: auth.role,
    studio_id: auth.studioId,
    event_id: parsed.data.eventId,
    action: "event.google_drive.disconnected",
    target_type: "event_storage_assignments",
    target_id: parsed.data.eventId,
    metadata: {},
  });

  return NextResponse.json({ ok: true });
}
