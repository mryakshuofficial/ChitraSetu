/**
 * ChitraSetu — Idempotent Platform Super Admin Bootstrap Script
 * ---------------------------------------------------------------------------
 * Target account:
 *   Email: mr.yakshu.official@gmail.com (overrideable via BOOTSTRAP_SUPER_ADMIN_EMAIL)
 *   Role : SUPER_ADMIN
 *
 * SECURITY RULES:
 * - NEVER hardcode a password in source control, SQL seeds, or frontend code.
 * - Provide credentials strictly via environment variables during initial deploy:
 *     NEXT_PUBLIC_SUPABASE_URL=...
 *     SUPABASE_SERVICE_ROLE_KEY=...
 *     BOOTSTRAP_SUPER_ADMIN_EMAIL=mr.yakshu.official@gmail.com
 *     BOOTSTRAP_SUPER_ADMIN_PASSWORD=<strong one-time password>
 *     (OR set BOOTSTRAP_SUPER_ADMIN_SEND_INVITE=true to send an email invite)
 * - Safe to run multiple times (idempotent): updates role without creating duplicates.
 */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = (process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL || "mr.yakshu.official@gmail.com")
  .trim()
  .toLowerCase();
const INITIAL_PASSWORD = process.env.BOOTSTRAP_SUPER_ADMIN_PASSWORD || "";
const SEND_INVITE = process.env.BOOTSTRAP_SUPER_ADMIN_SEND_INVITE === "true";

async function main() {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Configure .env.local or deployment secrets first."
    );
    process.exit(1);
  }

  if (SUPABASE_URL.includes("your-project-ref") || SERVICE_ROLE_KEY.includes("your-supabase-service-role-key")) {
    console.error("Placeholder Supabase credentials detected. Replace them with real server credentials.");
    process.exit(1);
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Check if auth user already exists (idempotent lookup)
  const { data: listData, error: listError } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) throw listError;

  let user = listData.users.find((u) => (u.email || "").toLowerCase() === ADMIN_EMAIL);

  if (!user) {
    if (SEND_INVITE) {
      const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
        ADMIN_EMAIL,
        { data: { full_name: "Platform Super Admin" } }
      );
      if (inviteError) throw inviteError;
      user = inviteData.user;
      console.log(`Invited new SUPER_ADMIN user: ${ADMIN_EMAIL}`);
    } else {
      if (!INITIAL_PASSWORD || INITIAL_PASSWORD.length < 10) {
        console.error(
          "No existing account found. Provide BOOTSTRAP_SUPER_ADMIN_PASSWORD (min 10 chars) or set BOOTSTRAP_SUPER_ADMIN_SEND_INVITE=true."
        );
        process.exit(1);
      }
      const { data: createData, error: createError } = await admin.auth.admin.createUser({
        email: ADMIN_EMAIL,
        password: INITIAL_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: "Platform Super Admin" },
      });
      if (createError) throw createError;
      user = createData.user;
      console.log(`Created new SUPER_ADMIN auth user: ${ADMIN_EMAIL}`);
    }
  } else {
    console.log(`Existing auth user found for ${ADMIN_EMAIL} (id: ${user.id}). Ensuring SUPER_ADMIN role.`);
  }

  // 2. Upsert profile with SUPER_ADMIN via service_role (bypasses public role-escalation trigger)
  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: user.id,
      email: ADMIN_EMAIL,
      full_name: user.user_metadata?.full_name || "Platform Super Admin",
      platform_role: "SUPER_ADMIN",
      status: "active",
      password_set: Boolean(INITIAL_PASSWORD) || undefined,
    },
    { onConflict: "id" }
  );
  if (profileError) throw profileError;

  // 3. Append audit log (no secrets or passwords logged)
  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_user_id: user.id,
    actor_role: "SUPER_ADMIN",
    action: "super_admin.bootstrap",
    target_type: "profile",
    target_id: user.id,
    metadata: { email: ADMIN_EMAIL, mode: SEND_INVITE ? "invite" : "env-password-or-verify" },
  });
  if (auditError) {
    console.warn("Audit log insert warning:", auditError.message);
  }

  console.log(`Bootstrap complete. ${ADMIN_EMAIL} is active with role SUPER_ADMIN.`);
}

main().catch((err) => {
  console.error("Bootstrap failed:", err.message || err);
  process.exit(1);
});
