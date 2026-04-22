import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ChaseCardRow,
  ChaseCardSummary,
  ProductCardData,
  ProductWithVariants,
  SetRow,
} from "./types";

type ProductBaseRow = {
  id: string;
  name: string;
  slug: string;
  type: "sealed" | "single" | "accessory";
  language: "nl" | "en" | "jp" | "de";
  is_preorder: boolean;
  created_at: string;
  sets: { name: string; slug: string } | null;
  product_images: { url: string; alt: string; sort_order: number }[];
  product_variants: {
    price_cents: number;
    compare_at_price_cents: number | null;
    stock: number;
  }[];
  chase_cards: ChaseCardSummary[];
};

function toCardData(row: ProductBaseRow): ProductCardData {
  const prices = row.product_variants.map((v) => v.price_cents);
  const compareAts = row.product_variants
    .map((v) => v.compare_at_price_cents)
    .filter((c): c is number => c != null);
  const totalStock = row.product_variants.reduce((s, v) => s + v.stock, 0);
  const firstImage = [...row.product_images].sort((a, b) => a.sort_order - b.sort_order)[0];
  const topChase = [...(row.chase_cards ?? [])]
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 3);

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    type: row.type,
    language: row.language,
    set: row.sets,
    image_url: firstImage?.url ?? null,
    image_alt: firstImage?.alt ?? null,
    min_price_cents: prices.length ? Math.min(...prices) : 0,
    max_price_cents: prices.length ? Math.max(...prices) : 0,
    min_compare_at_cents: compareAts.length ? Math.min(...compareAts) : null,
    variant_count: row.product_variants.length,
    total_stock: totalStock,
    chase_cards_top: topChase,
  };
}

const SELECT_CARD =
  "id,name,slug,type,language,is_preorder,created_at," +
  "sets:set_id(name,slug)," +
  "product_images(url,alt,sort_order)," +
  "product_variants(price_cents,compare_at_price_cents,stock)," +
  "chase_cards(card_name,variant,psa10_price_cents,rank)";

export async function getNewArrivals(limit = 8): Promise<ProductCardData[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select(SELECT_CARD)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as unknown as ProductBaseRow[]).map(toCardData);
}

export async function getSaleProducts(limit = 6): Promise<ProductCardData[]> {
  const supabase = await createSupabaseServerClient();
  // Fetch all active products with their variants, then filter in memory.
  // Supabase's nested filter on variant columns would hide non-sale variants
  // from the returned array, which breaks min/max/stock aggregation.
  const { data, error } = await supabase
    .from("products")
    .select(SELECT_CARD)
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data as unknown as ProductBaseRow[])
    .filter((r) =>
      r.product_variants.some(
        (v) => v.compare_at_price_cents != null && v.compare_at_price_cents > v.price_cents,
      ),
    )
    .map(toCardData);
  return rows.slice(0, limit);
}

export async function getSetsWithCounts(limit = 4): Promise<
  Array<Pick<SetRow, "id" | "name" | "slug" | "era"> & { product_count: number }>
> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("sets")
    .select("id,name,slug,era,products(count)")
    .order("release_date", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw error;
  type Row = {
    id: string;
    name: string;
    slug: string;
    era: SetRow["era"];
    products: { count: number }[];
  };
  return (data as unknown as Row[]).map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    era: r.era,
    product_count: r.products[0]?.count ?? 0,
  }));
}

export async function getProductBySlug(slug: string): Promise<ProductWithVariants | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      "*,sets:set_id(id,name,slug,era),product_variants(*),product_images(url,alt,sort_order)",
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  type RawRow = ProductWithVariants & {
    sets: ProductWithVariants["set"];
    product_variants: ProductWithVariants["variants"];
    product_images: ProductWithVariants["images"];
  };
  const raw = data as unknown as RawRow;
  return {
    ...raw,
    set: raw.sets,
    variants: [...raw.product_variants].sort((a, b) => {
      if (a.variant_type !== "condition" || b.variant_type !== "condition") return 0;
      return conditionOrder(a.variant_value) - conditionOrder(b.variant_value);
    }),
    images: [...raw.product_images].sort((a, b) => a.sort_order - b.sort_order),
  };
}

function conditionOrder(value: string | null): number {
  const order: Record<string, number> = { NM: 0, LP: 1, MP: 2, HP: 3 };
  return value != null && value in order ? order[value]! : 99;
}

export async function getChaseCardsForProduct(
  productId: string,
): Promise<ChaseCardRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("chase_cards")
    .select("*")
    .eq("product_id", productId)
    .order("rank", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ChaseCardRow[];
}

export async function getRelatedProducts(
  product: Pick<ProductWithVariants, "id" | "set" | "type">,
  limit = 4,
): Promise<ProductCardData[]> {
  const supabase = await createSupabaseServerClient();
  let primary;
  if (product.set) {
    primary = await supabase
      .from("products")
      .select(SELECT_CARD)
      .eq("is_active", true)
      .eq("set_id", product.set.id)
      .neq("id", product.id)
      .limit(limit * 2);
  } else {
    primary = await supabase
      .from("products")
      .select(SELECT_CARD)
      .eq("is_active", true)
      .eq("type", product.type)
      .neq("id", product.id)
      .limit(limit * 2);
  }
  if (primary.error) throw primary.error;
  const rows = (primary.data as unknown as ProductBaseRow[]).map(toCardData);

  if (rows.length < limit && product.set) {
    const { data: fallback, error: fbErr } = await supabase
      .from("products")
      .select(SELECT_CARD)
      .eq("is_active", true)
      .eq("type", product.type)
      .neq("id", product.id)
      .limit(limit * 2);
    if (fbErr) throw fbErr;
    const fbRows = (fallback as unknown as ProductBaseRow[]).map(toCardData);
    const existingIds = new Set(rows.map((r) => r.id));
    for (const r of fbRows) if (!existingIds.has(r.id)) rows.push(r);
  }
  return rows.slice(0, limit);
}
