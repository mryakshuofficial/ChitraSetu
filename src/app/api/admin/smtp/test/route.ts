import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/security/server-auth";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";
import { smtpTestSchema } from "@/lib/security/schemas";
import { sendGlobalEmail, verifySmtpRowConnection } from "@/lib/email/smtp-service";
import type { DbPlatformSmtpSettings } from "@/lib/supabase/database.types";

/**
 * Rate-limited real SMTP connection verification & test email sender.
 * Strictly restricted to active Platform SUPER_ADMIN accounts.
 */
export async function POST(request: Request) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const ip = getClientIpFromHeaders(request.headers);
  const limit = checkRateLimit(`smtp-test:${auth.ctx.userId}:${ip}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many SMTP tests. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = smtpTestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid test email request." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient()!;
  const { data: smtpRow, error } = await admin
    .from("platform_smtp_settings")
    .select("*")
    .eq("id", 1)
    .single();

  if (error || !smtpRow) {
    return NextResponse.json({ error: "SMTP settings row not found." }, { status: 404 });
  }

  try {
    await verifySmtpRowConnection(smtpRow as DbPlatformSmtpSettings);

    if (parsed.data.recipientEmail) {
      await sendGlobalEmail({
        smtpRow: smtpRow as DbPlatformSmtpSettings,
        to: parsed.data.recipientEmail,
        subject: "ChitraSetu Global SMTP Test Email",
        text: "Your ChitraSetu global SMTP configuration is verified and working.",
        kind: "smtp-test",
      });
    }

    await admin
      .from("platform_smtp_settings")
      .update({
        last_test_status: "ok",
        last_test_at: new Date().toISOString(),
        last_test_error: null,
      })
      .eq("id", 1);

    await admin.from("audit_logs").insert({
      actor_user_id: auth.ctx.userId,
      actor_role: "SUPER_ADMIN",
      action: parsed.data.recipientEmail ? "platform.smtp.test_email_sent" : "platform.smtp.verified",
      target_type: "platform_smtp_settings",
      target_id: "1",
      metadata: { hasRecipient: Boolean(parsed.data.recipientEmail) },
    });

    return NextResponse.json({
      ok: true,
      message: parsed.data.recipientEmail
        ? `Connection verified and test email sent to ${parsed.data.recipientEmail}.`
        : "SMTP connection verified successfully.",
    });
  } catch (err) {
    const safeError = err instanceof Error ? err.message.slice(0, 240) : "SMTP connection failed.";
    await admin
      .from("platform_smtp_settings")
      .update({
        last_test_status: "failed",
        last_test_at: new Date().toISOString(),
        last_test_error: safeError,
      })
      .eq("id", 1);

    return NextResponse.json({ ok: false, error: safeError }, { status: 502 });
  }
}
