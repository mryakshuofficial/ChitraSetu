export type PlatformEmailKind =
  | "registration-verification"
  | "otp"
  | "password-reset"
  | "security-alert"
  | "studio-invite"
  | "event-notification"
  | "guest-notification"
  | "system-announcement"
  | "smtp-test";

export const GLOBAL_EMAIL_USE_CASES: Array<{
  id: PlatformEmailKind;
  label: string;
  description: string;
}> = [
  { id: "registration-verification", label: "Registration verification", description: "Confirm new user email ownership" },
  { id: "otp", label: "OTP emails", description: "Six-digit one-time verification codes" },
  { id: "password-reset", label: "Password reset", description: "Secure account recovery links" },
  { id: "security-alert", label: "Account security alerts", description: "Password/role/session change alerts" },
  { id: "studio-invite", label: "Studio invitations", description: "Invite photographers, editors, and assistants" },
  { id: "event-notification", label: "Event notifications", description: "Gallery ready and upload completion notices" },
  { id: "guest-notification", label: "Guest notifications", description: "Optional event gallery access reminders" },
  { id: "system-announcement", label: "System announcements", description: "Platform maintenance and policy updates" },
];
