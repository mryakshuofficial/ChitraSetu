/**
 * Runtime environment checks (never expose server-only secrets to browser code).
 */

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anon &&
      !url.includes("your-project-ref") &&
      !anon.includes("your-supabase-anon-key")
  );
}

export function isServiceRoleConfigured(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(key && !key.includes("your-supabase-service-role-key"));
}

export function isEncryptionKeyConfigured(): boolean {
  const key = process.env.APP_ENCRYPTION_KEY;
  return Boolean(key && !key.includes("replace-with-32-byte") && key.length >= 32);
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
}

export function isFaceMatchServiceConfigured(): boolean {
  return Boolean(process.env.FACE_MATCH_SERVICE_URL && process.env.FACE_MATCH_SERVICE_API_KEY);
}

export function isLocalDevPreviewEnabled(): boolean {
  if (isSupabaseConfigured()) return false;
  return process.env.NEXT_PUBLIC_ENABLE_LOCAL_DEV_PREVIEW !== "false";
}
