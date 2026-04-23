import Link from "next/link";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";

export default async function AdminWaitlistPage() {
  const client = createSupabaseAdminClient();
  const { data, count } = await client
    .from("launch_waitlist")
    .select("id,email,created_at,consent_given_at", { count: "exact" })
    .order("created_at", { ascending: false });
  const rows = data ?? [];
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Waitlist</h1>
          <p className="text-sm text-muted-foreground">
            {count ?? 0} inschrijvingen
          </p>
        </div>
        <Button render={<Link href="/api/admin/waitlist/export" />}>
          Exporteer CSV
        </Button>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">E-mail</th>
              <th className="px-3 py-2 text-left">Aangemeld</th>
              <th className="px-3 py-2 text-left">Consent</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2">{r.email}</td>
                <td className="px-3 py-2">
                  {new Date(r.created_at).toLocaleString("nl-NL")}
                </td>
                <td className="px-3 py-2">
                  {new Date(r.consent_given_at).toLocaleString("nl-NL")}
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={3} className="p-6 text-center text-muted-foreground">
                  Nog geen inschrijvingen.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
