import type { Language, ProductType } from "./types";

export type SortOption = "newest" | "price_asc" | "price_desc" | "name";

export type ShopFilters = {
  q: string | null;
  type: ProductType | null;
  sets: string[];
  langs: Language[];
  minCents: number | null;
  maxCents: number | null;
  conditions: string[];
  grades: string[];
  inStockOnly: boolean;
  sort: SortOption;
  page: number;
};

const TYPES: ProductType[] = ["sealed", "single", "accessory"];
const LANGS: Language[] = ["nl", "en", "jp", "de"];
const SORTS: SortOption[] = ["newest", "price_asc", "price_desc", "name"];

function splitCsv(raw: string | null): string[] {
  if (!raw) return [];
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

function parseEuroToCents(raw: string | null): number | null {
  if (!raw) return null;
  const n = Number.parseInt(raw, 10);
  if (Number.isNaN(n) || n < 0) return null;
  return n * 100;
}

export function parseShopFilters(params: URLSearchParams): ShopFilters {
  const type = params.get("type");
  const sort = params.get("sort");
  const pageRaw = Number.parseInt(params.get("page") ?? "1", 10);
  const langs = splitCsv(params.get("lang")).filter((l): l is Language =>
    (LANGS as string[]).includes(l),
  );
  return {
    q: params.get("q")?.trim() || null,
    type: type && (TYPES as string[]).includes(type) ? (type as ProductType) : null,
    sets: splitCsv(params.get("set")),
    langs,
    minCents: parseEuroToCents(params.get("min")),
    maxCents: parseEuroToCents(params.get("max")),
    conditions: splitCsv(params.get("condition")),
    grades: splitCsv(params.get("grade")),
    inStockOnly: params.get("in_stock") === "1",
    sort: sort && (SORTS as string[]).includes(sort) ? (sort as SortOption) : "newest",
    page: Number.isNaN(pageRaw) || pageRaw < 1 ? 1 : pageRaw,
  };
}

export function stringifyShopFilters(f: ShopFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.type) p.set("type", f.type);
  if (f.sets.length) p.set("set", f.sets.join(","));
  if (f.langs.length) p.set("lang", f.langs.join(","));
  if (f.minCents != null) p.set("min", String(Math.round(f.minCents / 100)));
  if (f.maxCents != null) p.set("max", String(Math.round(f.maxCents / 100)));
  if (f.conditions.length) p.set("condition", f.conditions.join(","));
  if (f.grades.length) p.set("grade", f.grades.join(","));
  if (f.inStockOnly) p.set("in_stock", "1");
  if (f.sort !== "newest") p.set("sort", f.sort);
  if (f.page > 1) p.set("page", String(f.page));
  return p.toString();
}

export const PAGE_SIZE = 24;
