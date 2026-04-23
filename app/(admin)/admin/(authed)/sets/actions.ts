"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";

const setSchema = z.object({
  name: z.string().trim().min(1),
  slug: z
    .string()
    .trim()
    .min(1)
    .regex(/^[a-z0-9-]+$/),
  code: z.string().trim().nullable().optional(),
  era: z.enum([
    "wotc",
    "sword_shield",
    "scarlet_violet",
    "japanese_exclusive",
    "other",
  ]),
  release_date: z.string().optional().nullable(),
});

export async function saveSetAction(input: unknown) {
  const session = await requireAdmin();
  const parsed = setSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Validatie mislukt" };
  }
  const client = createSupabaseAdminClient();
  const row = {
    ...parsed.data,
    release_date: parsed.data.release_date || null,
    last_modified_by: session.userId,
  };
  const id = (input as { id?: string }).id;
  const res = id
    ? await client.from("sets").update(row).eq("id", id).select().single()
    : await client.from("sets").insert(row).select().single();
  if (res.error || !res.data) {
    return { ok: false as const, error: res.error?.message ?? "Fout" };
  }
  await logAudit(client, {
    action: id ? "update" : "create",
    entityType: "set",
    entityId: res.data.id,
    actorId: session.userId,
    actorEmail: session.email,
  });
  revalidatePath("/admin/sets");
  return { ok: true as const, id: res.data.id };
}

export async function deleteSetAction(id: string) {
  const session = await requireAdmin();
  const client = createSupabaseAdminClient();
  const { error } = await client.from("sets").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(client, {
    action: "delete",
    entityType: "set",
    entityId: id,
    actorId: session.userId,
    actorEmail: session.email,
  });
  revalidatePath("/admin/sets");
  return { ok: true as const };
}
