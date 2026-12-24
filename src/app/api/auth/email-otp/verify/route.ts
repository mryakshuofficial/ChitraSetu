import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";

const verifySchema = z.object({
  email: z.string().trim().email("Invalid email address."),
  code: z.string().trim().regex(/^\d{6}$/, "Enter all 6 digits."),
});

const MAX_ATTEMPTS = 5;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid verification input." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const code = parsed.data.code;
  const ip = getClientIpFromHeaders(request.headers);
  const rate = checkRateLimit(`email-otp-verify:${ip}:${email}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Retry in ${rate.retryAfterSeconds}s.` },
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

  const { data: challenge } = await admin
    .from("email_otp_challenges")
    .select("id, code_hash, attempts, expires_at, consumed_at")
    .eq("email", email)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!challenge) {
    return NextResponse.json(
      { error: "No active verification code found. Request a new code." },
      { status: 400 }
    );
  }

  if (new Date(challenge.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: "This verification code has expired. Request a new code." },
      { status: 400 }
    );
  }

  if (challenge.attempts >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: "Too many incorrect attempts. Request a new verification code." },
      { status: 429 }
    );
  }

  const expectedHash = crypto.createHash("sha256").update(`${email}:${code}`).digest("hex");
  const isValid = crypto.timingSafeEqual(
    Buffer.from(challenge.code_hash, "hex"),
    Buffer.from(expectedHash, "hex")
  );

  if (!isValid) {
    await admin
      .from("email_otp_challenges")
      .update({ attempts: challenge.attempts + 1 })
      .eq("id", challenge.id);
    return NextResponse.json(
      { error: "Incorrect verification code. Please try again." },
      { status: 400 }
    );
  }

  // Mark OTP consumed so it cannot be replayed
  await admin
    .from("email_otp_challenges")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", challenge.id);

  // Ensure Supabase Auth user exists with confirmed email (no confirmation link needed)
  const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existing = listData?.users?.find((u) => (u.email || "").toLowerCase() === email);

  if (!existing) {
    const { error: createErr } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
    });
    if (createErr) {
      return NextResponse.json(
        { error: createErr.message || "Could not create user account." },
        { status: 500 }
      );
    }
  } else if (!existing.email_confirmed_at) {
    await admin.auth.admin.updateUserById(existing.id, { email_confirm: true });
  }

  // Generate a one-time Supabase token_hash so the browser exchanges it for genuine SSR cookies
  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
  });

  if (linkErr || !linkData?.properties?.hashed_token) {
    return NextResponse.json(
      { error: "Verification succeeded, but session initialization failed." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    tokenHash: linkData.properties.hashed_token,
  });
}
