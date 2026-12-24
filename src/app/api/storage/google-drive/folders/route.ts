import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";
import {
  createDriveFolder,
  decryptGoogleCredentials,
  isGoogleDriveServerConfigured,
  listDriveFolders,
  refreshGoogleAccessToken,
  verifyDriveFolderAccess,
} from "@/lib/storage/google-drive-server";

const folderActionSchema = z.discriminatedUnion("action", [
  z.object({
    eventId: z.string().uuid(),
    action: z.literal("select"),
    folderId: z.string().min(1).max(255),
  }),
  z.object({
    eventId: z.string().uuid(),
    action: z.literal("create"),
    folderName: z.string().trim().min(2).max(120),
    parentId: z.string().optional(),
  }),
]);

async function resolveEventDriveAccessToken(eventId: string, studioId: string) {
  const admin = createSupabaseAdminClient()!;
  const { data: assignment } = await admin
    .from("event_storage_assignments")
    .select("connection_id")
    .eq("event_id", eventId)
    .eq("studio_id", studioId)
    .eq("provider", "google-drive")
    .maybeSingle();

  if (!assignment?.connection_id) {
    throw new Error("Google Drive is not connected for this event yet.");
  }

  const { data: conn } = await admin
    .from("storage_connections")
    .select("id, encrypted_credentials")
    .eq("id", assignment.connection_id)
    .eq("studio_id", studioId)
    .single();

  if (!conn?.encrypted_credentials) {
    throw new Error("Stored Google Drive credentials are missing. Reconnect your account.");
  }

  const creds = decryptGoogleCredentials(conn.encrypted_credentials);
  const accessToken = await refreshGoogleAccessToken(creds.refreshToken);
  return { accessToken, connectionId: conn.id };
}

export async function GET(request: Request) {
  if (!isGoogleDriveServerConfigured()) {
    return NextResponse.json({ code: "NOT_CONFIGURED", error: "Google Drive OAuth is not configured." }, { status: 503 });
  }
  const url = new URL(request.url);
  const eventId = url.searchParams.get("eventId");
  const parentId = url.searchParams.get("parentId") ?? undefined;
  if (!eventId) {
    return NextResponse.json({ error: "eventId is required." }, { status: 400 });
  }

  const auth = await requireEventStudioAccess(eventId, ["Owner", "Admin", "Photographer"]);
  if (!auth.ok) return auth.response;

  try {
    const { accessToken } = await resolveEventDriveAccessToken(eventId, auth.studioId);
    const folders = await listDriveFolders(accessToken, parentId);
    return NextResponse.json({ folders });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list Drive folders." },
      { status: 400 }
    );
  }
}

export async function POST(request: Request) {
  if (!isGoogleDriveServerConfigured()) {
    return NextResponse.json({ code: "NOT_CONFIGURED", error: "Google Drive OAuth is not configured." }, { status: 503 });
  }
  const body = await request.json().catch(() => null);
  const parsed = folderActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid folder request." }, { status: 400 });
  }

  const auth = await requireEventStudioAccess(parsed.data.eventId, ["Owner", "Admin", "Photographer"]);
  if (!auth.ok) return auth.response;

  try {
    const { accessToken } = await resolveEventDriveAccessToken(parsed.data.eventId, auth.studioId);
    const folder =
      parsed.data.action === "create"
        ? await createDriveFolder(accessToken, parsed.data.folderName, parsed.data.parentId)
        : await verifyDriveFolderAccess(accessToken, parsed.data.folderId);

    const admin = createSupabaseAdminClient()!;
    await admin
      .from("event_storage_assignments")
      .update({
        external_folder_id: folder.id,
        status: "connected",
        last_verified_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("event_id", parsed.data.eventId)
      .eq("studio_id", auth.studioId);

    await admin.from("audit_logs").insert({
      actor_user_id: auth.userId,
      actor_role: auth.role,
      studio_id: auth.studioId,
      event_id: parsed.data.eventId,
      action: parsed.data.action === "create" ? "event.google_drive.folder_created" : "event.google_drive.folder_assigned",
      target_type: "event_storage_assignments",
      target_id: parsed.data.eventId,
      metadata: { folderId: folder.id, folderName: folder.name },
    });

    return NextResponse.json({ ok: true, folder });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to verify Drive folder." },
      { status: 400 }
    );
  }
}
