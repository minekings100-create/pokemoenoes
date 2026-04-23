import Link from "next/link";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";
import { ProductsRealtime } from "@/components/admin/products-realtime";

export default async function AdminProductsPage() {
  const client = createSupabaseAdminClient();
  const { data, error } = await client
    .from("products")
    .select(
      "id,name,slug,type,is_active,is_featured,sets:set_id(name),product_variants(stock)",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;

  type Raw = {
    id: string;
    name: string;
    slug: string;
    type: string;
    is_active: boolean;
    is_featured: boolean;
    sets: { name: string } | null;
    product_variants: { stock: number }[];
  };
  const rows = ((data ?? []) as unknown as Raw[]).map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    type: r.type,
    is_active: r.is_active,
    is_featured: r.is_featured,
    set_name: r.sets?.name ?? null,
    stock: r.product_variants.reduce((s, v) => s + v.stock, 0),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Producten</h1>
          <p className="text-sm text-muted-foreground">{rows.length} items</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" render={<Link href="/admin/products/import" />}>
            CSV import
          </Button>
          <Button render={<Link href="/admin/products/new" />}>
            Nieuw product
          </Button>
        </div>
      </div>
      <ProductsRealtime rows={rows} />
    </div>
  );
}
