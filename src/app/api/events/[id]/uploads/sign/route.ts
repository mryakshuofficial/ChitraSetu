import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";
import { buildEventStoragePath } from "@/lib/security/permissions";
import { signedUploadRequestSchema } from "@/lib/security/schemas";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";

/**
 * Issues a short-lived signed upload URL scoped strictly to:
 *   studio/{studio_id}/event/{event_id}/{originals|previews|thumbnails|exports}/{safeFilename}
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireEventStudioAccess(id, ["Owner", "Admin", "Photographer", "Editor"]);
  if (!auth.ok) return auth.response;

  const ip = getClientIpFromHeaders(request.headers);
  const limit = checkRateLimit(`upload-sign:${auth.userId}:${ip}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Upload request rate limit exceeded. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = signedUploadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid upload metadata." },
      { status: 400 }
    );
  }

  const objectKey = buildEventStoragePath({
    studioId: auth.studioId,
    eventId: id,
    prefix: parsed.data.prefix,
    filename: parsed.data.filename,
  });

  const admin = createSupabaseAdminClient()!;
  const { data, error } = await admin.storage
    .from("chitrasetu-events")
    .createSignedUploadUrl(objectKey);

  if (error || !data) {
    return NextResponse.json({ error: "Could not issue signed upload URL." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    bucket: "chitrasetu-events",
    objectKey,
    signedUrl: data.signedUrl,
    token: data.token,
  });
}
