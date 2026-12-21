import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import type { StudioRole } from "@/lib/supabase/database.types";

export interface SuperAdminAuthContext {
  userId: string;
  email: string | null;
}

export async function requireSuperAdmin(): Promise<
  | { ok: true; ctx: SuperAdminAuthContext }
  | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Supabase server credentials are not configured.",
          code: "NOT_CONFIGURED",
        },
        { status: 503 }
      ),
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Auth unavailable." }, { status: 503 }),
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Admin database client unavailable." }, { status: 503 }),
    };
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("platform_role, status, email")
    .eq("id", user.id)
    .single();

  if (!profile || profile.platform_role !== "SUPER_ADMIN" || profile.status !== "active") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Platform Super Admin privileges required." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, ctx: { userId: user.id, email: profile.email ?? user.email ?? null } };
}

export async function requireEventStudioAccess(
  eventId: string,
  allowedRoles: StudioRole[]
): Promise<
  | { ok: true; userId: string; studioId: string; role: StudioRole }
  | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase server credentials are not configured.", code: "NOT_CONFIGURED" },
        { status: 503 }
      ),
    };
  }

  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  if (!supabase || !admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Backend client unavailable." }, { status: 503 }),
    };
  }

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr || !user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  // Always resolve studio_id from the DB event row — never trust client-supplied studio_id
  const { data: eventRow } = await admin
    .from("events")
    .select("id, studio_id")
    .eq("id", eventId)
    .single();

  if (!eventRow) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Event not found." }, { status: 404 }),
    };
  }

  const { data: membership } = await admin
    .from("studio_members")
    .select("role, status")
    .eq("studio_id", eventRow.studio_id)
    .eq("user_id", user.id)
    .single();

  if (!membership || membership.status !== "active" || !allowedRoles.includes(membership.role as StudioRole)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "You do not have permission to access this event." },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    userId: user.id,
    studioId: eventRow.studio_id,
    role: membership.role as StudioRole,
  };
}
