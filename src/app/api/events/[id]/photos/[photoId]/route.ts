import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";

const patchPhotoSchema = z.object({
  isPublishedToGuest: z.boolean().optional(),
  isFavorite: z.boolean().optional(),
  status: z.enum(["ready", "hidden", "queued", "failed"]).optional(),
  archived: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; photoId: string }> }
) {
  const { id, photoId } = await context.params;
  const auth = await requireEventStudioAccess(id, ["Owner", "Admin", "Photographer", "Editor"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = patchPhotoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid photo update." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient()!;
  const update: Record<string, unknown> = {};
  if (parsed.data.isPublishedToGuest !== undefined) {
    update.is_published_to_guest = parsed.data.isPublishedToGuest;
  }
  if (parsed.data.isFavorite !== undefined) update.is_favorite = parsed.data.isFavorite;
  if (parsed.data.status !== undefined) update.status = parsed.data.status;
  if (parsed.data.archived !== undefined) {
    update.archived_at = parsed.data.archived ? new Date().toISOString() : null;
  }

  const { data, error } = await admin
    .from("photos")
    .update(update)
    .eq("id", photoId)
    .eq("event_id", id)
    .eq("studio_id", auth.studioId)
    .select("id, status, is_published_to_guest, is_favorite, archived_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Photo not found or update failed." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, photo: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; photoId: string }> }
) {
  const { id, photoId } = await context.params;
  const auth = await requireEventStudioAccess(id, ["Owner", "Admin", "Photographer", "Editor"]);
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient()!;
  const { data: photo } = await admin
    .from("photos")
    .select("id, object_key")
    .eq("id", photoId)
    .eq("event_id", id)
    .eq("studio_id", auth.studioId)
    .single();

  if (!photo) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  if (photo.object_key) {
    await admin.storage.from("chitrasetu-events").remove([photo.object_key]);
  }

  await admin
    .from("photos")
    .delete()
    .eq("id", photoId)
    .eq("event_id", id)
    .eq("studio_id", auth.studioId);

  const { data: remaining } = await admin
    .from("photos")
    .select("file_size_bytes, faces_detected, archived_at")
    .eq("event_id", id);
  const active = (remaining ?? []).filter((r) => !r.archived_at);
  await admin
    .from("events")
    .update({
      photo_count: active.length,
      storage_used_bytes: active.reduce((s, r) => s + Number(r.file_size_bytes ?? 0), 0),
      faces_indexed_count: active.reduce((s, r) => s + Number(r.faces_detected ?? 0), 0),
    })
    .eq("id", id);

  return NextResponse.json({ ok: true, deletedId: photoId });
}
