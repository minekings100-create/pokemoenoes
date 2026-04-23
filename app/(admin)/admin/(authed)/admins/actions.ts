"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireOwner } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";

const inviteSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(["owner", "admin", "staff"]),
});

export async function inviteAdminAction(input: unknown) {
  const session = await requireOwner();
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Ongeldige input" };
  }
  const client = createSupabaseAdminClient();
  const { data: invited, error } = await client.auth.admin.inviteUserByEmail(
    parsed.data.email,
  );
  if (error || !invited.user) {
    return { ok: false as const, error: error?.message ?? "Invite mislukt" };
  }
  await client.from("admin_users").upsert({
    user_id: invited.user.id,
    role: parsed.data.role,
    is_active: true,
    created_by: session.userId,
  });
  await logAudit(client, {
    action: "invite_admin",
    entityType: "admin_user",
    entityId: invited.user.id,
    actorId: session.userId,
    actorEmail: session.email,
    changes: { email: parsed.data.email, role: parsed.data.role },
  });
  revalidatePath("/admin/admins");
  return { ok: true as const };
}

export async function deactivateAdminAction(userId: string) {
  const session = await requireOwner();
  if (userId === session.userId) {
    return { ok: false as const, error: "Je kunt jezelf niet deactiveren." };
  }
  const client = createSupabaseAdminClient();
  const { error } = await client
    .from("admin_users")
    .update({ is_active: false })
    .eq("user_id", userId);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(client, {
    action: "deactivate_admin",
    entityType: "admin_user",
    entityId: userId,
    actorId: session.userId,
    actorEmail: session.email,
  });
  revalidatePath("/admin/admins");
  return { ok: true as const };
}
