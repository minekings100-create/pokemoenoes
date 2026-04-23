import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  await requireAdmin();
  const client = createSupabaseAdminClient();
  const { data } = await client
    .from("launch_waitlist")
    .select("email,consent_given_at,created_at")
    .order("created_at", { ascending: false });
  const header = "email,consent_given_at,created_at\n";
  const body = (data ?? [])
    .map((r) => `${r.email},${r.consent_given_at},${r.created_at}`)
    .join("\n");
  return new NextResponse(header + body, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="waitlist-${Date.now()}.csv"`,
    },
  });
}
