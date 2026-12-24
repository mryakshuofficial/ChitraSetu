import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";
import {
  resolveDbSmtpConfig,
  resolveEnvSmtpConfig,
  sendEmailWithConfig,
} from "@/lib/email/smtp-service";
import type { DbPlatformSmtpSettings } from "@/lib/supabase/database.types";

const sendSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

const OTP_EXPIRY_MINUTES = 10;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid email address." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const ip = getClientIpFromHeaders(request.headers);
  const rate = checkRateLimit(`email-otp-send:${ip}:${email}`, 5, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Please wait ${rate.retryAfterSeconds}s before requesting another code.` },
      { status: 429 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase server credentials are not configured." },
      { status: 503 }
    );
  }

  // Prefer Global SMTP configured in /admin/smtp; fall back cleanly to SMTP_* env vars
  let smtpConfig = null;
  try {
    const { data: dbRow } = await admin
      .from("platform_smtp_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    smtpConfig = resolveDbSmtpConfig(dbRow as DbPlatformSmtpSettings | null);
  } catch {
    smtpConfig = null;
  }
  if (!smtpConfig) {
    smtpConfig = resolveEnvSmtpConfig();
  }

  if (!smtpConfig) {
    return NextResponse.json(
      { error: "Custom SMTP is not configured. Configure Global SMTP in /admin/smtp or .env.local." },
      { status: 503 }
    );
  }

  // Generate cryptographically random 6-digit numeric OTP (NEVER logged or returned)
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = crypto.createHash("sha256").update(`${email}:${code}`).digest("hex");
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60_000).toISOString();

  const { error: insertErr } = await admin.from("email_otp_challenges").insert({
    email,
    code_hash: codeHash,
    expires_at: expiresAt,
  });

  if (insertErr) {
    return NextResponse.json(
      { error: "Could not create verification challenge. Please try again." },
      { status: 500 }
    );
  }

  try {
    await sendEmailWithConfig({
      config: smtpConfig,
      to: email,
      subject: `${code} is your ChitraSetu verification code`,
      kind: "otp",
      text: `Your ChitraSetu verification code is ${code}. It expires in ${OTP_EXPIRY_MINUTES} minutes. Do not share this code with anyone.`,
      html: `
        <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:460px;margin:0 auto;padding:32px 24px;background:#F5F7FB;color:#172033;">
          <div style="background:#FFFFFF;border:1px solid #E8EDF4;border-radius:14px;padding:28px;">
            <p style="margin:0 0 4px;font-size:18px;font-weight:700;color:#2878E5;">ChitraSetu</p>
            <p style="margin:0 0 22px;font-size:12px;color:#7B8495;">Every Face, Every Memory.</p>
            <h1 style="margin:0 0 8px;font-size:20px;font-weight:600;color:#172033;">Your sign-in code</h1>
            <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#526076;">
              Enter this 6-digit verification code in ChitraSetu to continue. No link click needed.
            </p>
            <div style="background:#F5F7FB;border:1px solid #E8EDF4;border-radius:10px;padding:16px;text-align:center;letter-spacing:8px;font-size:28px;font-weight:700;color:#172033;">
              ${code}
            </div>
            <p style="margin:18px 0 0;font-size:12px;color:#7B8495;">
              This code expires in ${OTP_EXPIRY_MINUTES} minutes. If you did not request it, you can safely ignore this email.
            </p>
          </div>
        </div>
      `,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message.slice(0, 180) : "SMTP send failed.";
    return NextResponse.json(
      { error: `Custom SMTP could not send email: ${msg}` },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    expiresInMinutes: OTP_EXPIRY_MINUTES,
    message: "Verification code sent to your email.",
  });
}
