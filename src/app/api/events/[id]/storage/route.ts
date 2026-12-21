import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";
import { eventStorageAssignmentSchema } from "@/lib/security/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireEventStudioAccess(id, ["Owner", "Admin", "Photographer", "Editor", "Assistant"]);
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient()!;
  const { data } = await admin
    .from("event_storage_assignments")
    .select("id, provider, object_prefix, external_folder_id, explicit_connection_reuse, status, last_verified_at, last_error, updated_at")
    .eq("event_id", id)
    .eq("studio_id", auth.studioId)
    .maybeSingle();

  return NextResponse.json({
    assignment: data ?? {
      provider: "supabase-managed",
      object_prefix: `studio/${auth.studioId}/event/${id}`,
      status: "connected",
      explicit_connection_reuse: false,
    },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireEventStudioAccess(id, ["Owner", "Admin", "Photographer"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = eventStorageAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid storage assignment." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient()!;
  const objectPrefix = `studio/${auth.studioId}/event/${id}`;

  // If referencing an existing studio connection, verify it belongs to THIS studio!
  if (parsed.data.connectionId) {
    const { data: conn } = await admin
      .from("storage_connections")
      .select("id, studio_id")
      .eq("id", parsed.data.connectionId)
      .eq("studio_id", auth.studioId)
      .single();
    if (!conn) {
      return NextResponse.json(
        { error: "Referenced storage connection does not belong to this studio." },
        { status: 403 }
      );
    }
  }

  const nextStatus = parsed.data.provider === "supabase-managed" ? "connected" : "not-configured";

  const { error } = await admin.from("event_storage_assignments").upsert(
    {
      studio_id: auth.studioId,
      event_id: id,
      connection_id: parsed.data.connectionId ?? null,
      provider: parsed.data.provider,
      object_prefix: objectPrefix,
      external_folder_id: parsed.data.externalFolderId ?? null,
      explicit_connection_reuse: parsed.data.explicitConnectionReuse,
      status: nextStatus,
    },
    { onConflict: "event_id" }
  );

  if (error) {
    return NextResponse.json({ error: "Failed to save event storage assignment." }, { status: 500 });
  }

  await admin.from("audit_logs").insert({
    actor_user_id: auth.userId,
    actor_role: auth.role,
    studio_id: auth.studioId,
    event_id: id,
    action: "event.storage.assigned",
    target_type: "event_storage_assignments",
    target_id: id,
    metadata: {
      provider: parsed.data.provider,
      explicitConnectionReuse: parsed.data.explicitConnectionReuse,
      objectPrefix,
    },
  });

  return NextResponse.json({ ok: true, objectPrefix, status: nextStatus });
}
