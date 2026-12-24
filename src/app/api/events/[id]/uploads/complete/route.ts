import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";
import { validatePathBelongsToEvent } from "@/lib/security/permissions";

const completeUploadSchema = z.object({
  objectKey: z.string().trim().min(1).max(300),
  filename: z.string().trim().min(1).max(180),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/tiff"]),
  fileSizeBytes: z.coerce.number().int().min(1).max(80 * 1024 * 1024),
  width: z.coerce.number().int().positive().max(20000).optional(),
  height: z.coerce.number().int().positive().max(20000).optional(),
  sha256Hash: z.string().trim().max(128).optional(),
  functionName: z.string().trim().max(60).optional(),
  publishToGuest: z.boolean().optional().default(true),
});

async function recalculateEventTotals(admin: ReturnType<typeof createSupabaseAdminClient>, eventId: string) {
  if (!admin) return;
  const { data: rows } = await admin
    .from("photos")
    .select("file_size_bytes, faces_detected, archived_at")
    .eq("event_id", eventId);

  const active = (rows ?? []).filter((r) => !r.archived_at);
  const photoCount = active.length;
  const storageBytes = active.reduce((sum, r) => sum + Number(r.file_size_bytes ?? 0), 0);
  const facesCount = active.reduce((sum, r) => sum + Number(r.faces_detected ?? 0), 0);

  await admin
    .from("events")
    .update({
      photo_count: photoCount,
      storage_used_bytes: storageBytes,
      faces_indexed_count: facesCount,
    })
    .eq("id", eventId);
}

/**
 * Confirms a completed direct-to-storage upload, verifies the object belongs
 * strictly to studio/{studio_id}/event/{event_id}/, inserts the `public.photos`
 * record, and returns a short-lived signed preview URL.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireEventStudioAccess(id, ["Owner", "Admin", "Photographer", "Editor"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = completeUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid upload confirmation payload." },
      { status: 400 }
    );
  }

  if (!validatePathBelongsToEvent(parsed.data.objectKey, auth.studioId, id)) {
    return NextResponse.json({ error: "Object key outside event boundary." }, { status: 403 });
  }

  const admin = createSupabaseAdminClient()!;

  // Verify the uploaded file actually exists in storage before recording it in DB
  const lastSlash = parsed.data.objectKey.lastIndexOf("/");
  const dir = parsed.data.objectKey.slice(0, lastSlash);
  const baseName = parsed.data.objectKey.slice(lastSlash + 1);
  const { data: listed, error: listErr } = await admin.storage
    .from("chitrasetu-events")
    .list(dir, { limit: 100, search: baseName });

  if (listErr || !(listed ?? []).some((obj) => obj.name === baseName)) {
    return NextResponse.json(
      { error: "Uploaded object could not be verified in event storage." },
      { status: 400 }
    );
  }

  let functionId: string | null = null;
  if (parsed.data.functionName) {
    const { data: fn } = await admin
      .from("event_functions")
      .select("id")
      .eq("event_id", id)
      .eq("name", parsed.data.functionName)
      .maybeSingle();
    functionId = fn?.id ?? null;
  }

  const { data: photo, error: insertErr } = await admin
    .from("photos")
    .insert({
      studio_id: auth.studioId,
      event_id: id,
      function_id: functionId,
      filename: parsed.data.filename,
      object_key: parsed.data.objectKey,
      mime_type: parsed.data.mimeType,
      file_size_bytes: parsed.data.fileSizeBytes,
      width: parsed.data.width ?? null,
      height: parsed.data.height ?? null,
      sha256_hash: parsed.data.sha256Hash ?? null,
      status: "ready",
      is_published_to_guest: parsed.data.publishToGuest,
      uploaded_by: auth.userId,
    })
    .select("id, event_id, function_id, filename, object_key, mime_type, file_size_bytes, width, height, sha256_hash, status, is_published_to_guest, is_favorite, faces_detected, face_indexed_at, created_at")
    .single();

  if (insertErr || !photo) {
    return NextResponse.json(
      { error: insertErr?.message ?? "Failed to save photo record." },
      { status: 500 }
    );
  }

  await recalculateEventTotals(admin, id);

  const { data: signed } = await admin.storage
    .from("chitrasetu-events")
    .createSignedUrl(photo.object_key, 3600);

  return NextResponse.json({
    ok: true,
    photo: {
      ...photo,
      url: signed?.signedUrl ?? "",
    },
  });
}
