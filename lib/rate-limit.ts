import type { SupabaseClient } from "@supabase/supabase-js";

type RateLimitOptions = {
  ip: string;
  route: string;
  limit: number;
  windowSeconds: number;
};

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds?: number;
};

export async function checkAndRecordRateLimit(
  client: SupabaseClient,
  { ip, route, limit, windowSeconds }: RateLimitOptions,
): Promise<RateLimitResult> {
  const windowStart = new Date(Date.now() - windowSeconds * 1000).toISOString();

  const { count, error: countError } = await client
    .from("rate_limit_events")
    .select("*", { count: "exact", head: true })
    .eq("ip", ip)
    .eq("route", route)
    .gte("created_at", windowStart);

  if (countError) {
    // Fail open on DB error — log but allow request.
    console.error("Rate limit count failed", countError);
    return { allowed: true };
  }

  if ((count ?? 0) >= limit) {
    return { allowed: false, retryAfterSeconds: windowSeconds };
  }

  const { error: insertError } = await client
    .from("rate_limit_events")
    .insert({ ip, route });

  if (insertError) {
    console.error("Rate limit insert failed", insertError);
    // Fail open.
  }

  return { allowed: true };
}
