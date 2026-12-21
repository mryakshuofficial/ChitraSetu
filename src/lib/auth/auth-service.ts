import type {
  AuthMethod,
  AuthResult,
  CountryCodeOption,
  OtpChallenge,
  StudioProfile,
} from "./auth-types";
import { maskEmail, maskPhoneNumber } from "@/lib/utils";

/**
 * DEMO AUTHENTICATION SERVICE (Frontend Prototype Only)
 * ---------------------------------------------------------------------------
 * IMPORTANT: No real SMS or email is ever sent from this module.
 *
 * TODO (Supabase Auth Integration):
 * 1. Install `@supabase/supabase-js` and configure `NEXT_PUBLIC_SUPABASE_URL`
 *    and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
 * 2. Configure an SMS provider (Twilio, MessageBird, Vonage, or Textlocal)
 *    inside Supabase Dashboard -> Authentication -> Providers -> Phone.
 * 3. Replace `requestOtpChallenge` with:
 *      const { error } = await supabase.auth.signInWithOtp(
 *        method === "phone" ? { phone: identifier } : { email: identifier }
 *      );
 * 4. Replace `verifyOtpChallenge` with:
 *      const { data, error } = await supabase.auth.verifyOtp(
 *        method === "phone"
 *          ? { phone: identifier, token, type: "sms" }
 *          : { email: identifier, token, type: "email" }
 *      );
 * 5. Replace `completeStudioOnboarding` with an insert/upsert into a `profiles`
 *    and `workspaces` table protected by Row Level Security (RLS).
 */

export const COUNTRY_CODES: CountryCodeOption[] = [
  { code: "+91", iso: "IN", label: "India", minLength: 10, maxLength: 10, placeholder: "98250 12345" },
  { code: "+1", iso: "US", label: "United States", minLength: 10, maxLength: 10, placeholder: "415 555 0198" },
  { code: "+44", iso: "GB", label: "United Kingdom", minLength: 10, maxLength: 11, placeholder: "7700 900123" },
  { code: "+971", iso: "AE", label: "UAE", minLength: 9, maxLength: 9, placeholder: "50 123 4567" },
  { code: "+61", iso: "AU", label: "Australia", minLength: 9, maxLength: 9, placeholder: "412 345 678" },
  { code: "+65", iso: "SG", label: "Singapore", minLength: 8, maxLength: 8, placeholder: "8123 4567" },
  { code: "+49", iso: "DE", label: "Germany", minLength: 10, maxLength: 11, placeholder: "1512 3456789" },
];

export const RESEND_COOLDOWN_SECONDS = 30;
export const DEMO_EXISTING_PHONE = "+919825012345";
export const DEMO_EXISTING_EMAIL = "yash@lenscraftstudio.in";

const STORAGE_KEYS = {
  session: "chitrasetu_demo_session_v1",
  directory: "chitrasetu_demo_directory_v1",
} as const;

const SEED_EXISTING_USERS: Record<string, StudioProfile> = {
  [DEMO_EXISTING_PHONE]: {
    id: "demo-owner-yash",
    fullName: "Yash Mehta",
    studioName: "LensCraft Studio",
    identifier: DEMO_EXISTING_PHONE,
    method: "phone",
    role: "Owner",
    isDemo: true,
    createdAt: "2026-08-12T09:30:00.000Z",
  },
  [DEMO_EXISTING_EMAIL]: {
    id: "demo-owner-yash",
    fullName: "Yash Mehta",
    studioName: "LensCraft Studio",
    identifier: DEMO_EXISTING_EMAIL,
    method: "email",
    role: "Owner",
    isDemo: true,
    createdAt: "2026-08-12T09:30:00.000Z",
  },
};

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateSessionDemoOtp(): string {
  // Cryptographically random 6-digit preview code for the current browser session only
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

function loadDirectory(): Record<string, StudioProfile> {
  if (typeof window === "undefined") return { ...SEED_EXISTING_USERS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.directory);
    if (!raw) return { ...SEED_EXISTING_USERS };
    return { ...SEED_EXISTING_USERS, ...JSON.parse(raw) };
  } catch {
    return { ...SEED_EXISTING_USERS };
  }
}

function saveToDirectory(profile: StudioProfile) {
  if (typeof window === "undefined") return;
  try {
    const dir = loadDirectory();
    dir[profile.identifier.toLowerCase()] = profile;
    window.localStorage.setItem(STORAGE_KEYS.directory, JSON.stringify(dir));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function getStoredDemoSession(): StudioProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.session);
    if (!raw) return null;
    return JSON.parse(raw) as StudioProfile;
  } catch {
    return null;
  }
}

export function saveDemoSession(profile: StudioProfile) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function clearDemoSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.session);
  } catch {
    // Ignore storage errors
  }
}

