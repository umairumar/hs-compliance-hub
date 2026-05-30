import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local",
    );
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isPublicRoute =
    pathname.startsWith("/login") ||
    pathname === "/" ||
    pathname.startsWith("/setup") ||
    pathname.startsWith("/pricing") ||
    pathname.startsWith("/onboarding");

  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  let profileRole: string | null = null;
  let hasProfile = false;

  if (user) {
    try {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Middleware profile lookup failed:", error.message);
      }
      hasProfile = Boolean(profile);
      profileRole = profile?.role ?? null;
    } catch (err) {
      console.error("Middleware profile lookup error:", err);
    }
  }

  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = profileRole === "platform_admin" ? "/platform" : "/dashboard";
    return NextResponse.redirect(url);
  }

  if (user && pathname.startsWith("/platform") && profileRole !== "platform_admin") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  if (
    user &&
    profileRole === "platform_admin" &&
    !pathname.startsWith("/platform") &&
    !isPublicRoute
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/platform";
    return NextResponse.redirect(url);
  }

  if (user && !hasProfile && !pathname.startsWith("/setup") && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/setup";
    return NextResponse.redirect(url);
  }

  if (user && hasProfile && pathname.startsWith("/setup")) {
    const url = request.nextUrl.clone();
    url.pathname = profileRole === "platform_admin" ? "/platform" : "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
