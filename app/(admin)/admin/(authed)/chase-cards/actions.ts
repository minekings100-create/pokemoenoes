"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";

export async function updateChaseCardPriceAction(
  id: string,
  psa10_price_cents: number,
) {
  const session = await requireAdmin();
  if (!Number.isInteger(psa10_price_cents) || psa10_price_cents <= 0) {
    return { ok: false as const, error: "Ongeldige prijs" };
  }
  const client = createSupabaseAdminClient();
  const { data: existing } = await client
    .from("chase_cards")
    .select("psa10_price_cents")
    .eq("id", id)
    .maybeSingle();
  const { error } = await client
    .from("chase_cards")
    .update({ psa10_price_cents, last_modified_by: session.userId })
    .eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(client, {
    action: "update",
    entityType: "chase_card",
    entityId: id,
    actorId: session.userId,
    actorEmail: session.email,
    changes: { before: existing, after: { psa10_price_cents } },
  });
  revalidatePath("/admin/chase-cards");
  return { ok: true as const };
}
