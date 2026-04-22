-- ============================================================================
-- Fase 1 — Catalog schema
-- Tables: sets, products, product_variants, product_images
-- RLS: public read on active rows, service-role-only writes
-- ============================================================================

-- updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------- sets ----------
create table if not exists public.sets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  code text,
  era text not null check (era in ('wotc', 'sword_shield', 'scarlet_violet', 'japanese_exclusive', 'other')),
  release_date date,
  image_url text,
  created_at timestamptz not null default now()
);
create index if not exists sets_era_idx on public.sets (era);

alter table public.sets enable row level security;
drop policy if exists "sets_public_read" on public.sets;
create policy "sets_public_read" on public.sets
  for select using (true);

-- ---------- products ----------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  type text not null check (type in ('sealed', 'single', 'accessory')),
  set_id uuid references public.sets(id) on delete restrict,
  language text not null check (language in ('nl', 'en', 'jp', 'de')),
  description text,
  is_featured boolean not null default false,
  is_preorder boolean not null default false,
  release_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_set_id_idx on public.products (set_id);
create index if not exists products_active_idx on public.products (is_active);
create index if not exists products_featured_idx on public.products (is_featured) where is_featured;
create index if not exists products_type_idx on public.products (type);
create index if not exists products_created_at_idx on public.products (created_at desc);
create index if not exists products_search_idx on public.products
  using gin (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '')));

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;
drop policy if exists "products_public_read_active" on public.products;
create policy "products_public_read_active" on public.products
  for select using (is_active = true);

-- ---------- product_variants ----------
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_type text not null check (variant_type in ('none', 'condition', 'grade')),
  variant_value text,
  price_cents integer not null check (price_cents > 0),
  compare_at_price_cents integer check (compare_at_price_cents is null or compare_at_price_cents >= price_cents),
  stock integer not null default 0 check (stock >= 0),
  reserved_stock integer not null default 0 check (reserved_stock >= 0 and reserved_stock <= stock),
  grading_company text check (grading_company is null or grading_company in ('PSA', 'CGC', 'BGS')),
  cert_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists product_variants_product_id_idx on public.product_variants (product_id);
create index if not exists product_variants_product_type_idx on public.product_variants (product_id, variant_type);

drop trigger if exists product_variants_set_updated_at on public.product_variants;
create trigger product_variants_set_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

alter table public.product_variants enable row level security;
drop policy if exists "product_variants_public_read_active" on public.product_variants;
create policy "product_variants_public_read_active" on public.product_variants
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active = true
    )
  );

-- ---------- product_images ----------
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_sort_idx on public.product_images (product_id, sort_order);

alter table public.product_images enable row level security;
drop policy if exists "product_images_public_read_active" on public.product_images;
create policy "product_images_public_read_active" on public.product_images
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active = true
    )
  );
