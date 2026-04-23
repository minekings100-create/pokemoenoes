"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";
import { productFormSchema } from "@/lib/admin/product-schema";

export async function saveProductAction(
  input: unknown,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const session = await requireAdmin();
  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => i.message).join("; "),
    };
  }
  const data = parsed.data;
  const id = (input as { id?: string }).id;

  // service_role bypasses RLS for a clean write path — same trust as other
  // admin-scope writes. actor is already verified via requireAdmin.
  const client = createSupabaseAdminClient();

  const productRow = {
    name: data.name,
    slug: data.slug,
    type: data.type,
    set_id: data.set_id,
    language: data.language,
    description: data.description ?? null,
    is_featured: data.is_featured,
    is_preorder: data.is_preorder,
    is_active: data.is_active,
    release_date: data.release_date ?? null,
    last_modified_by: session.userId,
  };

  let existingProduct: Record<string, unknown> | null = null;
  if (id) {
    const { data: existing } = await client
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    existingProduct = existing ?? null;
  }

  const saveRes = id
    ? await client
        .from("products")
        .update(productRow)
        .eq("id", id)
        .select()
        .single()
    : await client.from("products").insert(productRow).select().single();

  if (saveRes.error || !saveRes.data) {
    return { ok: false, error: saveRes.error?.message ?? "Fout bij opslaan" };
  }
  const saved = saveRes.data as { id: string; slug: string };

  // Replace variants (simple delete + insert — transactional for our use case)
  await client.from("product_variants").delete().eq("product_id", saved.id);

  const variantRows: Array<Record<string, unknown>> = [];
  if (data.formType === "sealed" || data.formType === "accessory") {
    variantRows.push({
      product_id: saved.id,
      variant_type: "none",
      variant_value: null,
      price_cents: data.variant.price_cents,
      compare_at_price_cents: data.variant.compare_at_price_cents ?? null,
      stock: data.variant.stock,
      last_modified_by: session.userId,
    });
  } else if (data.formType === "raw") {
    for (const v of data.variants) {
      variantRows.push({
        product_id: saved.id,
        variant_type: "condition",
        variant_value: v.variant_value,
        price_cents: v.price_cents,
        compare_at_price_cents: v.compare_at_price_cents ?? null,
        stock: v.stock,
        last_modified_by: session.userId,
      });
    }
  } else if (data.formType === "graded") {
    for (const v of data.variants) {
      variantRows.push({
        product_id: saved.id,
        variant_type: "grade",
        variant_value: v.variant_value,
        grading_company: v.grading_company,
        cert_number: v.cert_number ?? null,
        price_cents: v.price_cents,
        stock: v.stock,
        last_modified_by: session.userId,
      });
    }
  }
  if (variantRows.length > 0) {
    const { error: vErr } = await client
      .from("product_variants")
      .insert(variantRows);
    if (vErr) return { ok: false, error: `Variants: ${vErr.message}` };
  }

  if (data.formType === "sealed" && data.chase_cards) {
    await client.from("chase_cards").delete().eq("product_id", saved.id);
    if (data.chase_cards.length > 0) {
      await client.from("chase_cards").insert(
        data.chase_cards.map((c) => ({
          product_id: saved.id,
          card_name: c.card_name,
          variant: c.variant ?? null,
          psa10_price_cents: c.psa10_price_cents,
          rank: c.rank,
          last_modified_by: session.userId,
        })),
      );
    }
  }

  await logAudit(client, {
    action: id ? "update" : "create",
    entityType: "product",
    entityId: saved.id,
    actorId: session.userId,
    actorEmail: session.email,
    changes: id
      ? { before: existingProduct, after: saved as unknown as Record<string, unknown> }
      : null,
  });

  revalidatePath("/admin/products");
  revalidatePath(`/product/${saved.slug}`);
  return { ok: true, id: saved.id };
}

export async function deleteProductAction(id: string) {
  const session = await requireAdmin();
  const client = createSupabaseAdminClient();
  const { data: existing } = await client
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  const { error } = await client.from("products").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(client, {
    action: "delete",
    entityType: "product",
    entityId: id,
    actorId: session.userId,
    actorEmail: session.email,
    changes: { before: existing },
  });
  revalidatePath("/admin/products");
  return { ok: true as const };
}
