import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/security/server-auth";
import { encryptSecret, maskSecretValue } from "@/lib/security/encryption";
import { smtpSettingsSchema } from "@/lib/security/schemas";
import { isEncryptionKeyConfigured } from "@/lib/supabase/env";

/**
 * Platform Super Admin Global SMTP Configuration API.
 * - Never returns plaintext SMTP passwords to any client.
 * - Encrypts passwords using AES-256-GCM before storing in PostgreSQL.
 * - Records every change in audit_logs (metadata only, zero secrets).
 */
export async function GET() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient()!;
  const { data, error } = await admin
    .from("platform_smtp_settings")
    .select(
      "enabled, host, port, username, encrypted_password, encryption, sender_name, sender_email, last_test_status, last_test_at, last_test_error, updated_at"
    )
    .eq("id", 1)
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to load SMTP configuration." }, { status: 500 });
  }

  return NextResponse.json({
    settings: {
      enabled: data.enabled,
      host: data.host ?? "",
      port: data.port ?? 587,
      username: data.username ?? "",
      hasPassword: Boolean(data.encrypted_password),
      maskedPassword: maskSecretValue(Boolean(data.encrypted_password)),
      encryption: data.encryption,
      senderName: data.sender_name,
      senderEmail: data.sender_email ?? "",
      lastTestStatus: data.last_test_status,
      lastTestAt: data.last_test_at,
      lastTestError: data.last_test_error,
      updatedAt: data.updated_at,
      encryptionKeyConfigured: isEncryptionKeyConfigured(),
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = smtpSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid SMTP configuration." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const admin = createSupabaseAdminClient()!;

  let encryptedPasswordUpdate: string | undefined;
  if (input.password && input.password.length > 0) {
    if (!isEncryptionKeyConfigured()) {
      return NextResponse.json(
        {
          error:
            "APP_ENCRYPTION_KEY must be configured on the server before saving SMTP credentials.",
          code: "ENCRYPTION_KEY_MISSING",
        },
        { status: 503 }
      );
    }
    encryptedPasswordUpdate = encryptSecret(input.password);
  }

  const patch: Record<string, unknown> = {
    enabled: input.enabled,
    host: input.host,
    port: input.port,
    username: input.username || null,
    encryption: input.encryption,
    sender_name: input.senderName,
    sender_email: input.senderEmail,
    updated_by: auth.ctx.userId,
  };
  if (encryptedPasswordUpdate !== undefined) {
    patch.encrypted_password = encryptedPasswordUpdate;
  }

  const { error } = await admin
    .from("platform_smtp_settings")
    .update(patch)
    .eq("id", 1);

  if (error) {
    return NextResponse.json({ error: "Failed to save SMTP configuration." }, { status: 500 });
  }

  await admin.from("audit_logs").insert({
    actor_user_id: auth.ctx.userId,
    actor_role: "SUPER_ADMIN",
    action: "platform.smtp.updated",
    target_type: "platform_smtp_settings",
    target_id: "1",
    metadata: {
      enabled: input.enabled,
      host: input.host,
      port: input.port,
      encryption: input.encryption,
      senderEmail: input.senderEmail,
      passwordRotated: Boolean(encryptedPasswordUpdate),
    },
  });

  return NextResponse.json({ ok: true, message: "Global SMTP configuration saved securely." });
}
