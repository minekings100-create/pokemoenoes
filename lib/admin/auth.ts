import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type AdminSession = {
  userId: string;
  email: string;
  role: "owner" | "admin" | "staff";
};

export async function requireAdmin(): Promise<AdminSession> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  // service_role for the admin_users lookup — see notes in login action +
  // middleware. user.id is already verified by Supabase Auth.
  const admin = createSupabaseAdminClient();
  const { data: adminRow, error } = await admin
    .from("admin_users")
    .select("role,is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !adminRow || !adminRow.is_active) {
    redirect("/admin/login?reason=unauthorized");
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    role: adminRow.role as AdminSession["role"],
  };
}

export async function requireOwner(): Promise<AdminSession> {
  const session = await requireAdmin();
  if (session.role !== "owner") redirect("/admin?reason=forbidden");
  return session;
}