export function resetAllDemoAuthData() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.session);
    window.localStorage.removeItem(STORAGE_KEYS.directory);
  } catch {
    // Ignore storage errors
  }
}

export function validatePhoneInput(country: CountryCodeOption, rawInput: string): string | null {
  const digits = rawInput.replace(/\D/g, "");
  if (!digits) return "Please enter your mobile number.";
  if (digits.length < country.minLength || digits.length > country.maxLength) {
    return country.minLength === country.maxLength
      ? `Enter a valid ${country.minLength}-digit mobile number for ${country.label}.`
      : `Enter a valid ${country.minLength}-${country.maxLength} digit mobile number for ${country.label}.`;
  }
  return null;
}

export function validateEmailInput(rawEmail: string): string | null {
  const email = rawEmail.trim();
  if (!email) return "Please enter your email address.";
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email)) return "Please enter a valid email address.";
  return null;
}

export async function requestOtpChallenge(params: {
  method: AuthMethod;
  dialCode?: string;
  rawPhone?: string;
  email?: string;
}): Promise<AuthResult<OtpChallenge>> {
  // Simulate realistic network latency for smooth loading state feedback
  await delay(650);

  let identifier = "";
  let displayTarget = "";

  if (params.method === "phone") {
    const digits = (params.rawPhone ?? "").replace(/\D/g, "");
    const dial = params.dialCode ?? "+91";
    const country = COUNTRY_CODES.find((c) => c.code === dial) ?? COUNTRY_CODES[0];
    const err = validatePhoneInput(country, digits);
    if (err) return { ok: false, error: err };
    identifier = `${dial}${digits}`;
    displayTarget = maskPhoneNumber(dial, digits);
  } else {
    const email = (params.email ?? "").trim().toLowerCase();
    const err = validateEmailInput(email);
    if (err) return { ok: false, error: err };
    identifier = email;
    displayTarget = maskEmail(email);
  }

  const directory = loadDirectory();
  const isExistingUser = Boolean(directory[identifier.toLowerCase()]);
  const now = Date.now();

  // TODO: Replace with supabase.auth.signInWithOtp(...) in production
  const challenge: OtpChallenge = {
    challengeId: `demo-${now}-${Math.random().toString(36).slice(2, 8)}`,
    method: params.method,
    identifier,
    displayTarget,
    dialCode: params.dialCode,
    rawPhone: params.rawPhone?.replace(/\D/g, ""),
    expiresAt: now + 5 * 60 * 1000,
    resendAvailableAt: now + RESEND_COOLDOWN_SECONDS * 1000,
    isExistingUser,
    demoPreviewCode: generateSessionDemoOtp(),
  };

  return { ok: true, data: challenge };
}

export async function verifyOtpChallenge(
  challenge: OtpChallenge,
  enteredCode: string
): Promise<AuthResult<{ isExistingUser: boolean; profile?: StudioProfile }>> {
  await delay(700);

  const digits = enteredCode.replace(/\D/g, "");
  if (digits.length !== 6) {
    return { ok: false, error: "Enter all 6 digits of the verification code." };
  }
  if (Date.now() > challenge.expiresAt) {
    return { ok: false, error: "This demo code has expired. Request a new code." };
  }

  // TODO: Replace with supabase.auth.verifyOtp(...) in production
  if (digits !== challenge.demoPreviewCode) {
    return {
      ok: false,
      error: "That code does not match the active DEMO MODE session code. Please double-check and try again.",
    };
  }

  const directory = loadDirectory();
  const existing = directory[challenge.identifier.toLowerCase()];
  if (existing) {
    saveDemoSession(existing);
    return { ok: true, data: { isExistingUser: true, profile: existing } };
  }

  return { ok: true, data: { isExistingUser: false } };
}

export async function completeStudioOnboarding(params: {
  challenge: OtpChallenge;
  fullName: string;
  studioName: string;
}): Promise<AuthResult<StudioProfile>> {
  await delay(600);

  const fullName = params.fullName.trim();
  const studioName = params.studioName.trim();

  if (fullName.length < 2) {
    return { ok: false, error: "Please enter your full name (at least 2 characters)." };
  }
  if (studioName.length < 2) {
    return { ok: false, error: "Please enter your studio or workspace name." };
  }

  // TODO: Insert/upsert into Supabase `workspaces` and `profiles` tables
  const profile: StudioProfile = {
    id: `demo-studio-${Date.now()}`,
    fullName,
    studioName,
    identifier: params.challenge.identifier,
    method: params.challenge.method,
    role: "Owner",
    isDemo: true,
    createdAt: new Date().toISOString(),
  };

  saveToDirectory(profile);
  saveDemoSession(profile);
  return { ok: true, data: profile };
}

export function getDemoSeedProfile(): StudioProfile {
  return SEED_EXISTING_USERS[DEMO_EXISTING_PHONE];
}
