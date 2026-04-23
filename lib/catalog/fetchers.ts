import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ChaseCardRow,
  ChaseCardSummary,
  GradingCompany,
  ProductCardData,
  ProductWithVariants,
  SetRow,
  TopVariant,
} from "./types";

type VariantSummary = {
  variant_type: string;
  variant_value: string | null;
  price_cents: number;
  compare_at_price_cents: number | null;
  stock: number;
  grading_company: GradingCompany | null;
};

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
  product_variants: VariantSummary[];
  chase_cards: ChaseCardSummary[];
};

const CONDITION_RANK: Record<string, number> = { NM: 0, LP: 1, MP: 2, HP: 3 };

export function computeTopVariant(variants: VariantSummary[]): TopVariant | null {
  const labeled = variants.filter(
    (v) =>
      (v.variant_type === "condition" || v.variant_type === "grade") &&
      v.variant_value != null,
  );
  if (labeled.length === 0) return null;

  // Prefer in-stock; fall back to any variant if none are in stock.
  const inStock = labeled.filter((v) => v.stock > 0);
  const pool = inStock.length > 0 ? inStock : labeled;

  const graded = pool.filter((v) => v.variant_type === "grade");
  if (graded.length > 0) {
    const sorted = [...graded].sort((a, b) => {
      const aNum = Number.parseFloat(a.variant_value!.match(/[\d.]+/)?.[0] ?? "0");
      const bNum = Number.parseFloat(b.variant_value!.match(/[\d.]+/)?.[0] ?? "0");
      return bNum - aNum;
    });
    const top = sorted[0]!;
    return {
      type: "grade",
      label: top.variant_value!,
      company: top.grading_company,
    };
  }

  const conditioned = pool.filter((v) => v.variant_type === "condition");
  if (conditioned.length > 0) {
    const sorted = [...conditioned].sort((a, b) => {
      const aRank = CONDITION_RANK[a.variant_value ?? ""] ?? 99;
      const bRank = CONDITION_RANK[b.variant_value ?? ""] ?? 99;
      return aRank - bRank;
    });
    const top = sorted[0]!;
    return {
      type: "condition",
      label: top.variant_value!,
      company: null,
    };
  }

  return null;
}

function toCardData(row: ProductBaseRow): ProductCardData {
  const prices = row.product_variants.map((v) => v.price_cents);
  const compareAts = row.product_variants
    .map((v) => v.compare_at_price_cents)
    .filter((c): c is number => c != null);
  const totalStock = row.product_variants.reduce((s, v) => s + v.stock, 0);
  const firstImage = [...row.product_images].sort(
    (a, b) => a.sort_order - b.sort_order,
  )[0];
  const topChase = [...(row.chase_cards ?? [])]
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 3);
  const topVariant = computeTopVariant(row.product_variants);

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
    top_variant: topVariant,
    chase_cards_top: topChase,
  };
}

const SELECT_CARD =
  "id,name,slug,type,language,is_preorder,created_at," +
  "sets:set_id(name,slug)," +
  "product_images(url,alt,sort_order)," +
  "product_variants(variant_type,variant_value,price_cents,compare_at_price_cents,stock,grading_company)," +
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
  const { data, error } = await supabase
    .from("products")
    .select(SELECT_CARD)
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data as unknown as ProductBaseRow[])
    .filter((r) =>
      r.product_variants.some(
        (v) =>
          v.compare_at_price_cents != null &&
          v.compare_at_price_cents > v.price_cents,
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

export async function getProductBySlug(
  slug: string,
): Promise<ProductWithVariants | null> {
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
    variants: [...raw.product_variants].sort((a, b) =>
      a.variant_type === "condition"
        ? conditionOrder(a.variant_value) - conditionOrder(b.variant_value)
        : 0,
    ),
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
  let query = supabase
    .from("products")
    .select(SELECT_CARD)
    .eq("is_active", true)
    .neq("id", product.id)
    .limit(limit * 2);
  if (product.set) {
    query = query.eq("set_id", product.set.id);
  } else {
    query = query.eq("type", product.type);
  }
  const { data, error } = await query;
  if (error) throw error;
  const rows = (data as unknown as ProductBaseRow[]).map(toCardData);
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
