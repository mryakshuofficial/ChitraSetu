import crypto from "crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";
import { guestConsentSchema } from "@/lib/security/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIpFromHeaders(request.headers);
  const limit = checkRateLimit(`guest-consent:${ip}:${slug}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = guestConsentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid consent request." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ code: "NOT_CONFIGURED", error: "Database not configured." }, { status: 503 });
  }

  const { data: event } = await admin
    .from("events")
    .select("id, qr_enabled, archived_at")
    .eq("slug", slug)
    .single();

  if (!event || event.archived_at || !event.qr_enabled) {
    return NextResponse.json({ error: "This event QR link is unavailable or revoked." }, { status: 404 });
  }

  const rawSessionToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawSessionToken).digest("hex");

  const { data: guest, error: gErr } = await admin
    .from("guest_profiles")
    .insert({
      event_id: event.id,
      display_name: parsed.data.displayName,
      auth_provider: "manual",
      opaque_session_token_hash: tokenHash,
    })
    .select("id, display_name")
    .single();

  if (gErr || !guest) {
    return NextResponse.json({ error: "Could not register guest profile." }, { status: 500 });
  }

  await admin.from("guest_event_access").insert({
    event_id: event.id,
    guest_id: guest.id,
    granted_via: "qr",
  });

  const retentionExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await admin.from("guest_consents").insert({
    event_id: event.id,
    guest_id: guest.id,
    policy_version: parsed.data.policyVersion,
    consent_granted: true,
    selfie_retention_expires_at: retentionExpires,
  });

  const res = NextResponse.json({
    ok: true,
    guestId: guest.id,
    displayName: guest.display_name,
    retentionExpiresAt: retentionExpires,
  });

  // Set opaque HttpOnly cookie scoped strictly to this guest flow (never raw tokens in localStorage!)
  res.cookies.set(`cs_guest_${slug.slice(0, 24)}`, rawSessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: `/guest/${slug}`,
    maxAge: 60 * 60 * 24,
  });

  return res;
}
