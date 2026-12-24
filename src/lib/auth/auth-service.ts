import type { AuthMethod, CountryCodeOption } from "./auth-types";

/**
 * Authentication Validation Helpers
 * All authentication flows execute through Supabase Auth (SSR cookies).
 * Zero hardcoded accounts, zero fake OTPs, zero localStorage tokens.
 */

export const COUNTRY_CODES: CountryCodeOption[] = [
  { code: "+91", iso: "IN", label: "India", minLength: 10, maxLength: 10, placeholder: "Enter 10-digit number" },
  { code: "+1", iso: "US", label: "United States", minLength: 10, maxLength: 10, placeholder: "Enter 10-digit number" },
  { code: "+44", iso: "GB", label: "United Kingdom", minLength: 10, maxLength: 11, placeholder: "Enter mobile number" },
  { code: "+971", iso: "AE", label: "UAE", minLength: 9, maxLength: 9, placeholder: "Enter 9-digit number" },
  { code: "+61", iso: "AU", label: "Australia", minLength: 9, maxLength: 9, placeholder: "Enter 9-digit number" },
  { code: "+65", iso: "SG", label: "Singapore", minLength: 8, maxLength: 8, placeholder: "Enter 8-digit number" },
  { code: "+49", iso: "DE", label: "Germany", minLength: 10, maxLength: 11, placeholder: "Enter mobile number" },
];

export const RESEND_COOLDOWN_SECONDS = 30;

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

export function formatAuthIdentifier(method: AuthMethod, dialCode: string, phone: string, email: string): string {
  if (method === "phone") return `${dialCode}${phone.replace(/\D/g, "")}`;
  return email.trim().toLowerCase();
}
