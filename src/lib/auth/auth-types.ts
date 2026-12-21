export type AuthMethod = "phone" | "email";

export interface CountryCodeOption {
  code: string;
  iso: string;
  label: string;
  minLength: number;
  maxLength: number;
  placeholder: string;
}

export interface StudioProfile {
  id: string;
  fullName: string;
  studioName: string;
  identifier: string; // E.164 phone or email
  method: AuthMethod;
  role: "Owner" | "Admin" | "Photographer";
  isDemo: true;
  createdAt: string;
}

export interface OtpChallenge {
  challengeId: string;
  method: AuthMethod;
  identifier: string;
  displayTarget: string;
  dialCode?: string;
  rawPhone?: string;
  expiresAt: number;
  resendAvailableAt: number;
  isExistingUser: boolean;
  /**
   * DEMO MODE ONLY:
   * A random 6-digit code generated per local browser session so the UI flow
   * (including invalid-code errors and resend regeneration) works without
   * claiming a real SMS/email was dispatched or hardcoding a production OTP.
   */
  demoPreviewCode: string;
}

export interface AuthResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}
