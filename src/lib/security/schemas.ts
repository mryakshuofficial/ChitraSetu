import { z } from "zod";

export const passwordPolicySchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password must be 128 characters or fewer.")
  .regex(/[A-Z]/, "Include at least one uppercase letter.")
  .regex(/[a-z]/, "Include at least one lowercase letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const smtpSettingsSchema = z.object({
  enabled: z.boolean(),
  host: z.string().trim().min(1, "SMTP host is required.").max(255),
  port: z.coerce.number().int().min(1).max(65535),
  username: z.string().trim().max(255).optional().default(""),
  password: z.string().max(512).optional(), // Optional on update so existing encrypted password stays intact
  encryption: z.enum(["none", "starttls", "ssl"]),
  senderName: z.string().trim().min(1, "Sender name is required.").max(120),
  senderEmail: z.string().trim().email("Enter a valid sender email address."),
});

export const smtpTestSchema = z.object({
  recipientEmail: z.string().trim().email("Enter a valid recipient email.").optional(),
});

export const eventStorageAssignmentSchema = z.object({
  provider: z.enum([
    "supabase-managed",
    "google-drive",
    "local-folder",
    "external-drive",
    "nas",
    "s3-compatible",
    "custom-server",
  ]),
  connectionId: z.string().uuid().nullable().optional(),
  externalFolderId: z.string().trim().max(255).nullable().optional(),
  explicitConnectionReuse: z.boolean().optional().default(false),
});

export const signedUploadRequestSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/tiff"]),
  fileSizeBytes: z.coerce.number().int().min(1).max(80 * 1024 * 1024),
  prefix: z.enum(["originals", "previews", "thumbnails", "exports"]).default("originals"),
  sha256Hash: z.string().trim().max(128).optional(),
});

export const guestConsentSchema = z.object({
  displayName: z.string().trim().min(2, "Display name must be at least 2 characters.").max(80),
  consentGranted: z.literal(true, {
    message: "Explicit consent is required before continuing.",
  }),
  policyVersion: z.string().trim().min(1).max(40),
});

export const clientSchema = z.object({
  name: z.string().trim().min(2, "Client name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type SmtpSettingsInput = z.infer<typeof smtpSettingsSchema>;
export type EventStorageAssignmentInput = z.infer<typeof eventStorageAssignmentSchema>;
export type SignedUploadRequestInput = z.infer<typeof signedUploadRequestSchema>;
export type GuestConsentInput = z.infer<typeof guestConsentSchema>;
export type ClientInput = z.infer<typeof clientSchema>;

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Too weak" | "Weak" | "Fair" | "Good" | "Strong";
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"] as const;
  return { score: score as 0 | 1 | 2 | 3 | 4, label: labels[score] };
}
