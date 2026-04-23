"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";
import { parseProductCsv, type ParseResult } from "@/lib/admin/csv-parse";

export async function parseAction(text: string): Promise<ParseResult> {
  await requireAdmin();
  const client = createSupabaseAdminClient();
  const [setsRes, productsRes] = await Promise.all([
    client.from("sets").select("slug"),
    client.from("products").select("slug"),
  ]);
  const setSlugs = new Set((setsRes.data ?? []).map((s) => s.slug));
  const productSlugs = new Set((productsRes.data ?? []).map((p) => p.slug));
  return parseProductCsv(text, setSlugs, productSlugs);
}

export async function commitImportAction(
  toCreate: ParseResult["toCreate"],
  toUpdate: ParseResult["toUpdate"],
): Promise<{
  created: number;
  updated: number;
  errors: Array<{ slug: string; message: string }>;
}> {
  const session = await requireAdmin();
  const client = createSupabaseAdminClient();
  let created = 0;
  let updated = 0;
  const errors: Array<{ slug: string; message: string }> = [];

  for (const item of [...toCreate, ...toUpdate]) {
    const setSlug = item.data.set_slug as string | null;
    let set_id: string | null = null;
    if (setSlug) {
      const { data: setRow } = await client
        .from("sets")
        .select("id")
        .eq("slug", setSlug)
        .maybeSingle();
      set_id = setRow?.id ?? null;
    }
    const { data: product, error: pErr } = await client
      .from("products")
      .upsert(
        {
          name: item.data.name,
          slug: item.data.slug,
          type: item.data.type,
          set_id,
          language: item.data.language,
          description: item.data.description,
          is_active: true,
          last_modified_by: session.userId,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (pErr || !product) {
      errors.push({
        slug: item.slug,
        message: pErr?.message ?? "insert failed",
      });
      continue;
    }

    await client.from("product_variants").delete().eq("product_id", product.id);
    await client.from("product_variants").insert(
      item.variants.map((v) => ({
        ...v,
        product_id: product.id,
        last_modified_by: session.userId,
      })),
    );
    if (item.action === "create") created++;
    else updated++;
  }

  await logAudit(client, {
    action: "import_csv",
    entityType: "import",
    actorId: session.userId,
    actorEmail: session.email,
    changes: { created, updated, error_count: errors.length },
  });

  return { created, updated, errors };
}
