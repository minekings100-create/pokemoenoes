"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/admin/audit";

const schema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(12, "Minimaal 12 tekens voor owner-account"),
});

export type BootstrapResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: string };

export async function bootstrapAction(
  _prev: BootstrapResult | null,
  formData: FormData,
): Promise<BootstrapResult> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
  }

  const admin = createSupabaseAdminClient();

  // Guard: only works while there are zero active admins.
  const { count, error: countErr } = await admin
    .from("admin_users")
    .select("user_id", { count: "exact", head: true })
    .eq("is_active", true);
  if (countErr) return { ok: false, error: countErr.message };
  if ((count ?? 0) > 0) {
    return { ok: false, error: "Bootstrap niet meer mogelijk — er is al een actieve admin." };
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
  });
  if (createErr || !created.user) {
    return { ok: false, error: createErr?.message ?? "Aanmaken mislukt" };
  }

  const { error: insertErr } = await admin.from("admin_users").insert({
    user_id: created.user.id,
    role: "owner",
    is_active: true,
    created_by: created.user.id,
  });
  if (insertErr) {
    // Roll back Auth user so next attempt can re-try cleanly.
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: insertErr.message };
  }

  await logAudit(admin, {
    action: "create",
    entityType: "admin_user",
    entityId: created.user.id,
    actorId: created.user.id,
    actorEmail: created.user.email ?? null,
    changes: { role: "owner", bootstrap: true },
  });

  redirect("/admin/login?bootstrapped=1");
}
