import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";
import { sanitizeObjectFilename } from "@/lib/security/permissions";

const importSchema = z.object({
  eventId: z.string().uuid(),
  mode: z.enum(["link", "copy"]).default("link"),
  files: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/tiff"]),
        size: z.number().int().min(0),
        width: z.number().int().optional(),
        height: z.number().int().optional(),
      })
    )
    .min(1)
    .max(200),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid import payload." }, { status: 400 });
  }

  const auth = await requireEventStudioAccess(parsed.data.eventId, ["Owner", "Admin", "Photographer"]);
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient()!;

  const rows = parsed.data.files.map((f) => ({
    studio_id: auth.studioId,
    event_id: parsed.data.eventId,
    filename: f.name,
    object_key: `gdrive/${f.id}/${sanitizeObjectFilename(f.name)}`,
    mime_type: f.mimeType,
    file_size_bytes: f.size,
    width: f.width ?? null,
    height: f.height ?? null,
    status: parsed.data.mode === "link" ? "ready" : "queued",
    uploaded_by: auth.userId,
  }));

  const { error } = await admin.from("photos").upsert(rows, { onConflict: "event_id,object_key" });
  if (error) {
    return NextResponse.json({ error: "Failed to record imported Drive photos." }, { status: 500 });
  }

  const totalBytes = parsed.data.files.reduce((sum, f) => sum + f.size, 0);
  const { data: countRow } = await admin
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("event_id", parsed.data.eventId);

  await admin
    .from("events")
    .update({
      photo_count: countRow ? undefined : parsed.data.files.length,
      storage_used_bytes: totalBytes,
    })
    .eq("id", parsed.data.eventId)
    .eq("studio_id", auth.studioId);

  await admin.from("audit_logs").insert({
    actor_user_id: auth.userId,
    actor_role: auth.role,
    studio_id: auth.studioId,
    event_id: parsed.data.eventId,
    action: "event.google_drive.imported",
    target_type: "photos",
    target_id: parsed.data.eventId,
    metadata: { mode: parsed.data.mode, count: parsed.data.files.length },
  });

  return NextResponse.json({
    ok: true,
    importedCount: parsed.data.files.length,
    mode: parsed.data.mode,
  });
}
