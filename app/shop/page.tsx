import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseShopFilters, stringifyShopFilters } from "@/lib/catalog/filters";
import { queryShop } from "@/lib/catalog/shop-query";
import { ProductGrid } from "@/components/catalog/product-grid";
import { Filters, type FiltersData } from "@/components/catalog/filters";
import { FiltersDrawer } from "@/components/catalog/filters-drawer";
import { SortSelect } from "@/components/catalog/sort-select";
import { Pagination } from "@/components/catalog/pagination";

export const metadata: Metadata = { title: "Shop" };

async function getFiltersData(): Promise<FiltersData> {
  const supabase = await createSupabaseServerClient();
  const [setsRes, gradesRes] = await Promise.all([
    supabase
      .from("sets")
      .select("slug,name,era")
      .order("release_date", { ascending: false, nullsFirst: false }),
    supabase
      .from("product_variants")
      .select("variant_value")
      .eq("variant_type", "grade"),
  ]);
  if (setsRes.error) throw setsRes.error;
  if (gradesRes.error) throw gradesRes.error;
  const grades = Array.from(
    new Set(
      (gradesRes.data ?? [])
        .map((g) => g.variant_value)
        .filter((v): v is string => !!v),
    ),
  ).sort();
  return {
    sets: (setsRes.data ?? []) as FiltersData["sets"],
    grades,
  };
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const urlParams = new URLSearchParams();
  for (const [k, v] of Object.entries(rawParams)) {
    if (typeof v === "string") urlParams.set(k, v);
    else if (Array.isArray(v) && v[0]) urlParams.set(k, v[0]);
  }
  const filters = parseShopFilters(urlParams);

  const [data, result] = await Promise.all([getFiltersData(), queryShop(filters)]);

  const baseQuery = new URLSearchParams(
    stringifyShopFilters({ ...filters, page: 1 }),
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl gap-8 px-4 py-8 md:px-6">
      <aside className="hidden w-[260px] shrink-0 md:block">
        <Filters filters={filters} data={data} />
      </aside>

      <div className="flex-1 min-w-0">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Shop</h1>
            <p className="text-sm text-muted-foreground">
              {result.totalCount}{" "}
              {result.totalCount === 1 ? "product" : "producten"}
              {filters.q ? ` voor "${filters.q}"` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <FiltersDrawer filters={filters} data={data} />
            <SortSelect current={filters.sort} />
          </div>
        </div>

        <ProductGrid
          products={result.products}
          emptyMessage="Geen producten gevonden met deze filters."
        />

        <Pagination
          currentPage={filters.page}
          totalPages={result.totalPages}
          baseQuery={baseQuery}
        />
      </div>
    </div>
  );
}
