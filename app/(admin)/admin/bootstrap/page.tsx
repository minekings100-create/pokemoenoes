import { redirect } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { BootstrapForm } from "./bootstrap-form";

export const metadata = { title: "Admin bootstrap" };

export default async function BootstrapPage() {
  const admin = createSupabaseAdminClient();
  const { count } = await admin
    .from("admin_users")
    .select("user_id", { count: "exact", head: true })
    .eq("is_active", true);

  if ((count ?? 0) > 0) {
    redirect("/admin/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Eerste admin aanmaken</h1>
        <p className="mb-4 text-sm text-muted-foreground">
          Deze pagina werkt alleen éénmalig. Zodra er een actieve admin bestaat is
          bootstrap definitief gesloten.
        </p>
        <BootstrapForm />
      </div>
    </main>
  );
}
