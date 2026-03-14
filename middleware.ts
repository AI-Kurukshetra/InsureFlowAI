import type { CookieOptions } from "@supabase/ssr";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { canAccessPage, getDefaultPage } from "@/lib/auth/page-access";
import { UserRole } from "@/types/domain";

type SupabaseCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

type UserProfileRoleRow = {
  role: UserRole;
};

const protectedPaths = [
  "/dashboard",
  "/policies",
  "/claims",
  "/agents",
  "/customers",
  "/billing",
  "/reports",
  "/settings"
];

function isProtectedPath(pathname: string) {
  return protectedPaths.some((path) => pathname.startsWith(path));
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  if (pathname === "/login") {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers
    }
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: SupabaseCookie[]) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      }
    }
  });

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user && isProtectedPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (user && isProtectedPath(pathname)) {
    const { data: profile, error: profileError } = await supabase.from("user_profiles").select("role").eq("id", user.id).maybeSingle<UserProfileRoleRow>();

    if (!profile || profileError) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }

    if (!canAccessPage(profile.role, pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = getDefaultPage(profile.role);
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: ["/login", "/dashboard/:path*", "/policies/:path*", "/claims/:path*", "/agents/:path*", "/customers/:path*", "/billing/:path*", "/reports/:path*", "/settings/:path*"]
};
