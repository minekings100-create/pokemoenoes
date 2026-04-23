import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ProductForm, type FormInitial } from "@/components/admin/product-form";

type Props = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  const client = createSupabaseAdminClient();
  const { data: product } = await client
    .from("products")
    .select(
      "*,product_variants(*),product_images(id,url,alt,sort_order),chase_cards(id,card_name,variant,psa10_price_cents,rank)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!product) notFound();

  type VariantRow = {
    id: string;
    variant_type: string;
    variant_value: string | null;
    price_cents: number;
    compare_at_price_cents: number | null;
    stock: number;
    grading_company: string | null;
    cert_number: string | null;
  };
  type ChaseRow = {
    id: string;
    card_name: string;
    variant: string | null;
    psa10_price_cents: number;
    rank: number;
  };
  type ImageRow = { id: string; url: string; alt: string; sort_order: number };
  type RawProduct = {
    id: string;
    name: string;
    slug: string;
    type: "sealed" | "single" | "accessory";
    set_id: string | null;
    language: "nl" | "en" | "jp" | "de";
    description: string | null;
    is_featured: boolean;
    is_preorder: boolean;
    is_active: boolean;
    release_date: string | null;
    product_variants: VariantRow[];
    product_images: ImageRow[];
    chase_cards: ChaseRow[];
  };
  const raw = product as unknown as RawProduct;
  const variants = raw.product_variants;

  let formType: FormInitial["formType"];
  if (raw.type === "sealed") formType = "sealed";
  else if (raw.type === "accessory") formType = "accessory";
  else if (variants.some((v) => v.variant_type === "grade")) formType = "graded";
  else formType = "raw";

  const initial: FormInitial = {
    id: raw.id,
    formType,
    name: raw.name,
    slug: raw.slug,
    set_id: raw.set_id,
    language: raw.language,
    description: raw.description,
    is_active: raw.is_active,
    is_featured: raw.is_featured,
    is_preorder: raw.is_preorder,
    release_date: raw.release_date,
    variant:
      formType === "sealed" || formType === "accessory"
        ? {
            price_cents: variants[0]?.price_cents ?? 0,
            compare_at_price_cents: variants[0]?.compare_at_price_cents ?? null,
            stock: variants[0]?.stock ?? 0,
          }
        : undefined,
    variants:
      formType === "raw" || formType === "graded"
        ? variants.map((v) => ({
            id: v.id,
            variant_value: v.variant_value,
            price_cents: v.price_cents,
            compare_at_price_cents: v.compare_at_price_cents,
            stock: v.stock,
            grading_company: v.grading_company,
            cert_number: v.cert_number,
          }))
        : undefined,
    chase_cards: raw.chase_cards as unknown as FormInitial["chase_cards"],
  };

  const { data: sets } = await client.from("sets").select("id,name").order("name");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{raw.name} bewerken</h1>
      <ProductForm
        initial={initial}
        sets={sets ?? []}
        existingImages={raw.product_images}
      />
    </div>
  );
}
