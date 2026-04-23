import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/admin/audit";

export async function PATCH(request: NextRequest) {
  const session = await requireAdmin();
  const body = (await request.json()) as {
    items: Array<{ id: string; sort_order: number }>;
  };
  const client = createSupabaseAdminClient();
  for (const item of body.items) {
    await client
      .from("product_images")
      .update({ sort_order: item.sort_order })
      .eq("id", item.id);
  }
  await logAudit(client, {
    action: "reorder_images",
    entityType: "image",
    actorId: session.userId,
    actorEmail: session.email,
  });
  return NextResponse.json({ ok: true });
}
