"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkLoginRateLimit } from "@/lib/admin/rate-limit-login";
import { logAudit } from "@/lib/admin/audit";

const schema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
  next: z.string().optional(),
});

export type LoginResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: string };

export async function loginAction(
  _prev: LoginResult | null,
  formData: FormData,
): Promise<LoginResult> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Ongeldig e-mail of wachtwoord." };
  }

  const h = await headers();
  const forwarded = h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "unknown";
  const ip = forwarded.split(",")[0]!.trim();

  const limit = await checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return {
      ok: false,
      error: "Te veel login-pogingen. Probeer over 15 minuten opnieuw.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  const adminClient = createSupabaseAdminClient();

  if (error || !data.user) {
    await logAudit(adminClient, {
      action: "login_failed",
      entityType: "session",
      actorEmail: parsed.data.email,
    });
    return { ok: false, error: "Ongeldig e-mail of wachtwoord." };
  }

  // Use service_role for this check: RLS on admin_users requires auth.uid(),
  // which is not reliably set in the same request that just called
  // signInWithPassword (session cookie not yet round-tripped). The user_id
  // returned from signIn is already verified by Supabase Auth.
  const { data: adminRow } = await adminClient
    .from("admin_users")
    .select("is_active")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (!adminRow?.is_active) {
    await supabase.auth.signOut();
    await logAudit(adminClient, {
      action: "login_failed",
      entityType: "session",
      actorEmail: parsed.data.email,
      changes: { reason: "not_admin_or_inactive" },
    });
    return { ok: false, error: "Dit account heeft geen admin-toegang." };
  }

  await adminClient
    .from("admin_users")
    .update({ last_login_at: new Date().toISOString() })
    .eq("user_id", data.user.id);

  await logAudit(adminClient, {
    action: "login",
    entityType: "session",
    actorId: data.user.id,
    actorEmail: data.user.email ?? null,
  });

  const next = parsed.data.next?.startsWith("/admin") ? parsed.data.next : "/admin";
  redirect(next);
}
