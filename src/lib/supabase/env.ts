/**
 * Runtime environment checks (never expose server-only secrets to browser code).
 */

function isValidHttpUrl(value: string | undefined): boolean {
  if (!value) return false;
  if (/your-project-ref|your_project_ref|placeholder/i.test(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    isValidHttpUrl(url) &&
      anon &&
      !/your-supabase-anon-key|placeholder/i.test(anon)
  );
}

export function isServiceRoleConfigured(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(key && !/your-supabase-service-role-key|placeholder/i.test(key));
}

export function isEncryptionKeyConfigured(): boolean {
  const key = process.env.APP_ENCRYPTION_KEY;
  return Boolean(key && !/replace-with-32-byte|placeholder/i.test(key) && key.length >= 32);
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
}

export function isFaceMatchServiceConfigured(): boolean {
  return Boolean(process.env.FACE_MATCH_SERVICE_URL && process.env.FACE_MATCH_SERVICE_API_KEY);
}

export function isLocalDevOtpAllowed(): boolean {
  // Strictly allow the local shortcut OTP `000000` only on localhost dev when Supabase is unconfigured
  return !isSupabaseConfigured() && process.env.NODE_ENV !== "production";
}
