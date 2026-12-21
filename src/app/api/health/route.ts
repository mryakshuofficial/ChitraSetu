import { NextResponse } from "next/server";
import {
  isEncryptionKeyConfigured,
  isFaceMatchServiceConfigured,
  isGoogleOAuthConfigured,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/env";

/**
 * Safe public health & integration readiness endpoint.
 * Never returns secret values, keys, or user PII.
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "ChitraSetu",
    integrations: {
      supabasePublic: isSupabaseConfigured(),
      supabaseServiceRole: isServiceRoleConfigured(),
      encryptionKey: isEncryptionKeyConfigured(),
      googleOAuth: isGoogleOAuthConfigured(),
      faceMatchService: isFaceMatchServiceConfigured(),
    },
    timestamp: new Date().toISOString(),
  });
}
