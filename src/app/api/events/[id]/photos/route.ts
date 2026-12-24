import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";

const bulkDeleteSchema = z.object({
  photoIds: z.array(z.string().uuid()).min(1).max(200),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireEventStudioAccess(id, [
    "Owner",
    "Admin",
    "Photographer",
    "Editor",
    "Assistant",
  ]);
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient()!;
  const { data: rows, error } = await admin
    .from("photos")
    .select(
      "id, event_id, function_id, filename, object_key, mime_type, file_size_bytes, width, height, sha256_hash, status, is_published_to_guest, is_favorite, faces_detected, face_indexed_at, captured_at, archived_at, created_at"
    )
    .eq("studio_id", auth.studioId)
    .eq("event_id", id)
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    return NextResponse.json({ error: "Could not load event photos." }, { status: 500 });
  }

  const keys = (rows ?? []).map((r) => r.object_key).filter(Boolean);
  const signedMap = new Map<string, string>();
  if (keys.length > 0) {
    const { data: signedList } = await admin.storage
      .from("chitrasetu-events")
      .createSignedUrls(keys, 3600);
    for (const item of signedList ?? []) {
      if (item.path && item.signedUrl) {
        signedMap.set(item.path, item.signedUrl);
      }
    }
  }

  return NextResponse.json({
    photos: (rows ?? []).map((p) => ({
      ...p,
      url: signedMap.get(p.object_key) ?? "",
    })),
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireEventStudioAccess(id, ["Owner", "Admin", "Photographer", "Editor"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = bulkDeleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide valid photo IDs to delete." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient()!;
  const { data: rows } = await admin
    .from("photos")
    .select("id, object_key")
    .eq("studio_id", auth.studioId)
    .eq("event_id", id)
    .in("id", parsed.data.photoIds);

  const validRows = rows ?? [];
  if (validRows.length === 0) {
    return NextResponse.json({ ok: true, deleted: 0 });
  }

  const objectKeys = validRows.map((r) => r.object_key).filter(Boolean);
  if (objectKeys.length > 0) {
    await admin.storage.from("chitrasetu-events").remove(objectKeys);
  }

  await admin
    .from("photos")
    .delete()
    .eq("studio_id", auth.studioId)
    .eq("event_id", id)
    .in("id", validRows.map((r) => r.id));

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

  return NextResponse.json({ ok: true, deleted: validRows.length });
}
