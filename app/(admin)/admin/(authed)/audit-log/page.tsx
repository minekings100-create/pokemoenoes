import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AuditList } from "@/components/admin/audit-list";

export default async function AuditLogPage() {
  const client = createSupabaseAdminClient();
  const { data } = await client
    .from("admin_audit_log")
    .select("id,created_at,actor_email,action,entity_type,entity_id")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Audit log</h1>
        <p className="text-sm text-muted-foreground">
          Laatste 200 admin-acties. Filters (op gebruiker, soort actie,
          periode) komen in een latere fase zodra we ze écht nodig hebben.
        </p>
      </div>
      <AuditList entries={data ?? []} />
    </div>
  );
}
