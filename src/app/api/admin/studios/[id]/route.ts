import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/security/server-auth";

const patchStudioSchema = z.object({
  status: z.enum(["active", "suspended"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = patchStudioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient()!;
  const { error } = await admin
    .from("studios")
    .update({ status: parsed.data.status })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: "Failed to update studio status." }, { status: 500 });
  }

  await admin.from("audit_logs").insert({
    actor_user_id: auth.ctx.userId,
    actor_role: "SUPER_ADMIN",
    studio_id: id,
    action: parsed.data.status === "suspended" ? "studio.suspended" : "studio.activated",
    target_type: "studios",
    target_id: id,
    metadata: { status: parsed.data.status },
  });

  return NextResponse.json({ ok: true, status: parsed.data.status });
}
