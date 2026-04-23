import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ProductForm } from "@/components/admin/product-form";

export default async function NewProductPage() {
  const client = createSupabaseAdminClient();
  const { data: sets } = await client.from("sets").select("id,name").order("name");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Nieuw product</h1>
      <ProductForm initial={{ formType: "sealed" }} sets={sets ?? []} />
    </div>
  );
}
