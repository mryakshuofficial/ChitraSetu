import crypto from "crypto";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

export function getGuestCookieName(slug: string): string {
  const hash = crypto.createHash("sha256").update(slug).digest("hex").slice(0, 12);
  return `cs_guest_${hash}`;
}

export function hashGuestSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim().toLowerCase() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export async function verifyGuestSessionForEvent(
  admin: SupabaseClient,
  slug: string,
  eventId: string
): Promise<{ guestId: string; displayName: string } | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(getGuestCookieName(slug))?.value;
  if (!rawToken || rawToken.length < 16) return null;

  const tokenHash = hashGuestSessionToken(rawToken);
  const { data: guest } = await admin
    .from("guest_profiles")
    .select("id, display_name, deleted_at")
    .eq("event_id", eventId)
    .eq("opaque_session_token_hash", tokenHash)
    .maybeSingle();

  if (!guest || guest.deleted_at) return null;

  const { data: consent } = await admin
    .from("guest_consents")
    .select("consent_granted, withdrawn_at")
    .eq("event_id", eventId)
    .eq("guest_id", guest.id)
    .order("granted_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!consent || !consent.consent_granted || consent.withdrawn_at) return null;

  return { guestId: guest.id, displayName: guest.display_name };
}
