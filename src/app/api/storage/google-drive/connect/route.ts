import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireEventStudioAccess } from "@/lib/security/server-auth";
import {
  buildGoogleOAuthUrl,
  isGoogleDriveServerConfigured,
} from "@/lib/storage/google-drive-server";
import { isHttpsRequest } from "@/lib/guest/guest-session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const eventId = url.searchParams.get("eventId");
  if (!eventId) {
    return NextResponse.json({ error: "eventId query parameter is required." }, { status: 400 });
  }

  if (!isGoogleDriveServerConfigured()) {
    return NextResponse.json(
      {
        error:
          "Google Drive OAuth is not configured on the server. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and APP_ENCRYPTION_KEY.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const auth = await requireEventStudioAccess(eventId, ["Owner", "Admin", "Photographer"]);
  if (!auth.ok) return auth.response;

  const nonce = crypto.randomBytes(16).toString("hex");
  const statePayload = Buffer.from(
    JSON.stringify({ nonce, eventId, studioId: auth.studioId, userId: auth.userId })
  ).toString("base64url");

  const authUrl = buildGoogleOAuthUrl(statePayload);
  const res = NextResponse.json({ ok: true, authUrl });
  res.cookies.set("cs_gdrive_oauth_nonce", nonce, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/api/storage/google-drive/callback",
    maxAge: 600,
  });
  return res;
}
