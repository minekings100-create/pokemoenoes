import { parse } from "csv-parse/sync";

export type CsvRow = {
  product_name: string;
  slug: string;
  type: string;
  set_slug: string;
  language: string;
  description: string;
  variant_type: string;
  variant_value: string;
  price_cents: string;
  compare_at_price_cents: string;
  stock: string;
  grading_company: string;
  cert_number: string;
};

export type PreparedProduct = {
  slug: string;
  data: Record<string, unknown>;
  variants: Array<Record<string, unknown>>;
  action: "create" | "update";
};

export type ParseResult = {
  rowCount: number;
  toCreate: PreparedProduct[];
  toUpdate: PreparedProduct[];
  errors: Array<{ row: number; field?: string; message: string; slug?: string }>;
};

function humanizeError(message: string, slug?: string): string {
  if (message.includes("slug ontbreekt"))
    return "De kolom 'slug' is leeg. Elk product heeft een unieke slug nodig (bv. 'charizard-ex-obf').";
  if (message.startsWith("type ongeldig")) {
    const given = message.split(": ")[1];
    return `Type "${given}" is niet geldig. Gebruik 'sealed', 'single' of 'accessory'.`;
  }
  if (message === "taal ongeldig")
    return "Taal moet 'nl', 'en', 'jp' of 'de' zijn.";
  if (message.startsWith("set_slug bestaat niet")) {
    const given = message.split(": ")[1];
    return `Set "${given}" bestaat nog niet — voeg de set eerst toe via /admin/sets of laat het veld leeg.`;
  }
  if (message === "price_cents ongeldig")
    return "Prijs (price_cents) moet een positief getal zijn in centen. Voor €29,95 vul je 2995 in.";
  if (message === "stock ongeldig")
    return "Voorraad (stock) moet een getal ≥ 0 zijn.";
  return message + (slug ? ` (rij hoort bij slug "${slug}")` : "");
}

export function parseProductCsv(
  text: string,
  existingSetSlugs: Set<string>,
  existingProductSlugs: Set<string>,
): ParseResult {
  const rows = parse(text, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as CsvRow[];
  const grouped = new Map<string, PreparedProduct>();
  const errors: ParseResult["errors"] = [];

  rows.forEach((row, idx) => {
    const rowNum = idx + 2;
    if (!row.slug) {
      errors.push({ row: rowNum, field: "slug", message: humanizeError("slug ontbreekt") });
      return;
    }
    if (!["sealed", "single", "accessory"].includes(row.type)) {
      errors.push({
        row: rowNum,
        field: "type",
        message: humanizeError(`type ongeldig: ${row.type}`),
        slug: row.slug,
      });
      return;
    }
    if (!["nl", "en", "jp", "de"].includes(row.language)) {
      errors.push({
        row: rowNum,
        field: "language",
        message: humanizeError("taal ongeldig"),
        slug: row.slug,
      });
      return;
    }
    if (row.set_slug && !existingSetSlugs.has(row.set_slug)) {
      errors.push({
        row: rowNum,
        field: "set_slug",
        message: humanizeError(`set_slug bestaat niet: ${row.set_slug}`),
        slug: row.slug,
      });
      return;
    }
    const price = Number.parseInt(row.price_cents, 10);
    if (!Number.isInteger(price) || price <= 0) {
      errors.push({
        row: rowNum,
        field: "price_cents",
        message: humanizeError("price_cents ongeldig"),
        slug: row.slug,
      });
      return;
    }
    const stock = Number.parseInt(row.stock ?? "0", 10);
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push({
        row: rowNum,
        field: "stock",
        message: humanizeError("stock ongeldig"),
        slug: row.slug,
      });
      return;
    }
    const compareAt = row.compare_at_price_cents
      ? Number.parseInt(row.compare_at_price_cents, 10)
      : null;

    let g = grouped.get(row.slug);
    if (!g) {
      g = {
        slug: row.slug,
        action: existingProductSlugs.has(row.slug) ? "update" : "create",
        data: {
          name: row.product_name,
          slug: row.slug,
          type: row.type,
          set_slug: row.set_slug || null,
          language: row.language,
          description: row.description || null,
        },
        variants: [],
      };
      grouped.set(row.slug, g);
    }
    g.variants.push({
      variant_type: row.variant_type,
      variant_value: row.variant_value || null,
      price_cents: price,
      compare_at_price_cents: compareAt,
      stock,
      grading_company: row.grading_company || null,
      cert_number: row.cert_number || null,
    });
  });

  const toCreate = Array.from(grouped.values()).filter((p) => p.action === "create");
  const toUpdate = Array.from(grouped.values()).filter((p) => p.action === "update");

  return { rowCount: rows.length, toCreate, toUpdate, errors };
}
