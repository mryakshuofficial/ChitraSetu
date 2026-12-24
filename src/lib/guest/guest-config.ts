/**
 * Public Guest Experience Configuration
 * Never place OAuth secrets or service-role keys in client-side code.
 */

export const GUEST_CONSENT_VERSION = "2027-01-v1";

export function isGuestGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
}

export const GUEST_PRIVACY_POINTS = [
  "Your selfie is analyzed directly in your browser using ChitraSetu's bundled recognition model; raw selfie photos are never uploaded or stored on external APIs.",
  "Only a temporary mathematical face signature is sent securely to match published photos inside this event only.",
  "You only ever see and download your own matched photos — never other guests' photos.",
  "You can mark any suggestion as 'Not me' or contact the event studio to remove your guest record.",
] as const;
