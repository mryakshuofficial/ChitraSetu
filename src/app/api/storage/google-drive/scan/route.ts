import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";
import {
  decryptGoogleCredentials,
  isGoogleDriveServerConfigured,
  refreshGoogleAccessToken,
  scanDriveFolderPhotos,
} from "@/lib/storage/google-drive-server";

const scanSchema = z.object({ eventId: z.string().uuid() });

export async function POST(request: Request) {
  if (!isGoogleDriveServerConfigured()) {
    return NextResponse.json({ code: "NOT_CONFIGURED", error: "Google Drive OAuth is not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = scanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid eventId is required." }, { status: 400 });
  }

  const auth = await requireEventStudioAccess(parsed.data.eventId, ["Owner", "Admin", "Photographer"]);
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient()!;
  const { data: assignment } = await admin
    .from("event_storage_assignments")
    .select("connection_id, external_folder_id")
    .eq("event_id", parsed.data.eventId)
    .eq("studio_id", auth.studioId)
    .eq("provider", "google-drive")
    .maybeSingle();

  if (!assignment?.connection_id || !assignment.external_folder_id) {
    return NextResponse.json(
      { error: "Connect Google Drive and assign a folder to this event first." },
      { status: 400 }
    );
  }

  const { data: conn } = await admin
    .from("storage_connections")
    .select("encrypted_credentials")
    .eq("id", assignment.connection_id)
    .eq("studio_id", auth.studioId)
    .single();

  if (!conn?.encrypted_credentials) {
    return NextResponse.json({ error: "Stored credentials missing. Reconnect Google Drive." }, { status: 400 });
  }

  try {
    const creds = decryptGoogleCredentials(conn.encrypted_credentials);
    const accessToken = await refreshGoogleAccessToken(creds.refreshToken);
    const files = await scanDriveFolderPhotos(accessToken, assignment.external_folder_id);
    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

    return NextResponse.json({
      ok: true,
      folderId: assignment.external_folder_id,
      fileCount: files.length,
      totalBytes,
      files,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to scan Drive folder." },
      { status: 502 }
    );
  }
}
