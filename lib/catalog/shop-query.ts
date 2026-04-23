import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeTopVariant } from "./fetchers";
import { PAGE_SIZE, type ShopFilters } from "./filters";
import type { ChaseCardSummary, GradingCompany, ProductCardData } from "./types";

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
  created_at: string;
  sets: { name: string; slug: string } | null;
  product_images: { url: string; alt: string; sort_order: number }[];
  product_variants: VariantSummary[];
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

const SELECT =
  "id,name,slug,type,language,created_at," +
  "sets:set_id(name,slug)," +
  "product_images(url,alt,sort_order)," +
  "product_variants(variant_type,variant_value,price_cents,compare_at_price_cents,stock,grading_company)," +
  "chase_cards(card_name,variant,psa10_price_cents,rank)";

export type ShopQueryResult = {
  products: ProductCardData[];
  totalCount: number;
  totalPages: number;
};

export async function queryShop(f: ShopFilters): Promise<ShopQueryResult> {
  const supabase = await createSupabaseServerClient();

  // Resolve set slugs to ids for the in() filter.
  let setIds: string[] = [];
  if (f.sets.length) {
    const { data: setRows, error: setErr } = await supabase
      .from("sets")
      .select("id")
      .in("slug", f.sets);
    if (setErr) throw setErr;
    setIds = (setRows ?? []).map((s) => s.id);
    if (setIds.length === 0) {
      return { products: [], totalCount: 0, totalPages: 0 };
    }
  }

  let q = supabase
    .from("products")
    .select(SELECT)
    .eq("is_active", true);

  if (f.q) q = q.ilike("name", `%${f.q}%`);
  if (f.type) q = q.eq("type", f.type);
  if (setIds.length) q = q.in("set_id", setIds);
  if (f.langs.length) q = q.in("language", f.langs);

  // Order at products level; price-based sort applied in memory because
  // prices live on nested product_variants rows.
  if (f.sort === "name") q = q.order("name", { ascending: true });
  else q = q.order("created_at", { ascending: false });

  const { data, error } = await q;
  if (error) throw error;

  const rawRows = (data as unknown as ProductBaseRow[]) ?? [];
  let rows = rawRows.map(toCardData);

  // Variant-level post-filters
  if (f.minCents != null) rows = rows.filter((r) => r.max_price_cents >= f.minCents!);
  if (f.maxCents != null) rows = rows.filter((r) => r.min_price_cents <= f.maxCents!);
  if (f.inStockOnly) rows = rows.filter((r) => r.total_stock > 0);
  if (f.conditions.length || f.grades.length) {
    rows = rows.filter((r) => {
      const raw = rawRows.find((x) => x.id === r.id);
      if (!raw) return false;
      const condMatch = f.conditions.length
        ? raw.product_variants.some(
            (v) =>
              v.variant_type === "condition" &&
              f.conditions.includes(v.variant_value ?? ""),
          )
        : true;
      const gradeMatch = f.grades.length
        ? raw.product_variants.some(
            (v) =>
              v.variant_type === "grade" &&
              f.grades.includes(v.variant_value ?? ""),
          )
        : true;
      return condMatch && gradeMatch;
    });
  }

  if (f.sort === "price_asc") rows.sort((a, b) => a.min_price_cents - b.min_price_cents);
  if (f.sort === "price_desc") rows.sort((a, b) => b.max_price_cents - a.max_price_cents);

  const totalCount = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const start = (f.page - 1) * PAGE_SIZE;
  const paged = rows.slice(start, start + PAGE_SIZE);

  return { products: paged, totalCount, totalPages };
}
