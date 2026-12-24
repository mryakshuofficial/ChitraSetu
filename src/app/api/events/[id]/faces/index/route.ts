import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";
import {
  FACE_EMBEDDING_DIM,
  FACE_MODEL_VERSION,
  isValidDescriptor,
  toVectorLiteral,
} from "@/lib/face/face-math";

const indexFacesSchema = z.object({
  photoId: z.string().uuid(),
  descriptors: z.array(z.array(z.number().finite()).length(FACE_EMBEDDING_DIM)).max(80),
  modelVersion: z.string().trim().min(1).max(80).default(FACE_MODEL_VERSION),
});

/**
 * Authenticated studio endpoint that stores 128-D face descriptors extracted
 * from an event photo into `public.face_embeddings`, strictly scoped to the
 * verified (studio_id, event_id, photo_id).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireEventStudioAccess(id, ["Owner", "Admin", "Photographer", "Editor"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = indexFacesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid face descriptor payload." },
      { status: 400 }
    );
  }

  for (const d of parsed.data.descriptors) {
    if (!isValidDescriptor(d)) {
      return NextResponse.json({ error: "Descriptor values out of range." }, { status: 400 });
    }
  }

  const admin = createSupabaseAdminClient()!;

  // Verify photo belongs strictly to this event & studio
  const { data: photo } = await admin
    .from("photos")
    .select("id")
    .eq("id", parsed.data.photoId)
    .eq("event_id", id)
    .eq("studio_id", auth.studioId)
    .single();

  if (!photo) {
    return NextResponse.json({ error: "Photo not found in this event." }, { status: 404 });
  }

  // Replace existing embeddings for this photo idempotently
  await admin
    .from("face_embeddings")
    .delete()
    .eq("event_id", id)
    .eq("photo_id", parsed.data.photoId);

  if (parsed.data.descriptors.length > 0) {
    const rows = parsed.data.descriptors.map((desc) => ({
      studio_id: auth.studioId,
      event_id: id,
      photo_id: parsed.data.photoId,
      embedding: toVectorLiteral(desc),
      model_version: parsed.data.modelVersion,
    }));

    const { error: insertErr } = await admin.from("face_embeddings").insert(rows);
    if (insertErr) {
      return NextResponse.json(
        { error: `Failed to store face embeddings: ${insertErr.message}` },
        { status: 500 }
      );
    }
  }

  const now = new Date().toISOString();
  await admin
    .from("photos")
    .update({
      faces_detected: parsed.data.descriptors.length,
      face_indexed_at: now,
    })
    .eq("id", parsed.data.photoId)
    .eq("event_id", id);

  // Recalculate total indexed faces for this event
  const { count: totalFaces } = await admin
    .from("face_embeddings")
    .select("id", { count: "exact", head: true })
    .eq("event_id", id);

  await admin
    .from("events")
    .update({ faces_indexed_count: totalFaces ?? 0 })
    .eq("id", id);

  return NextResponse.json({
    ok: true,
    photoId: parsed.data.photoId,
    facesDetected: parsed.data.descriptors.length,
    totalEventFaces: totalFaces ?? 0,
    indexedAt: now,
  });
}
