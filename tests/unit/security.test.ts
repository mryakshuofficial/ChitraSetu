import { describe, expect, it } from "vitest";
import {
  buildEventStoragePath,
  canPerformStudioAction,
  isSuperAdminRole,
  sanitizeObjectFilename,
  validatePathBelongsToEvent,
} from "@/lib/security/permissions";
import {
  clientSchema,
  evaluatePasswordStrength,
  guestConsentSchema,
  passwordPolicySchema,
  signedUploadRequestSchema,
  smtpSettingsSchema,
} from "@/lib/security/schemas";
import { checkRateLimit, resetRateLimitForTests } from "@/lib/security/rate-limit";
import { decryptSecret, encryptSecret } from "@/lib/security/encryption";

const STUDIO_A = "11111111-1111-4111-8111-111111111111";
const STUDIO_B = "22222222-2222-4222-8222-222222222222";
const EVENT_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const EVENT_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("ChitraSetu RBAC & Multi-Tenant Isolation", () => {
  it("enforces least-privilege studio role permissions", () => {
    expect(canPerformStudioAction("Owner", "deleteEvents")).toBe(true);
    expect(canPerformStudioAction("Admin", "manageMembers")).toBe(true);
    expect(canPerformStudioAction("Photographer", "deleteEvents")).toBe(false);
    expect(canPerformStudioAction("Photographer", "uploadPhotos")).toBe(true);
    expect(canPerformStudioAction("Editor", "manageStorage")).toBe(false);
    expect(canPerformStudioAction("Assistant", "uploadPhotos")).toBe(false);
    expect(canPerformStudioAction(null, "uploadPhotos")).toBe(false);
  });

  it("checks platform super admin strictly", () => {
    expect(isSuperAdminRole("SUPER_ADMIN")).toBe(true);
    expect(isSuperAdminRole("USER")).toBe(false);
    expect(isSuperAdminRole(undefined)).toBe(false);
  });

  it("builds isolated event storage object paths and rejects traversal", () => {
    const key = buildEventStoragePath({
      studioId: STUDIO_A,
      eventId: EVENT_A,
      prefix: "originals",
      filename: "../../evil/Wedding Shot 01.JPG",
    });

    expect(key.startsWith(`studio/${STUDIO_A}/event/${EVENT_A}/originals/`)).toBe(true);
    expect(key.includes("..")).toBe(false);
    expect(validatePathBelongsToEvent(key, STUDIO_A, EVENT_A)).toBe(true);
    // Negative cross-tenant & cross-event checks
    expect(validatePathBelongsToEvent(key, STUDIO_B, EVENT_A)).toBe(false);
    expect(validatePathBelongsToEvent(key, STUDIO_A, EVENT_B)).toBe(false);
    expect(
      validatePathBelongsToEvent(`studio/${STUDIO_A}/event/${EVENT_A}/../${EVENT_B}/x.jpg`, STUDIO_A, EVENT_A)
    ).toBe(false);
  });

  it("sanitizes dangerous filenames", () => {
    expect(sanitizeObjectFilename("C:\\Users\\demo\\..\\photo (1).PNG")).toBe("photo-1-.png");
  });

  it("rejects non-UUID tenant identifiers in storage path builder", () => {
    expect(() =>
      buildEventStoragePath({
        studioId: "not-a-uuid",
        eventId: EVENT_A,
        prefix: "originals",
        filename: "a.jpg",
      })
    ).toThrow();
  });
});

describe("Validation Schemas", () => {
  it("validates password policy and strength meter", () => {
    expect(passwordPolicySchema.safeParse("short").success).toBe(false);
    expect(passwordPolicySchema.safeParse("alllowercase1").success).toBe(false);
    expect(passwordPolicySchema.safeParse("StrongPass99!").success).toBe(true);
    expect(evaluatePasswordStrength("StrongPass99!").score).toBe(4);
  });

  it("validates SMTP settings schema", () => {
    const valid = smtpSettingsSchema.safeParse({
      enabled: true,
      host: "smtp.example.com",
      port: 587,
      username: "user",
      password: "secret",
      encryption: "starttls",
      senderName: "ChitraSetu",
      senderEmail: "no-reply@chitrasetu.com",
    });
    expect(valid.success).toBe(true);
    expect(smtpSettingsSchema.safeParse({ ...valid.data, port: 99999 }).success).toBe(false);
  });

  it("validates upload MIME and size limits", () => {
    expect(
      signedUploadRequestSchema.safeParse({
        filename: "shot.jpg",
        mimeType: "image/jpeg",
        fileSizeBytes: 5_000_000,
      }).success
    ).toBe(true);
    expect(
      signedUploadRequestSchema.safeParse({
        filename: "script.exe",
        mimeType: "application/x-msdownload",
        fileSizeBytes: 1000,
      }).success
    ).toBe(false);
    expect(
      signedUploadRequestSchema.safeParse({
        filename: "huge.png",
        mimeType: "image/png",
        fileSizeBytes: 90 * 1024 * 1024,
      }).success
    ).toBe(false);
  });

  it("requires explicit guest consent = true", () => {
    expect(
      guestConsentSchema.safeParse({
        displayName: "Ananya",
        consentGranted: false,
        policyVersion: "2027-01-v1",
      }).success
    ).toBe(false);
    expect(
      guestConsentSchema.safeParse({
        displayName: "Ananya",
        consentGranted: true,
        policyVersion: "2027-01-v1",
      }).success
    ).toBe(true);
  });

  it("validates client schema", () => {
    expect(clientSchema.safeParse({ name: "A", email: "" }).success).toBe(false);
    expect(clientSchema.safeParse({ name: "Aarav Desai", email: "aarav@example.com" }).success).toBe(true);
  });
});

describe("Encryption & Rate Limiter", () => {
  it("encrypts and decrypts secrets using AES-256-GCM", () => {
    process.env.APP_ENCRYPTION_KEY = Buffer.from("0123456789abcdef0123456789abcdef").toString("base64");
    const ciphertext = encryptSecret("super-secret-smtp-pass");
    expect(ciphertext.startsWith("v1:")).toBe(true);
    expect(ciphertext.includes("super-secret-smtp-pass")).toBe(false);
    expect(decryptSecret(ciphertext)).toBe("super-secret-smtp-pass");
  });

  it("enforces rate-limit windows", () => {
    resetRateLimitForTests();
    expect(checkRateLimit("test-key", 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit("test-key", 2, 10_000).allowed).toBe(true);
    const blocked = checkRateLimit("test-key", 2, 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
