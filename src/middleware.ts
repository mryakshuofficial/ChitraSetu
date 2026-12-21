import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * Refreshes Supabase SSR auth cookies and enforces server-side route protection
 * for `/dashboard/*` and `/admin/*` whenever Supabase credentials are configured.
 *
 * In unconfigured local dev mode (no `.env.local`), routes remain accessible so
 * developers can inspect the UI with clear "Setup Required" indicators.
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isProtectedStudio = pathname.startsWith("/dashboard");
  const isProtectedAdmin = pathname.startsWith("/admin");

  if ((isProtectedStudio || isProtectedAdmin) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isProtectedAdmin && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("platform_role, status")
      .eq("id", user.id)
      .single();

    if (!profile || profile.platform_role !== "SUPER_ADMIN" || profile.status !== "active") {
      const forbiddenUrl = request.nextUrl.clone();
      forbiddenUrl.pathname = "/dashboard";
      forbiddenUrl.searchParams.set("notice", "admin-restricted");
      return NextResponse.redirect(forbiddenUrl);
    }
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
