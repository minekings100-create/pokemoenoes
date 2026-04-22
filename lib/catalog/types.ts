export type Era = "wotc" | "sword_shield" | "scarlet_violet" | "japanese_exclusive" | "other";
export type ProductType = "sealed" | "single" | "accessory";
export type Language = "nl" | "en" | "jp" | "de";
export type VariantType = "none" | "condition" | "grade";
export type GradingCompany = "PSA" | "CGC" | "BGS";

export type SetRow = {
  id: string;
  name: string;
  slug: string;
  code: string | null;
  era: Era;
  release_date: string | null;
  image_url: string | null;
  created_at: string;
};

export type ProductRow = {
  id: string;
  name: string;
  slug: string;
  type: ProductType;
  set_id: string | null;
  language: Language;
  description: string | null;
  is_featured: boolean;
  is_preorder: boolean;
  release_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductVariantRow = {
  id: string;
  product_id: string;
  variant_type: VariantType;
  variant_value: string | null;
  price_cents: number;
  compare_at_price_cents: number | null;
  stock: number;
  reserved_stock: number;
  grading_company: GradingCompany | null;
  cert_number: string | null;
  created_at: string;
  updated_at: string;
};

export type ProductImageRow = {
  id: string;
  product_id: string;
  url: string;
  alt: string;
  sort_order: number;
  created_at: string;
};

export type ChaseCardRow = {
  id: string;
  product_id: string;
  card_name: string;
  variant: string | null;
  psa10_price_cents: number;
  image_url: string | null;
  rank: number;
  created_at: string;
  updated_at: string;
};

export type ChaseCardSummary = Pick<
  ChaseCardRow,
  "card_name" | "variant" | "psa10_price_cents" | "rank"
>;

export type ProductWithVariants = ProductRow & {
  set: Pick<SetRow, "id" | "name" | "slug" | "era"> | null;
  variants: ProductVariantRow[];
  images: Pick<ProductImageRow, "url" | "alt" | "sort_order">[];
};

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  type: ProductType;
  language: Language;
  set: Pick<SetRow, "name" | "slug"> | null;
  image_url: string | null;
  image_alt: string | null;
  min_price_cents: number;
  max_price_cents: number;
  min_compare_at_cents: number | null;
  variant_count: number;
  total_stock: number;
  /** Top 3 chase cards for sealed products, sorted by rank asc. Empty for non-sealed. */
  chase_cards_top: ChaseCardSummary[];
};
