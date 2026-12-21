/**
 * Public Guest Experience Configuration
 * ---------------------------------------------------------------------------
 * IMPORTANT: Never place Google OAuth Client Secrets or service-role keys in
 * client-side code. Only a public Client ID may be checked here.
 *
 * TODO (Phase 3):
 * - Connect real Google OAuth sign-in via Supabase Auth (`signInWithOAuth`) or
 *   Next.js server route handler so guest profile identity is verified server-side.
 * - Remember: Google sign-in identifies/remembers the guest profile ONLY; it
 *   does NOT grant studio dashboard access or imply biometric processing consent.
 */

export const GUEST_CONSENT_VERSION = "2027-01-v1";

export function isGuestGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
}

export const GUEST_PRIVACY_POINTS = [
  "Your selfie is used only to preview this event gallery and is not permanently retained in demo mode.",
  "Biometric consent is collected separately from Google sign-in or your guest display name.",
  "No real facial recognition runs in Phase 2 — matches shown on the results screen are clearly labelled mock samples.",
  "You can withdraw consent and delete your local guest profile record at any time from the gallery screen.",
] as const;
