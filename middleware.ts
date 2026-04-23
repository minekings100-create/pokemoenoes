import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseMiddlewareClient } from "@/lib/supabase/middleware";

const ADMIN_PREFIX = "/admin";
const LOGIN_PATH = "/admin/login";
const BOOTSTRAP_PATH = "/admin/bootstrap";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only guard admin routes.
  if (!pathname.startsWith(ADMIN_PREFIX)) {
    return NextResponse.next({ request });
  }

  // Public admin routes — allow without session check.
  if (pathname === LOGIN_PATH || pathname === BOOTSTRAP_PATH) {
    return NextResponse.next({ request });
  }

  const { supabase, response } = createSupabaseMiddlewareClient(request);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Use service_role for the admin_users check. In middleware context the
  // user's JWT may not reach PostgREST cleanly so RLS (auth.uid()) can miss
  // the row. user.id here is already authenticated by Supabase Auth.
  const adminClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const { data: adminRow } = await adminClient
    .from("admin_users")
    .select("is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow?.is_active) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.searchParams.set("reason", "unauthorized");
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // Match both /admin itself and any /admin/* subpath
  matcher: ["/admin", "/admin/:path*"],
};
