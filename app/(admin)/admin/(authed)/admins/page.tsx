import { requireOwner } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";
import { InviteAdminDialog } from "@/components/admin/invite-admin-dialog";
import { deactivateAdminAction } from "./actions";

export default async function AdminsPage() {
  await requireOwner();
  const client = createSupabaseAdminClient();
  const { data: admins } = await client
    .from("admin_users")
    .select("user_id,role,is_active,created_at,last_login_at")
    .order("created_at");
  const rows = admins ?? [];

  const {
    data: { users },
  } = await client.auth.admin.listUsers({ perPage: 200 });
  const emailMap = new Map(
    users
      .filter((u) => rows.some((r) => r.user_id === u.id))
      .map((u) => [u.id, u.email ?? "—"]),
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Admins</h1>
          <p className="text-sm text-muted-foreground">
            Alleen owners kunnen deze pagina zien en wijzigingen doen.
          </p>
        </div>
        <InviteAdminDialog />
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">E-mail</th>
              <th className="px-3 py-2 text-left">Rol</th>
              <th className="px-3 py-2 text-left">Status</th>
              <th className="px-3 py-2 text-left">Aangemaakt</th>
              <th className="px-3 py-2 text-left">Laatste login</th>
              <th className="px-3 py-2 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((a) => (
              <tr key={a.user_id}>
                <td className="px-3 py-2">{emailMap.get(a.user_id) ?? "—"}</td>
                <td className="px-3 py-2 capitalize">{a.role}</td>
                <td className="px-3 py-2">
                  {a.is_active ? "Actief" : "Inactief"}
                </td>
                <td className="px-3 py-2">
                  {new Date(a.created_at).toLocaleDateString("nl-NL")}
                </td>
                <td className="px-3 py-2">
                  {a.last_login_at
                    ? new Date(a.last_login_at).toLocaleString("nl-NL")
                    : "—"}
                </td>
                <td className="px-3 py-2 text-right">
                  {a.is_active ? (
                    <form
                      action={async () => {
                        "use server";
                        await deactivateAdminAction(a.user_id);
                      }}
                    >
                      <Button type="submit" variant="ghost" size="sm">
                        Deactiveer
                      </Button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
