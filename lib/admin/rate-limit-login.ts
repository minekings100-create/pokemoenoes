import { checkAndRecordRateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const LIMIT = 10;
const WINDOW_SECONDS = 15 * 60; // 15 minutes

export async function checkLoginRateLimit(ip: string) {
  const supabase = createSupabaseAdminClient();
  return checkAndRecordRateLimit(supabase, {
    ip,
    route: "admin_login",
    limit: LIMIT,
    windowSeconds: WINDOW_SECONDS,
  });
}
