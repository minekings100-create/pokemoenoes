import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/admin/audit";

export async function POST() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    await logAudit(createSupabaseAdminClient(), {
      action: "logout",
      entityType: "session",
      actorId: user.id,
      actorEmail: user.email ?? null,
    });
  }
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
