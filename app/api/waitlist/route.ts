import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkAndRecordRateLimit } from "@/lib/rate-limit";
import { waitlistSchema } from "@/lib/validation/waitlist";

export const runtime = "nodejs";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0];
    if (first) return first.trim();
  }
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Ongeldige request body" },
      { status: 400 },
    );
  }

  const parsed = waitlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Validatie mislukt",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const supabase = createSupabaseAdminClient();
  const ip = getClientIp(request);

  const limit = await checkAndRecordRateLimit(supabase, {
    ip,
    route: "waitlist",
    limit: 5,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Te veel pogingen. Probeer over een minuut opnieuw." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds ?? 60),
        },
      },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const consentGivenAt = new Date().toISOString();

  const { error } = await supabase.from("launch_waitlist").insert({
    email,
    consent_given_at: consentGivenAt,
  });

  // 23505 = unique_violation → treat silently as success (anti-enumeration)
  if (error && error.code !== "23505") {
    console.error("launch_waitlist insert failed", error);
    return NextResponse.json(
      { ok: false, error: "Er ging iets mis. Probeer het later opnieuw." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
