import { decryptSecret, encryptSecret } from "@/lib/security/encryption";
import { isEncryptionKeyConfigured } from "@/lib/supabase/env";

/**
 * SERVER-ONLY Google Drive OAuth 2.0 & Drive API v3 Helper
 * - Refresh tokens are encrypted via AES-256-GCM before storage in PostgreSQL.
 * - Never expose access tokens, refresh tokens, or client secrets to browser code.
 */

export const GOOGLE_DRIVE_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/drive.readonly",
  "https://www.googleapis.com/auth/drive.file",
].join(" ");

export const SUPPORTED_DRIVE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/tiff",
];

export interface StoredGoogleCredentials {
  refreshToken: string;
  accountEmail?: string;
}

export function getGoogleDriveRedirectUri(): string {
  if (process.env.GOOGLE_DRIVE_REDIRECT_URI) return process.env.GOOGLE_DRIVE_REDIRECT_URI;
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/api/storage/google-drive/callback`;
}

export function isGoogleDriveServerConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      isEncryptionKeyConfigured()
  );
}

export function buildGoogleOAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
    redirect_uri: getGoogleDriveRedirectUri(),
    response_type: "code",
    scope: GOOGLE_DRIVE_SCOPES,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCodeForTokens(code: string): Promise<{
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in: number;
}> {
  const body = new URLSearchParams({
    code,
    client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
    client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    redirect_uri: getGoogleDriveRedirectUri(),
    grant_type: "authorization_code",
  });

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Google token exchange failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  return res.json();
}

export async function refreshGoogleAccessToken(refreshToken: string): Promise<string> {
  const body = new URLSearchParams({
    client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
    client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    throw new Error("Google Drive authorization expired or was revoked. Please reconnect.");
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export function encryptGoogleCredentials(creds: StoredGoogleCredentials): string {
  return encryptSecret(JSON.stringify(creds));
}

export function decryptGoogleCredentials(encrypted: string): StoredGoogleCredentials {
  return JSON.parse(decryptSecret(encrypted)) as StoredGoogleCredentials;
}

export interface DriveFolderEntry {
  id: string;
  name: string;
  parents?: string[];
  modifiedTime?: string;
}

export async function listDriveFolders(
  accessToken: string,
  parentId?: string
): Promise<DriveFolderEntry[]> {
  const qParts = ["mimeType = 'application/vnd.google-apps.folder'", "trashed = false"];
  if (parentId) qParts.push(`'${parentId.replace(/'/g, "")}' in parents`);

  const params = new URLSearchParams({
    q: qParts.join(" and "),
    pageSize: "50",
    orderBy: "folder,name",
    fields: "files(id,name,parents,modifiedTime)",
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Failed to list Google Drive folders (${res.status}).`);
  }
  const json = (await res.json()) as { files?: DriveFolderEntry[] };
  return json.files ?? [];
}

export async function createDriveFolder(
  accessToken: string,
  name: string,
  parentId?: string
): Promise<DriveFolderEntry> {
  const res = await fetch("https://www.googleapis.com/drive/v3/files?fields=id,name,parents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: name.trim(),
      mimeType: "application/vnd.google-apps.folder",
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to create Google Drive folder (${res.status}).`);
  }
  return res.json();
}

export async function verifyDriveFolderAccess(
  accessToken: string,
  folderId: string
): Promise<DriveFolderEntry> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}?fields=id,name,mimeType,trashed`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    throw new Error("Selected Google Drive folder is inaccessible or was removed.");
  }
  const meta = (await res.json()) as { id: string; name: string; mimeType: string; trashed?: boolean };
  if (meta.trashed || meta.mimeType !== "application/vnd.google-apps.folder") {
    throw new Error("Selected Google Drive item is not an active folder.");
  }
  return { id: meta.id, name: meta.name };
}

export interface DrivePhotoEntry {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  modifiedTime?: string;
}

export async function scanDriveFolderPhotos(
  accessToken: string,
  folderId: string
): Promise<DrivePhotoEntry[]> {
  const mimeFilter = SUPPORTED_DRIVE_MIMES.map((m) => `mimeType = '${m}'`).join(" or ");
  const q = `'${folderId.replace(/'/g, "")}' in parents and trashed = false and (${mimeFilter})`;
  const params = new URLSearchParams({
    q,
    pageSize: "200",
    fields: "files(id,name,mimeType,size,modifiedTime,imageMediaMetadata(width,height))",
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Failed to scan Google Drive folder (${res.status}).`);
  }
  const json = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      imageMediaMetadata?: { width?: number; height?: number };
    }>;
  };
  return (json.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    size: Number(f.size ?? 0),
    width: f.imageMediaMetadata?.width,
    height: f.imageMediaMetadata?.height,
    modifiedTime: f.modifiedTime,
  }));
}
