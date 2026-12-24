import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  encryptGoogleCredentials,
  exchangeGoogleCodeForTokens,
  isGoogleDriveServerConfigured,
} from "@/lib/storage/google-drive-server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const stateRaw = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

  if (oauthError) {
    return NextResponse.redirect(`${baseUrl}/dashboard/storage?gdrive=denied`);
  }

  if (!isGoogleDriveServerConfigured() || !code || !stateRaw) {
    return NextResponse.redirect(`${baseUrl}/dashboard/storage?gdrive=not-configured`);
  }

  let state: { nonce: string; eventId: string; studioId: string; userId: string };
  try {
    state = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8"));
  } catch {
    return NextResponse.redirect(`${baseUrl}/dashboard/storage?gdrive=invalid-state`);
  }

  const cookieStore = await cookies();
  const savedNonce = cookieStore.get("cs_gdrive_oauth_nonce")?.value;
  if (!savedNonce || savedNonce !== state.nonce) {
    return NextResponse.redirect(`${baseUrl}/dashboard/events/${state.eventId}?tab=storage&gdrive=state-mismatch`);
  }

  try {
    const tokens = await exchangeGoogleCodeForTokens(code);
    if (!tokens.refresh_token) {
      return NextResponse.redirect(`${baseUrl}/dashboard/events/${state.eventId}?tab=storage&gdrive=no-refresh-token`);
    }

    let accountEmail: string | undefined;
    try {
      const infoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      if (infoRes.ok) {
        const info = (await infoRes.json()) as { email?: string };
        accountEmail = info.email;
      }
    } catch {
      // Optional metadata only
    }

    const encryptedCredentials = encryptGoogleCredentials({
      refreshToken: tokens.refresh_token,
      accountEmail,
    });

    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.redirect(`${baseUrl}/dashboard/events/${state.eventId}?tab=storage&gdrive=db-unavailable`);
    }

    const { data: conn, error: connErr } = await admin
      .from("storage_connections")
      .insert({
        studio_id: state.studioId,
        provider: "google-drive",
        label: accountEmail ? `Google Drive (${accountEmail})` : "Google Drive",
        status: "connected",
        encrypted_credentials: encryptedCredentials,
        created_by: state.userId,
        last_sync_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (connErr || !conn) {
      throw connErr ?? new Error("Failed to save Google Drive connection.");
    }

    // Bind connection to this event WITHOUT selecting a folder yet (photographer must explicitly pick/create a folder)
    await admin.from("event_storage_assignments").upsert(
      {
        studio_id: state.studioId,
        event_id: state.eventId,
        connection_id: conn.id,
        provider: "google-drive",
        object_prefix: `studio/${state.studioId}/event/${state.eventId}`,
        status: "connected",
        last_verified_at: new Date().toISOString(),
      },
      { onConflict: "event_id" }
    );

    await admin.from("audit_logs").insert({
      actor_user_id: state.userId,
      studio_id: state.studioId,
      event_id: state.eventId,
      action: "event.google_drive.connected",
      target_type: "storage_connections",
      target_id: conn.id,
      metadata: { accountEmail: accountEmail ?? null },
    });

    const res = NextResponse.redirect(
      `${baseUrl}/dashboard/events/${state.eventId}?tab=storage&gdrive=connected`
    );
    res.cookies.delete("cs_gdrive_oauth_nonce");
    return res;
  } catch {
    return NextResponse.redirect(
      `${baseUrl}/dashboard/events/${state.eventId}?tab=storage&gdrive=error`
    );
  }
}
