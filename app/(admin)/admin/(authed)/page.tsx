import { Package, Layers, AlertTriangle, Mail } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/admin/kpi-card";
import { AuditList } from "@/components/admin/audit-list";
import { QuickActions } from "@/components/admin/quick-actions";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();

  const [products, sets, variants, waitlist, audit] = await Promise.all([
    supabase
      .from("products")
      .select("id,is_active", { count: "exact", head: true })
      .eq("is_active", true),
    supabase.from("sets").select("id", { count: "exact", head: true }),
    supabase
      .from("product_variants")
      .select("stock,price_cents")
      .order("stock", { ascending: true }),
    supabase.from("launch_waitlist").select("id", { count: "exact", head: true }),
    supabase
      .from("admin_audit_log")
      .select("id,created_at,actor_email,action,entity_type,entity_id")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const variantRows = variants.data ?? [];
  const totalStockValue = variantRows.reduce(
    (sum, v) => sum + v.stock * v.price_cents,
    0,
  );
  const lowStockCount = variantRows.filter(
    (v) => v.stock > 0 && v.stock <= 3,
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overzicht van je catalogus
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Quick actions
        </h2>
        <QuickActions />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Status
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard
            label="Actieve producten"
            value={products.count ?? 0}
            icon={Package}
          />
          <KpiCard label="Sets" value={sets.count ?? 0} icon={Layers} />
          <KpiCard
            label="Voorraadwaarde"
            value={`€ ${Math.round(totalStockValue / 100).toLocaleString("nl-NL")}`}
            sublabel="bruto incl BTW"
            icon={Package}
          />
          <KpiCard
            label="Low-stock (≤3)"
            value={lowStockCount}
            sublabel={lowStockCount > 0 ? "Actie vereist" : "Alles oké"}
            icon={AlertTriangle}
            tone={lowStockCount > 0 ? "warn" : "default"}
          />
          <KpiCard
            label="Waitlist"
            value={waitlist.count ?? 0}
            icon={Mail}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Recente activiteit
        </h2>
        <AuditList entries={audit.data ?? []} />
      </section>
    </div>
  );
}
