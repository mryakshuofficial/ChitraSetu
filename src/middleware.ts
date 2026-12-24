import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function isHttpsRequest(request: NextRequest): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim().toLowerCase() === "https";
  return request.nextUrl.protocol === "https:";
}

function getSafeRedirectPath(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/login")) return null;
  return raw;
}

/**
 * Persistent SSR session middleware for ChitraSetu:
 *  - Refreshes Supabase Auth session cookies on every navigation so users stay
 *    signed in across page refreshes, new tabs, and browser restarts until they
 *    explicitly click Sign Out.
 *  - Redirects already signed-in users visiting `/` or `/login` straight to
 *    `/dashboard` (or `/admin` for SUPER_ADMIN), respecting safe `?redirect=`.
 *  - Protects `/dashboard/*` and `/admin/*` server-side.
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    return response;
  }

  const secureCookie = isHttpsRequest(request);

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
            response.cookies.set(name, value, {
              ...options,
              path: options?.path ?? "/",
              sameSite: options?.sameSite ?? "lax",
              secure: secureCookie,
            })
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, searchParams } = request.nextUrl;
  const isEntryRoute = pathname === "/" || pathname === "/login";
  const isProtectedStudio = pathname.startsWith("/dashboard");
  const isProtectedAdmin = pathname.startsWith("/admin");

  const copyRefreshedCookies = (target: NextResponse) => {
    response.cookies.getAll().forEach((c) => {
      target.cookies.set(c);
    });
    return target;
  };

  // Already signed-in user opening `/` or `/login` → jump straight to their workspace
  if (isEntryRoute && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("platform_role, status")
      .eq("id", user.id)
      .maybeSingle();

    if (profile && profile.status === "active") {
      if (profile.platform_role === "SUPER_ADMIN") {
        const adminUrl = request.nextUrl.clone();
        adminUrl.pathname = "/admin";
        adminUrl.search = "";
        return copyRefreshedCookies(NextResponse.redirect(adminUrl));
      }

      const targetPath = getSafeRedirectPath(searchParams.get("redirect")) ?? "/dashboard";
      const dashUrl = request.nextUrl.clone();
      dashUrl.pathname = targetPath;
      dashUrl.search = "";
      return copyRefreshedCookies(NextResponse.redirect(dashUrl));
    }
  }

  if ((isProtectedStudio || isProtectedAdmin) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return copyRefreshedCookies(NextResponse.redirect(loginUrl));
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
      return copyRefreshedCookies(NextResponse.redirect(forbiddenUrl));
    }
  }

  return response;
}

export const config = {
  matcher: ["/", "/login", "/dashboard/:path*", "/admin/:path*"],
};
