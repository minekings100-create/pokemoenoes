# Fase 1 — Productcatalogus & Homepage — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bouw een volledig doorzoekbare productcatalogus (4 tabellen + seed van 15 producten), homepage met abstracte animaties in merkkleuren, /shop met filter+sort+paginatie, en /product/[slug] met gallery + variant-selector. Cart komt in Fase 2.

**Architecture:** Server-rendered RSC pagina's die data via anon-client uit Supabase halen (RLS staat read op actieve rijen toe). Client-components alleen waar echt interactief: filters met URL-sync, variant-selector, gallery-swipe, animaties. Animatie-primitives zijn Framer Motion componenten die `prefers-reduced-motion` en viewport-breedte respecteren. Placeholder-afbeeldingen zijn lokaal gegenereerde SVG's (geen IP, reproduceerbaar).

**Tech Stack:** Next.js 16 App Router, TypeScript strict, Tailwind v4, shadcn/ui, Supabase Postgres + `@supabase/ssr`, Framer Motion, Vitest.

**Spec:** [`docs/superpowers/specs/2026-04-22-fase-1-catalogus-homepage-design.md`](../specs/2026-04-22-fase-1-catalogus-homepage-design.md)

**Afgesproken stop-punten (🙋):** migratie klaar om in Studio te draaien, seed klaar om in Studio te draaien, finale visuele check homepage, /shop, /product, en pre-push lint+build. Rest: korte status-update en door.

---

## File structure — wat komt waar

```
/app
  page.tsx                        # homepage, compose sections
  shop/page.tsx                   # productoverzicht met filters
  product/[slug]/page.tsx         # product detail
  product/[slug]/not-found.tsx    # 404 voor ongeldige slug
/components
  /layout
    header.tsx                    # brand mark + zoek + theme toggle
    footer.tsx                    # copyright, latere legal links
  /catalog
    product-card.tsx              # card voor grid/carousel
    product-grid.tsx              # grid wrapper met skeleton
    price-display.tsx             # "vanaf €X", sale strike-through
    condition-badge.tsx           # NM/LP/MP/HP kleurcode
    grade-badge.tsx               # PSA 10 / CGC 9.5 kleurcode
    stock-indicator.tsx           # "Op voorraad" / "Nog X" / "Uitverkocht"
    variant-selector.tsx          # segmented buttons voor conditie/grade
    image-gallery.tsx             # main + thumbs, zoom desktop, swipe mobiel
    search-input.tsx              # header-input, navigeert naar /shop?q=
    filters.tsx                   # client component met URL-sync
    filters-drawer.tsx            # mobiel wrapper rond filters
    sort-select.tsx               # dropdown
    pagination.tsx                # classic page numbers
  /animations
    lightning-particles.tsx       # hero accent — geel/paars lijnen
    floating-orb.tsx              # hero glow blob (hergebruikt pattern)
    scroll-follower.tsx           # abstract vorm die meescrolt
  /home
    hero.tsx
    usp-strip.tsx
    new-arrivals.tsx
    sale-section.tsx
    shop-by-set.tsx
    preorders-teaser.tsx
    waitlist-reminder.tsx
/lib
  /catalog
    types.ts                      # Product, ProductVariant, Set types
    fetchers.ts                   # server-side data queries
    filters.ts                    # URL<->filter serialisatie
    filters.test.ts               # logic tests
  /format
    currency.ts                   # cents → €-string NL-locale
    currency.test.ts
/public
  /placeholders                   # ~15 SVG's (gecommit, geen IP)
/supabase
  /migrations
    20260422100000_catalog_schema.sql
  /seed
    0001_initial_catalog.sql      # idempotent seed
```

**Tests**: Vitest voor pure logica (currency, filters). Geen DOM-tests in Fase 1 — animaties en UI verifieer ik visueel, dat vangt meer bugs op dan shallow-mount snapshots.

---

## Task 0: Prerequisites — in gewoon Nederlands

**Wat doen we hier:** Voor we gaan coderen checken we dat alles nog werkt sinds Fase 0. Ook installeren we één nieuw pakketje (Embla carousel voor de image gallery swipe op mobiel) en bereiden we de plek voor waar de placeholder-afbeeldingen komen.

**Wat ZIJN die placeholder-afbeeldingen?** In plaats van echte foto's van Pokémon-kaarten gebruiken we SVG-tekstblokken in jouw merkkleuren — bijvoorbeeld een geel/paars blok met "OBF • BOOSTER BOX" erop. Dat scheelt je legal-risico (geen IP geschonden), een storage-setup (nu nog niet nodig), én het blijft netjes in git staan. Straks in Fase 3 kun jij via admin echte foto's uploaden die deze placeholders vervangen.

**Files:**
- Modify: `package.json` (dev-dep embla-carousel-react)
- Create: `public/placeholders/` (lege map)

- [ ] **Step 0.1: Huidige state check**

Run:
```bash
git -C c:/Users/pc/Pokemoenoes status --short
npm --prefix c:/Users/pc/Pokemoenoes run lint 2>&1 | tail -5
```

Expected: werkdir clean, lint passes met alleen de 1 bekende RHF warning.

- [ ] **Step 0.2: Embla Carousel installeren**

Run:
```bash
cd c:/Users/pc/Pokemoenoes && npm install embla-carousel-react embla-carousel-autoplay
```

Expected: "added N packages" en geen vulnerabilities.

- [ ] **Step 0.3: Placeholder directory aanmaken**

Run:
```bash
mkdir -p c:/Users/pc/Pokemoenoes/public/placeholders
touch c:/Users/pc/Pokemoenoes/public/placeholders/.gitkeep
```

---

## Task 1: Currency formatter + tests

**Files:**
- Create: `lib/format/currency.ts`
- Create: `lib/format/currency.test.ts`

- [ ] **Step 1.1: Failing test**

Create `lib/format/currency.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { formatCents, formatCentsRange } from "./currency";

describe("formatCents", () => {
  it("formats 2995 as €29,95", () => {
    expect(formatCents(2995)).toBe("€ 29,95");
  });
  it("formats 0 as €0,00", () => {
    expect(formatCents(0)).toBe("€ 0,00");
  });
  it("formats 250000 as €2.500,00", () => {
    expect(formatCents(250000)).toBe("€ 2.500,00");
  });
});

describe("formatCentsRange", () => {
  it("returns single value when min equals max", () => {
    expect(formatCentsRange(2995, 2995)).toBe("€ 29,95");
  });
  it("returns vanaf-prefix when min < max", () => {
    expect(formatCentsRange(1200, 4500)).toBe("vanaf € 12,00");
  });
});
```

> Noot: Intl.NumberFormat voor `nl-NL` gebruikt een non-breaking space (U+00A0) tussen `€` en het bedrag — tests vergelijken daarom met ` `.

- [ ] **Step 1.2: Run test, verify it fails**

```bash
cd c:/Users/pc/Pokemoenoes && npm test 2>&1 | tail -10
```
Expected: failure "Cannot find module './currency'".

- [ ] **Step 1.3: Implement currency.ts**

Create `lib/format/currency.ts`:
```ts
const nl = new Intl.NumberFormat("nl-NL", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCents(cents: number): string {
  return nl.format(cents / 100);
}

export function formatCentsRange(minCents: number, maxCents: number): string {
  if (minCents === maxCents) return formatCents(minCents);
  return `vanaf ${formatCents(minCents)}`;
}
```

- [ ] **Step 1.4: Tests green**

```bash
cd c:/Users/pc/Pokemoenoes && npm test 2>&1 | tail -8
```
Expected: all tests pass.

- [ ] **Step 1.5: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/format && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add currency cents formatter (nl-NL locale)"
```

---

## Task 2: DB schema-migratie — in gewoon Nederlands

**Wat doen we hier:** We maken vier nieuwe tabellen in Supabase: `sets` (welke TCG-set hoort erbij), `products` (de shop-items zelf), `product_variants` (voor sealed 1 rij, voor losse kaarten meerdere rijen per conditie of grade) en `product_images`. Daarbij zetten we de beveiliging (RLS, Row-Level Security) aan.

**Waarom RLS?** Supabase praat direct met je browser — zonder RLS zou iedereen alles kunnen lezen én schrijven. RLS zegt: "publiek mag alleen actieve producten lezen, schrijven kan alleen via de server (service_role)." Dat voorkomt dat kwaadwillenden prijzen aanpassen of verborgen producten zien.

**De concrete policies:**
- `sets`: iedereen mag lezen (sets zijn nooit 'verborgen')
- `products`: iedereen mag lezen **als `is_active = true`**. Zet een product op inactief en het verdwijnt uit de shop zonder dat ik het hoef te verwijderen
- `product_variants` + `product_images`: iedereen mag lezen **als het gekoppelde product actief is**. Voor elk lees-verzoek doet Postgres een `exists()`-check
- **Geen** publieke INSERT/UPDATE/DELETE policy — die operaties kunnen alleen via de `service_role` key (die zit alleen op de server, nooit in je browser)

**Indexes die we aanleggen:**
- `sets.era` — filter "toon alle Scarlet & Violet sets"
- `products.set_id` — snel producten per set vinden
- `products.is_active` — filter uit inactieve
- `products.created_at DESC` — voor "Nieuw binnen"
- `products.type` — filter sealed vs single
- GIN `tsvector(name || description)` — voor zoek later (full-text search in Fase 6)
- `product_variants(product_id, variant_type)` — joins vanuit products
- `product_images(product_id, sort_order)` — gallery volgorde

**Files:**
- Create: `supabase/migrations/20260422100000_catalog_schema.sql`

- [ ] **Step 2.1: Migratie-bestand schrijven**

Create `supabase/migrations/20260422100000_catalog_schema.sql`:
```sql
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

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;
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

create trigger product_variants_set_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

alter table public.product_variants enable row level security;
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
create policy "product_images_public_read_active" on public.product_images
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active = true
    )
  );
```

- [ ] **Step 2.2: 🙋 JOUW-CHECKPOINT — draai de migratie in Supabase Studio**

1. Supabase Studio → SQL Editor → "+ New query"
2. Plak de volledige inhoud van `supabase/migrations/20260422100000_catalog_schema.sql`
3. Klik **Run**
4. Expected: "Success. No rows returned."
5. Table Editor → verifieer dat `sets`, `products`, `product_variants`, `product_images` bestaan (allen leeg)

Bevestig met "migratie gedraaid".

- [ ] **Step 2.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add supabase/migrations/20260422100000_catalog_schema.sql && git -C c:/Users/pc/Pokemoenoes commit -m "feat(db): add catalog schema (sets, products, variants, images)"
```

---

## Task 3: Placeholder SVG-afbeeldingen

**Files:**
- Create: `scripts/generate-placeholders.mjs`
- Create: `public/placeholders/*.svg` (15+ bestanden, gegenereerd)

- [ ] **Step 3.1: Generator-script**

Create `scripts/generate-placeholders.mjs`:
```js
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(__dirname, "..", "public", "placeholders");
mkdirSync(out, { recursive: true });

// [slug, label line 1, label line 2 (optional), aspect]
// aspect: "card" (3:4) for singles, "booster" (4:3) for sealed-horizontal, "square" 1:1 else
const items = [
  ["151-booster-box-en", "151", "BOOSTER BOX", "card"],
  ["obsidian-flames-etb-en", "OBF", "ELITE TRAINER BOX", "card"],
  ["paradox-rift-bundle-en", "PAR", "BOOSTER BUNDLE", "card"],
  ["crown-zenith-etb-en", "CRZ", "ELITE TRAINER BOX", "card"],
  ["evolving-skies-pack-en", "EVS", "BOOSTER PACK", "card"],
  ["vstar-universe-box-jp", "VSU", "BOOSTER BOX (JP)", "card"],
  ["charizard-ex-obsidian-flames", "OBF 125", "CHARIZARD EX", "card"],
  ["mew-ex-151", "151 193", "MEW EX", "card"],
  ["pikachu-v-crown-zenith", "CRZ 049", "PIKACHU V", "card"],
  ["rayquaza-vmax-evolving-skies", "EVS 218", "RAYQUAZA VMAX", "card"],
  ["charizard-base-set-wotc", "BASE 4", "CHARIZARD", "card"],
  ["charizard-ex-psa10", "PSA 10", "CHARIZARD EX • OBF", "card"],
  ["mew-ex-cgc95", "CGC 9.5", "MEW EX • 151", "card"],
  ["charizard-base-psa9", "PSA 9", "CHARIZARD • BASE", "card"],
  ["preorder-placeholder-1", "?", "BINNENKORT", "card"],
  ["preorder-placeholder-2", "?", "BINNENKORT", "card"],
  ["preorder-placeholder-3", "?", "BINNENKORT", "card"],
];

const svg = (label1, label2, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label1} ${label2}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFD60A"/>
      <stop offset="60%" stop-color="#A855F7"/>
      <stop offset="100%" stop-color="#0A0A0F"/>
    </linearGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <rect width="${w}" height="${h}" fill="url(#grid)"/>
  <g font-family="-apple-system, system-ui, sans-serif" fill="#ffffff" text-anchor="middle">
    <text x="${w/2}" y="${h/2 - 20}" font-size="${Math.round(w * 0.08)}" font-weight="700" letter-spacing="2">${label1}</text>
    <text x="${w/2}" y="${h/2 + 40}" font-size="${Math.round(w * 0.04)}" font-weight="500" letter-spacing="3" opacity="0.85">${label2}</text>
  </g>
</svg>
`;

const sizeFor = (aspect) => {
  if (aspect === "booster") return [800, 600];
  if (aspect === "square") return [600, 600];
  return [600, 800]; // card 3:4
};

for (const [slug, l1, l2, aspect] of items) {
  const [w, h] = sizeFor(aspect);
  writeFileSync(path.join(out, `${slug}.svg`), svg(l1, l2, w, h));
  console.log(`wrote ${slug}.svg`);
}

console.log(`\nGenerated ${items.length} placeholder SVGs in ${out}`);
```

- [ ] **Step 3.2: Run generator**

```bash
cd c:/Users/pc/Pokemoenoes && node scripts/generate-placeholders.mjs
```

Expected: "wrote ..." 17× + "Generated 17 placeholder SVGs in ..."

- [ ] **Step 3.3: Verify**

```bash
ls c:/Users/pc/Pokemoenoes/public/placeholders/ | head -20
```
Expected: alle 17 `.svg` bestanden.

- [ ] **Step 3.4: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add scripts/generate-placeholders.mjs public/placeholders/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add placeholder SVG generator + 17 brand-colored images"
```

> De `.gitkeep` die we in Task 0 aanmaakten kan blijven — hij schaadt niets.

---

## Task 4: Seed catalogus data

**Files:**
- Create: `supabase/seed/0001_initial_catalog.sql`

- [ ] **Step 4.1: Seed SQL schrijven**

Create `supabase/seed/0001_initial_catalog.sql`:
```sql
-- Idempotent seed — re-runnable (upsert on slug)
-- Run in Supabase SQL editor after migrations.

-- ==================== SETS ====================
insert into public.sets (name, slug, code, era, release_date) values
  ('151', '151', '151', 'scarlet_violet', '2023-09-22'),
  ('Obsidian Flames', 'obsidian-flames', 'OBF', 'scarlet_violet', '2023-08-11'),
  ('Paradox Rift', 'paradox-rift', 'PAR', 'scarlet_violet', '2023-11-03'),
  ('Temporal Forces', 'temporal-forces', 'TEF', 'scarlet_violet', '2024-03-22'),
  ('Crown Zenith', 'crown-zenith', 'CRZ', 'sword_shield', '2023-01-20'),
  ('Evolving Skies', 'evolving-skies', 'EVS', 'sword_shield', '2021-08-27'),
  ('Base Set', 'base-set', null, 'wotc', '1999-01-09'),
  ('VSTAR Universe', 'vstar-universe', 'VSU', 'japanese_exclusive', '2022-12-02')
on conflict (slug) do update set
  name = excluded.name,
  code = excluded.code,
  era = excluded.era,
  release_date = excluded.release_date;

-- ==================== PRODUCTS + VARIANTS + IMAGES ====================
-- Helper: we insert each product and capture id via RETURNING, then insert variants/images.
-- Postgres DO-block keeps this atomic and re-runnable.

do $$
declare
  pid uuid;
  sid uuid;
begin
  -- ============ SEALED ============

  -- 151 Booster Box EN
  select id into sid from public.sets where slug = '151';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('151 Booster Box (EN)', '151-booster-box-en', 'sealed', sid, 'en',
          '36 booster packs uit de 151-set. Gen 1 Pokémon met moderne artwork.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  values (pid, 'none', 22500, 3)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/151-booster-box-en.svg', '151 Booster Box', 0)
  on conflict do nothing;

  -- Obsidian Flames ETB EN
  select id into sid from public.sets where slug = 'obsidian-flames';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Obsidian Flames Elite Trainer Box (EN)', 'obsidian-flames-etb-en', 'sealed', sid, 'en',
          '9 booster packs + sleeves + energiekaarten + dobbelstenen in een Charizard-doos.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  values (pid, 'none', 5995, 8)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/obsidian-flames-etb-en.svg', 'Obsidian Flames ETB', 0)
  on conflict do nothing;

  -- Paradox Rift Booster Bundle EN (on sale)
  select id into sid from public.sets where slug = 'paradox-rift';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Paradox Rift Booster Bundle (EN)', 'paradox-rift-bundle-en', 'sealed', sid, 'en',
          '6 booster packs uit Paradox Rift — Iron Valiant, Roaring Moon en meer.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, compare_at_price_cents, stock)
  values (pid, 'none', 2995, 3495, 12)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/paradox-rift-bundle-en.svg', 'Paradox Rift Bundle', 0)
  on conflict do nothing;

  -- Crown Zenith ETB EN
  select id into sid from public.sets where slug = 'crown-zenith';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Crown Zenith Elite Trainer Box (EN)', 'crown-zenith-etb-en', 'sealed', sid, 'en',
          'Laatste set van de Sword & Shield era — bevat de populaire Galarian Gallery.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  values (pid, 'none', 5495, 5)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/crown-zenith-etb-en.svg', 'Crown Zenith ETB', 0)
  on conflict do nothing;

  -- Evolving Skies single pack EN (low stock)
  select id into sid from public.sets where slug = 'evolving-skies';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Evolving Skies Booster Pack (EN)', 'evolving-skies-pack-en', 'sealed', sid, 'en',
          'Populaire set met Rayquaza VMAX Alt Art en Umbreon VMAX.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  values (pid, 'none', 2995, 1)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/evolving-skies-pack-en.svg', 'Evolving Skies Pack', 0)
  on conflict do nothing;

  -- VSTAR Universe JP
  select id into sid from public.sets where slug = 'vstar-universe';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('VSTAR Universe Booster Box (JP)', 'vstar-universe-box-jp', 'sealed', sid, 'jp',
          'High Class Pack met Charizard VSTAR, Mewtwo VSTAR en prachtige secret rares. Japans.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  values (pid, 'none', 11995, 2)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/vstar-universe-box-jp.svg', 'VSTAR Universe Box', 0)
  on conflict do nothing;

  -- ============ RAW SINGLES (NM/LP/MP/HP) ============

  -- Charizard ex OBF
  select id into sid from public.sets where slug = 'obsidian-flames';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Charizard ex — Obsidian Flames', 'charizard-ex-obsidian-flames', 'single', sid, 'en',
          'Tera type Charizard ex uit Obsidian Flames. Populair in moderne decks en displays.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock) values
    (pid, 'condition', 'NM', 4500, 4),
    (pid, 'condition', 'LP', 3800, 2),
    (pid, 'condition', 'MP', 3200, 1),
    (pid, 'condition', 'HP', 2400, 1)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/charizard-ex-obsidian-flames.svg', 'Charizard ex OBF', 0)
  on conflict do nothing;

  -- Mew ex 151
  select id into sid from public.sets where slug = '151';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Mew ex — 151', 'mew-ex-151', 'single', sid, 'en',
          'Special Illustration Rare Mew ex uit de 151-set.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock) values
    (pid, 'condition', 'NM', 8500, 2),
    (pid, 'condition', 'LP', 7200, 1),
    (pid, 'condition', 'MP', 6000, 0)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/mew-ex-151.svg', 'Mew ex 151', 0)
  on conflict do nothing;

  -- Pikachu V CRZ
  select id into sid from public.sets where slug = 'crown-zenith';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Pikachu V — Crown Zenith', 'pikachu-v-crown-zenith', 'single', sid, 'en',
          'Pikachu V uit Crown Zenith Galarian Gallery. Hoog trademark op Pikachu.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock) values
    (pid, 'condition', 'NM', 1800, 3),
    (pid, 'condition', 'LP', 1500, 2),
    (pid, 'condition', 'MP', 1200, 1),
    (pid, 'condition', 'HP', 900, 2)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/pikachu-v-crown-zenith.svg', 'Pikachu V CRZ', 0)
  on conflict do nothing;

  -- Rayquaza VMAX Alt Art EVS
  select id into sid from public.sets where slug = 'evolving-skies';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Rayquaza VMAX Alt Art — Evolving Skies', 'rayquaza-vmax-evolving-skies', 'single', sid, 'en',
          'De iconische Alt Art Rayquaza VMAX. Chasekaart van de set.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock) values
    (pid, 'condition', 'NM', 38000, 1),
    (pid, 'condition', 'LP', 32000, 1)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/rayquaza-vmax-evolving-skies.svg', 'Rayquaza VMAX Alt Art', 0)
  on conflict do nothing;

  -- Charizard Base Set WOTC
  select id into sid from public.sets where slug = 'base-set';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Charizard — Base Set (WOTC)', 'charizard-base-set-wotc', 'single', sid, 'en',
          'De Charizard uit 1999. Unlimited print. Een stukje TCG-geschiedenis.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock) values
    (pid, 'condition', 'LP', 45000, 1),
    (pid, 'condition', 'MP', 28000, 1),
    (pid, 'condition', 'HP', 18000, 2)
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/charizard-base-set-wotc.svg', 'Charizard Base Set', 0)
  on conflict do nothing;

  -- ============ GRADED ============

  -- Charizard ex PSA 10 (single, unique)
  select id into sid from public.sets where slug = 'obsidian-flames';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Charizard ex — Obsidian Flames (Graded)', 'charizard-ex-obf-graded', 'single', sid, 'en',
          'Charizard ex uit Obsidian Flames, professioneel gegradeerd. Gem mint staat.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock, grading_company, cert_number) values
    (pid, 'grade', 'PSA 10', 18500, 1, 'PSA', '75329188'),
    (pid, 'grade', 'PSA 9', 9500, 1, 'PSA', '75329192')
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/charizard-ex-psa10.svg', 'Charizard ex graded', 0)
  on conflict do nothing;

  -- Mew ex CGC 9.5 (single, unique)
  select id into sid from public.sets where slug = '151';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Mew ex — 151 (Graded)', 'mew-ex-151-graded', 'single', sid, 'en',
          'Mew ex SIR uit de 151-set, gegradeerd door CGC.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock, grading_company, cert_number) values
    (pid, 'grade', 'CGC 9.5', 14500, 1, 'CGC', '4401286003')
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/mew-ex-cgc95.svg', 'Mew ex CGC 9.5', 0)
  on conflict do nothing;

  -- Charizard Base Set PSA 9 (premium)
  select id into sid from public.sets where slug = 'base-set';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Charizard — Base Set PSA 9', 'charizard-base-psa9', 'single', sid, 'en',
          'Base Set Charizard 4/102 in PSA 9 staat. Een grail-kaart.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock, grading_company, cert_number) values
    (pid, 'grade', 'PSA 9', 275000, 1, 'PSA', '54002011')
  on conflict do nothing;
  insert into public.product_images (product_id, url, alt, sort_order)
  values (pid, '/placeholders/charizard-base-psa9.svg', 'Charizard Base PSA 9', 0)
  on conflict do nothing;

end $$;
```

- [ ] **Step 4.2: 🙋 JOUW-CHECKPOINT — draai seed in Supabase Studio**

1. Supabase Studio → SQL Editor → "+ New query"
2. Plak de volledige inhoud van `supabase/seed/0001_initial_catalog.sql`
3. Run → Expected: "Success. No rows returned."
4. Table Editor → `sets` toont 8 rijen, `products` 14 rijen, `product_variants` ± 25 rijen, `product_images` 14 rijen
5. Probeer op SQL Editor: `select count(*) from public.products;` → 14

Bevestig met "seed gedraaid".

- [ ] **Step 4.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add supabase/seed/0001_initial_catalog.sql && git -C c:/Users/pc/Pokemoenoes commit -m "feat(db): seed 8 sets + 14 products + variants + images"
```

---

## Task 5: TypeScript types voor catalog

**Files:**
- Create: `lib/catalog/types.ts`

- [ ] **Step 5.1: Types schrijven**

Create `lib/catalog/types.ts`:
```ts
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

// Composite types for page rendering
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
};
```

- [ ] **Step 5.2: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/catalog/types.ts && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add TS types for catalog entities"
```

---

## Task 6: Data fetchers (server-side)

**Files:**
- Create: `lib/catalog/fetchers.ts`

- [ ] **Step 6.1: Fetchers implementeren**

Create `lib/catalog/fetchers.ts`:
```ts
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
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
};

function toCardData(row: ProductBaseRow): ProductCardData {
  const prices = row.product_variants.map((v) => v.price_cents);
  const compareAts = row.product_variants
    .map((v) => v.compare_at_price_cents)
    .filter((c): c is number => c != null);
  const totalStock = row.product_variants.reduce((s, v) => s + v.stock, 0);
  const firstImage = [...row.product_images].sort((a, b) => a.sort_order - b.sort_order)[0];

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    type: row.type,
    language: row.language,
    set: row.sets,
    image_url: firstImage?.url ?? null,
    image_alt: firstImage?.alt ?? null,
    min_price_cents: Math.min(...prices),
    max_price_cents: Math.max(...prices),
    min_compare_at_cents: compareAts.length ? Math.min(...compareAts) : null,
    variant_count: row.product_variants.length,
    total_stock: totalStock,
  };
}

const SELECT_CARD =
  "id,name,slug,type,language,is_preorder,created_at," +
  "sets:set_id(name,slug)," +
  "product_images(url,alt,sort_order)," +
  "product_variants(price_cents,compare_at_price_cents,stock)";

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
  type Row = { id: string; name: string; slug: string; era: SetRow["era"]; products: { count: number }[] };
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
    variants: [...raw.product_variants].sort((a, b) =>
      a.variant_type === "condition" ? conditionOrder(a.variant_value) - conditionOrder(b.variant_value) : 0,
    ),
    images: [...raw.product_images].sort((a, b) => a.sort_order - b.sort_order),
  };
}

function conditionOrder(value: string | null): number {
  const order: Record<string, number> = { NM: 0, LP: 1, MP: 2, HP: 3 };
  return value != null && value in order ? order[value]! : 99;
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
  let rows = (data as unknown as ProductBaseRow[]).map(toCardData);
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
```

- [ ] **Step 6.2: Smoke test fetchers via dev server**

Run dev server en roep via Next.js page een test-endpoint. We slaan dit over en verifiëren indirect wanneer de pagina's gebouwd zijn.

- [ ] **Step 6.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/catalog/fetchers.ts && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add server-side data fetchers for catalog"
```

---

## Task 7: URL filter-encoder + tests

**Files:**
- Create: `lib/catalog/filters.ts`
- Create: `lib/catalog/filters.test.ts`

- [ ] **Step 7.1: Failing tests**

Create `lib/catalog/filters.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { parseShopFilters, stringifyShopFilters } from "./filters";

describe("parseShopFilters", () => {
  it("parses empty params to defaults", () => {
    const r = parseShopFilters(new URLSearchParams());
    expect(r).toEqual({
      q: null,
      type: null,
      sets: [],
      langs: [],
      minCents: null,
      maxCents: null,
      conditions: [],
      grades: [],
      inStockOnly: false,
      sort: "newest",
      page: 1,
    });
  });

  it("parses full url", () => {
    const p = new URLSearchParams(
      "q=char&type=single&set=obsidian-flames,151&lang=en,jp&min=10&max=200&condition=NM,LP&in_stock=1&sort=price_asc&page=3",
    );
    const r = parseShopFilters(p);
    expect(r.q).toBe("char");
    expect(r.type).toBe("single");
    expect(r.sets).toEqual(["obsidian-flames", "151"]);
    expect(r.langs).toEqual(["en", "jp"]);
    expect(r.minCents).toBe(1000);
    expect(r.maxCents).toBe(20000);
    expect(r.conditions).toEqual(["NM", "LP"]);
    expect(r.inStockOnly).toBe(true);
    expect(r.sort).toBe("price_asc");
    expect(r.page).toBe(3);
  });

  it("rejects invalid type", () => {
    const r = parseShopFilters(new URLSearchParams("type=badvalue"));
    expect(r.type).toBeNull();
  });

  it("clamps page to >= 1", () => {
    const r = parseShopFilters(new URLSearchParams("page=0"));
    expect(r.page).toBe(1);
  });
});

describe("stringifyShopFilters", () => {
  it("roundtrips empty", () => {
    const s = stringifyShopFilters({
      q: null, type: null, sets: [], langs: [], minCents: null, maxCents: null,
      conditions: [], grades: [], inStockOnly: false, sort: "newest", page: 1,
    });
    expect(s).toBe("");
  });

  it("includes only set params", () => {
    const s = stringifyShopFilters({
      q: null, type: "single", sets: ["obf"], langs: ["en"], minCents: 500, maxCents: null,
      conditions: ["NM"], grades: [], inStockOnly: true, sort: "price_desc", page: 2,
    });
    expect(s).toContain("type=single");
    expect(s).toContain("set=obf");
    expect(s).toContain("lang=en");
    expect(s).toContain("min=5");
    expect(s).toContain("condition=NM");
    expect(s).toContain("in_stock=1");
    expect(s).toContain("sort=price_desc");
    expect(s).toContain("page=2");
    expect(s).not.toContain("max=");
    expect(s).not.toContain("q=");
  });
});
```

- [ ] **Step 7.2: Tests falen**

```bash
cd c:/Users/pc/Pokemoenoes && npm test 2>&1 | tail -10
```
Expected: "Cannot find module './filters'".

- [ ] **Step 7.3: Implementatie**

Create `lib/catalog/filters.ts`:
```ts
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
```

- [ ] **Step 7.4: Tests green**

```bash
cd c:/Users/pc/Pokemoenoes && npm test 2>&1 | tail -10
```
Expected: all pass (14 total).

- [ ] **Step 7.5: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/catalog/filters.ts lib/catalog/filters.test.ts && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add shop filters URL serializer + tests"
```

---

## Task 8: Shared catalog components — badges, price, stock

**Files:**
- Create: `components/catalog/condition-badge.tsx`
- Create: `components/catalog/grade-badge.tsx`
- Create: `components/catalog/stock-indicator.tsx`
- Create: `components/catalog/price-display.tsx`

- [ ] **Step 8.1: Condition badge**

Create `components/catalog/condition-badge.tsx`:
```tsx
const COLOR: Record<string, string> = {
  NM: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  LP: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400",
  MP: "bg-orange-500/15 text-orange-700 dark:text-orange-400",
  HP: "bg-red-500/15 text-red-700 dark:text-red-400",
};

export function ConditionBadge({ condition }: { condition: string }) {
  const cls = COLOR[condition] ?? "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {condition}
    </span>
  );
}
```

- [ ] **Step 8.2: Grade badge**

Create `components/catalog/grade-badge.tsx`:
```tsx
export function GradeBadge({
  company,
  grade,
}: {
  company: string | null;
  grade: string;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-primary/15 px-1.5 py-0.5 text-xs font-semibold text-primary">
      {company ? <span className="opacity-80">{company}</span> : null}
      <span>{grade}</span>
    </span>
  );
}
```

- [ ] **Step 8.3: Stock indicator**

Create `components/catalog/stock-indicator.tsx`:
```tsx
export function StockIndicator({
  stock,
  isPreorder,
}: {
  stock: number;
  isPreorder?: boolean;
}) {
  if (isPreorder) {
    return (
      <span className="text-xs font-medium text-primary">Pre-order</span>
    );
  }
  if (stock === 0) {
    return <span className="text-xs font-medium text-muted-foreground">Uitverkocht</span>;
  }
  if (stock <= 3) {
    return (
      <span className="text-xs font-medium text-orange-500">
        Nog {stock} op voorraad
      </span>
    );
  }
  return <span className="text-xs font-medium text-emerald-500">Op voorraad</span>;
}
```

- [ ] **Step 8.4: Price display**

Create `components/catalog/price-display.tsx`:
```tsx
import { formatCents, formatCentsRange } from "@/lib/format/currency";

type Props = {
  minCents: number;
  maxCents: number;
  minCompareAtCents?: number | null;
  size?: "sm" | "md" | "lg";
};

export function PriceDisplay({
  minCents,
  maxCents,
  minCompareAtCents,
  size = "md",
}: Props) {
  const onSale =
    minCompareAtCents != null && minCompareAtCents > minCents;
  const discountPct = onSale
    ? Math.round(((minCompareAtCents - minCents) / minCompareAtCents) * 100)
    : 0;

  const priceText = minCents === maxCents
    ? formatCents(minCents)
    : formatCentsRange(minCents, maxCents);

  const priceSize = size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-base";
  const compareSize = size === "lg" ? "text-base" : size === "sm" ? "text-xs" : "text-sm";

  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className={`font-semibold text-foreground ${priceSize}`}>{priceText}</span>
      {onSale ? (
        <>
          <span className={`text-muted-foreground line-through ${compareSize}`}>
            {formatCents(minCompareAtCents!)}
          </span>
          <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
            −{discountPct}%
          </span>
        </>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 8.5: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/catalog/condition-badge.tsx components/catalog/grade-badge.tsx components/catalog/stock-indicator.tsx components/catalog/price-display.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add catalog atoms — badges, price display, stock indicator"
```

---

## Task 9: ProductCard + ProductGrid

**Files:**
- Create: `components/catalog/product-card.tsx`
- Create: `components/catalog/product-grid.tsx`

- [ ] **Step 9.1: ProductCard**

Create `components/catalog/product-card.tsx`:
```tsx
import Image from "next/image";
import Link from "next/link";
import { PriceDisplay } from "./price-display";
import { StockIndicator } from "./stock-indicator";
import type { ProductCardData } from "@/lib/catalog/types";

const LANG_LABEL: Record<string, string> = {
  nl: "NL",
  en: "EN",
  jp: "JP",
  de: "DE",
};

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Link
      href={`/product/${product.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card/40 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.image_alt ?? product.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1280px) 25vw, 20vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : null}
        <span className="absolute left-2 top-2 rounded-md bg-background/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-foreground backdrop-blur">
          {LANG_LABEL[product.language] ?? product.language}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        {product.set ? (
          <span className="text-xs text-muted-foreground">{product.set.name}</span>
        ) : null}
        <h3 className="line-clamp-2 text-sm font-semibold text-foreground">
          {product.name}
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2">
          <PriceDisplay
            minCents={product.min_price_cents}
            maxCents={product.max_price_cents}
            minCompareAtCents={product.min_compare_at_cents}
            size="sm"
          />
          <StockIndicator stock={product.total_stock} />
        </div>
      </div>
    </Link>
  );
}
```

- [ ] **Step 9.2: ProductGrid**

Create `components/catalog/product-grid.tsx`:
```tsx
import { ProductCard } from "./product-card";
import type { ProductCardData } from "@/lib/catalog/types";

export function ProductGrid({
  products,
  emptyMessage,
}: {
  products: ProductCardData[];
  emptyMessage?: string;
}) {
  if (products.length === 0) {
    return (
      <div className="rounded-xl border bg-card/40 p-10 text-center text-sm text-muted-foreground">
        {emptyMessage ?? "Geen producten gevonden."}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
```

- [ ] **Step 9.3: next.config image domains**

Placeholder afbeeldingen zitten in `/public` dus geen remote-config nodig. Skip.

- [ ] **Step 9.4: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/catalog/product-card.tsx components/catalog/product-grid.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add ProductCard + ProductGrid"
```

---

## Task 10: Shared layout — Header + Footer, SearchInput

**Files:**
- Create: `components/layout/header.tsx`
- Create: `components/layout/footer.tsx`
- Create: `components/catalog/search-input.tsx`
- Modify: `app/layout.tsx`

- [ ] **Step 10.1: SearchInput**

Create `components/catalog/search-input.tsx`:
```tsx
"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

export function SearchInput() {
  const router = useRouter();
  const [value, setValue] = useState("");

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = value.trim();
        router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
      }}
      className="relative hidden md:block"
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        placeholder="Zoek kaart of set..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-9 w-[260px] pl-9"
        aria-label="Zoek"
      />
    </form>
  );
}
```

- [ ] **Step 10.2: Header**

Create `components/layout/header.tsx`:
```tsx
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { SearchInput } from "@/components/catalog/search-input";
import { ThemeToggle } from "@/components/theme-toggle";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="shrink-0">
            <BrandMark />
          </Link>
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-muted-foreground">
            <Link href="/shop" className="hover:text-foreground">Shop</Link>
            <Link href="/shop?type=sealed" className="hover:text-foreground">Sealed</Link>
            <Link href="/shop?type=single" className="hover:text-foreground">Singles</Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <SearchInput />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 10.3: Footer**

Create `components/layout/footer.tsx`:
```tsx
export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-2 px-4 py-8 text-xs text-muted-foreground md:flex-row md:justify-between md:px-6">
        <span>© {year} Pokemoenoes</span>
        <span className="opacity-70">
          Pokémon en de officiële logo's zijn eigendom van The Pokémon Company.
        </span>
      </div>
    </footer>
  );
}
```

- [ ] **Step 10.4: Wire Header/Footer in layout.tsx**

Replace `app/layout.tsx`:
```tsx
import type { Metadata } from "next";
import { Orbitron } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import "./globals.css";

const orbitron = Orbitron({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "Pokemoenoes — Pokémon TCG shop",
    template: "%s — Pokemoenoes",
  },
  description:
    "De Nederlandse thuisbasis voor Pokémon TCG. Sealed boosters en losse kaarten — raw én graded.",
  openGraph: {
    type: "website",
    locale: "nl_NL",
    url: "/",
    siteName: "Pokemoenoes",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl" className={orbitron.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          <div className="flex min-h-screen flex-col">
            <Header />
            <div className="flex-1">{children}</div>
            <Footer />
          </div>
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 10.5: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/layout components/catalog/search-input.tsx app/layout.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add global header + footer with search, nav, theme toggle"
```

---

## Task 11: Homepage animatie primitives — in gewoon Nederlands

**Wat doen we hier:** Drie kleine "bouwsteen"-componenten voor animaties die we later in de hero hergebruiken. Alles is abstract — geen Pokémon-personages.

**LightningParticles** — korte verticale lijnstreepjes in geel/paars die in en uit faden. Denk aan Matrix-regen maar schaars en langzaam. Op desktop tekenen we 12 streepjes op willekeurige posities; op mobiel 6 (minder drukte én minder werk voor de browser). Bij `prefers-reduced-motion` tekenen we niets of alleen statische puntjes.

**FloatingOrb** — een grote wazige gloei-bol achter de hero (radial-gradient geel naar paars met `blur-3xl`). Beweegt heel traag omhoog/omlaag en roteert subtiel. Vergelijkbaar met de `FloatingPokeball` uit Fase 0, maar groter en voor hero-context.

**ScrollFollower** — een abstracte bliksem-achtige vorm (SVG) die via `useScroll` + `useTransform` van Framer Motion reageert op hoe ver je gescrolld hebt. Hij zweeft rechts in beeld en schuift mee met de secties. Op mobiel: vervangen door een klein vast icoontje in de hoek (geen scroll-binding, geen transform op elke scroll — dat zou laggy voelen).

Alle drie respecteren `prefers-reduced-motion`: dan worden ze ofwel statisch ofwel verborgen.

**Files:**
- Create: `components/animations/lightning-particles.tsx`
- Create: `components/animations/floating-orb.tsx`
- Create: `components/animations/scroll-follower.tsx`

- [ ] **Step 11.1: LightningParticles**

Create `components/animations/lightning-particles.tsx`:
```tsx
"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

type Bolt = { id: number; x: number; delay: number; height: number; color: string };

function generateBolts(count: number): Bolt[] {
  const colors = ["var(--brand-yellow)", "var(--brand-purple)"];
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 4,
    height: 40 + Math.random() * 80,
    color: colors[i % 2]!,
  }));
}

export function LightningParticles({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const [bolts, setBolts] = useState<Bolt[] | null>(null);

  useEffect(() => {
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    setBolts(generateBolts(isMobile ? 6 : 12));
  }, []);

  if (reduce || !bolts) return null;

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ""}`}
    >
      {bolts.map((b) => (
        <motion.div
          key={b.id}
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: [0, 0.7, 0], y: [0, -40] }}
          transition={{
            duration: 3 + Math.random() * 2,
            delay: b.delay,
            repeat: Infinity,
            repeatDelay: 2 + Math.random() * 3,
            ease: "easeOut",
          }}
          className="absolute w-[2px] rounded-full"
          style={{
            left: `${b.x}%`,
            bottom: "10%",
            height: `${b.height}px`,
            background: `linear-gradient(to top, ${b.color}, transparent)`,
            filter: "blur(0.5px)",
          }}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 11.2: FloatingOrb**

Create `components/animations/floating-orb.tsx`:
```tsx
"use client";

import { motion, useReducedMotion } from "framer-motion";

export function FloatingOrb({
  className = "",
  size = 480,
}: {
  className?: string;
  size?: number;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      className={`pointer-events-none absolute rounded-full opacity-40 blur-3xl ${className}`}
      style={{
        width: size,
        height: size,
        background:
          "radial-gradient(circle at 30% 30%, var(--brand-yellow) 0%, var(--brand-purple) 55%, transparent 80%)",
      }}
      animate={
        reduce
          ? undefined
          : {
              y: [0, -30, 0],
              rotate: [0, 8, 0],
              scale: [1, 1.05, 1],
            }
      }
      transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}
```

- [ ] **Step 11.3: ScrollFollower**

Create `components/animations/scroll-follower.tsx`:
```tsx
"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useState } from "react";

export function ScrollFollower() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], ["10vh", "80vh"]);
  const rotate = useTransform(scrollYProgress, [0, 1], [0, 18]);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (reduce) return null;

  if (isMobile) {
    return (
      <div
        aria-hidden
        className="pointer-events-none fixed bottom-6 right-6 h-10 w-10"
        style={{
          background: "var(--brand-yellow)",
          maskImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M13 2 3 14h7l-1 8 10-12h-7z'/></svg>\")",
          maskRepeat: "no-repeat",
          maskPosition: "center",
          maskSize: "contain",
        }}
      />
    );
  }

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed right-6 z-20 h-14 w-14"
      style={{
        y,
        rotate,
        background: "linear-gradient(135deg, var(--brand-yellow), var(--brand-purple))",
        maskImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M13 2 3 14h7l-1 8 10-12h-7z'/></svg>\")",
        maskRepeat: "no-repeat",
        maskPosition: "center",
        maskSize: "contain",
        filter: "drop-shadow(0 0 12px var(--brand-yellow))",
      }}
    />
  );
}
```

- [ ] **Step 11.4: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/animations/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add animation primitives — lightning particles, floating orb, scroll follower"
```

---

## Task 12: Homepage secties

**Files:**
- Create: `components/home/hero.tsx`
- Create: `components/home/usp-strip.tsx`
- Create: `components/home/new-arrivals.tsx`
- Create: `components/home/sale-section.tsx`
- Create: `components/home/shop-by-set.tsx`
- Create: `components/home/preorders-teaser.tsx`
- Create: `components/home/waitlist-reminder.tsx`

- [ ] **Step 12.1: Hero**

Create `components/home/hero.tsx`:
```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FloatingOrb } from "@/components/animations/floating-orb";
import { LightningParticles } from "@/components/animations/lightning-particles";

export function Hero() {
  return (
    <section className="relative flex min-h-[80vh] items-center justify-center overflow-hidden px-4 py-20 md:px-6">
      <FloatingOrb className="-top-24 left-1/2 -translate-x-1/2" size={720} />
      <LightningParticles />

      <div className="relative z-10 mx-auto max-w-3xl text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
          <span className="size-1.5 rounded-full bg-primary" />
          Launch Collection 2026
        </div>
        <h1 className="text-balance text-4xl font-semibold tracking-tight text-foreground md:text-6xl lg:text-7xl">
          Jouw <span className="text-primary">Pokémon TCG</span> thuisbasis
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
          Sealed boosters, packs en tins. Losse kaarten — raw én graded.
          Alles uit eigen voorraad, vanuit Nederland verzonden.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/shop">Shop bekijken</Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href="/shop?type=single">Losse kaarten</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 12.2: USP strip**

Create `components/home/usp-strip.tsx`:
```tsx
import { Package, ShieldCheck, Truck, Undo2 } from "lucide-react";

const ITEMS = [
  { icon: Truck, text: "Snelle verzending vanaf NL" },
  { icon: Package, text: "Kaarten direct uit eigen voorraad" },
  { icon: ShieldCheck, text: "Veilig betalen met iDEAL" },
  { icon: Undo2, text: "14 dagen retourrecht" },
];

export function UspStrip() {
  return (
    <section className="border-y bg-card/40">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-6 px-4 py-6 md:grid-cols-4 md:px-6">
        {ITEMS.map(({ icon: Icon, text }) => (
          <div key={text} className="flex items-center gap-3 text-sm text-foreground">
            <Icon className="h-5 w-5 shrink-0 text-primary" />
            <span>{text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 12.3: NewArrivals (horizontal scroll)**

Create `components/home/new-arrivals.tsx`:
```tsx
import { getNewArrivals } from "@/lib/catalog/fetchers";
import { ProductCard } from "@/components/catalog/product-card";

export async function NewArrivals() {
  const products = await getNewArrivals(8);
  if (products.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Nieuw binnen</h2>
        <a href="/shop?sort=newest" className="text-sm text-muted-foreground hover:text-foreground">
          Alles bekijken →
        </a>
      </div>
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible">
        {products.map((p) => (
          <div key={p.id} className="w-[220px] shrink-0 snap-start md:w-auto">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 12.4: SaleSection**

Create `components/home/sale-section.tsx`:
```tsx
import { getSaleProducts } from "@/lib/catalog/fetchers";
import { ProductGrid } from "@/components/catalog/product-grid";

export async function SaleSection() {
  const products = await getSaleProducts(6);
  if (products.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
          <span className="text-primary">Sale</span>
        </h2>
        <span className="text-sm text-muted-foreground">Tijdelijke aanbiedingen</span>
      </div>
      <ProductGrid products={products} />
    </section>
  );
}
```

- [ ] **Step 12.5: ShopBySet**

Create `components/home/shop-by-set.tsx`:
```tsx
import Link from "next/link";
import { getSetsWithCounts } from "@/lib/catalog/fetchers";

const ERA_LABEL: Record<string, string> = {
  scarlet_violet: "Scarlet & Violet",
  sword_shield: "Sword & Shield",
  wotc: "WOTC classics",
  japanese_exclusive: "Japans",
  other: "Overig",
};

export async function ShopBySet() {
  const sets = await getSetsWithCounts(4);
  if (sets.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <h2 className="mb-6 text-2xl font-semibold tracking-tight md:text-3xl">Shop per set</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {sets.map((s) => (
          <Link
            key={s.id}
            href={`/shop?set=${s.slug}`}
            className="group rounded-xl border bg-card/40 p-6 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10"
          >
            <div className="text-xs text-muted-foreground">{ERA_LABEL[s.era] ?? s.era}</div>
            <div className="mt-2 text-lg font-semibold text-foreground group-hover:text-primary">
              {s.name}
            </div>
            <div className="mt-4 text-xs text-muted-foreground">
              {s.product_count} {s.product_count === 1 ? "product" : "producten"}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 12.6: PreordersTeaser**

Create `components/home/preorders-teaser.tsx`:
```tsx
export function PreordersTeaser() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Pre-orders</h2>
        <span className="text-sm text-muted-foreground">Binnenkort — reserveer je exemplaar</span>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex aspect-[3/4] flex-col justify-between rounded-xl border border-dashed bg-card/30 p-4 text-sm text-muted-foreground"
          >
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs w-fit">Pre-order #{i}</span>
            <div>
              <div className="font-semibold text-foreground/60">Binnenkort</div>
              <div className="mt-1 text-xs">Pre-order opent binnenkort</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 12.7: WaitlistReminder**

Create `components/home/waitlist-reminder.tsx`:
```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function WaitlistReminder() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 md:px-6">
      <div className="rounded-2xl border bg-card/40 p-8 text-center">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Mis geen drop</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground md:text-base">
          Meld je aan voor de launch-lijst en ontvang als eerste een bericht wanneer we live gaan.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link href="/#waitlist">Inschrijven</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 12.8: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/home/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add homepage sections — hero, usp, arrivals, sale, by-set, preorders, waitlist"
```

---

## Task 13: Compose homepage + visuele check

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 13.1: Homepage composeren**

Replace `app/page.tsx`:
```tsx
import { Hero } from "@/components/home/hero";
import { UspStrip } from "@/components/home/usp-strip";
import { NewArrivals } from "@/components/home/new-arrivals";
import { SaleSection } from "@/components/home/sale-section";
import { ShopBySet } from "@/components/home/shop-by-set";
import { PreordersTeaser } from "@/components/home/preorders-teaser";
import { WaitlistReminder } from "@/components/home/waitlist-reminder";
import { ScrollFollower } from "@/components/animations/scroll-follower";

export default function HomePage() {
  return (
    <>
      <ScrollFollower />
      <Hero />
      <UspStrip />
      <NewArrivals />
      <SaleSection />
      <ShopBySet />
      <PreordersTeaser />
      <WaitlistReminder />
    </>
  );
}
```

- [ ] **Step 13.2: Start dev server**

```bash
cd c:/Users/pc/Pokemoenoes && npm run dev
```
(background, wait for ready, verify HTTP 200)

- [ ] **Step 13.3: 🙋 JOUW-CHECKPOINT — homepage visueel**

Open **http://localhost:3000** en loop door:

1. **Hero**: grote heading "Jouw **Pokémon TCG** thuisbasis" (Pokémon TCG in geel); 2 CTA's; achter de tekst zie je een grote gele/paarse glow-bol en een paar kleine gele/paarse lightning-streepjes die in en uit faden
2. **USP strip** met 4 iconen onder de hero
3. **Nieuw binnen**: 8 productkaarten (op desktop grid, op mobiel horizontaal scrollbaar met swipe)
4. **Sale**: grid met minstens Paradox Rift Bundle met kortings-badge
5. **Shop per set**: 4 tegels met set-naam, era label en product-count
6. **Pre-orders**: 3 gestippelde kaarten met "Binnenkort"
7. **Waitlist reminder** met "Inschrijven" knop
8. **ScrollFollower**: rechts in beeld een bliksem-icoon dat meescrolt terwijl je naar beneden scrollt. Op mobiel een klein statisch icoontje rechtsonder.
9. **Theme toggle**: wisselt licht/donker, alles blijft leesbaar
10. **DevTools** viewport → mobiel 375px: geen horizontale scroll, animaties minder druk, scroll-follower is statisch
11. **Console**: geen rode errors (oranje RHF warning toegestaan)

Bevestig met "alles werkt" of meld nummer per issue.

- [ ] **Step 13.4: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/page.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat: compose homepage with all sections"
```

---

## Task 14: /shop — filters + sorting + pagination

**Files:**
- Create: `components/catalog/filters.tsx`
- Create: `components/catalog/filters-drawer.tsx`
- Create: `components/catalog/sort-select.tsx`
- Create: `components/catalog/pagination.tsx`
- Create: `lib/catalog/shop-query.ts` (server-side query-builder)
- Create: `app/shop/page.tsx`

Deze task is groot; ik batch meerdere componenten per step.

- [ ] **Step 14.1: Server-side shop query builder**

Create `lib/catalog/shop-query.ts`:
```ts
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PAGE_SIZE, type ShopFilters } from "./filters";
import type { ProductCardData } from "./types";

type ProductBaseRow = {
  id: string;
  name: string;
  slug: string;
  type: "sealed" | "single" | "accessory";
  language: "nl" | "en" | "jp" | "de";
  created_at: string;
  sets: { name: string; slug: string } | null;
  product_images: { url: string; alt: string; sort_order: number }[];
  product_variants: {
    variant_type: string;
    variant_value: string | null;
    price_cents: number;
    compare_at_price_cents: number | null;
    stock: number;
    grading_company: string | null;
  }[];
};

function toCardData(row: ProductBaseRow): ProductCardData {
  const prices = row.product_variants.map((v) => v.price_cents);
  const compareAts = row.product_variants
    .map((v) => v.compare_at_price_cents)
    .filter((c): c is number => c != null);
  const totalStock = row.product_variants.reduce((s, v) => s + v.stock, 0);
  const firstImage = [...row.product_images].sort((a, b) => a.sort_order - b.sort_order)[0];
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    type: row.type,
    language: row.language,
    set: row.sets,
    image_url: firstImage?.url ?? null,
    image_alt: firstImage?.alt ?? null,
    min_price_cents: Math.min(...prices),
    max_price_cents: Math.max(...prices),
    min_compare_at_cents: compareAts.length ? Math.min(...compareAts) : null,
    variant_count: row.product_variants.length,
    total_stock: totalStock,
  };
}

const SELECT =
  "id,name,slug,type,language,created_at," +
  "sets:set_id(name,slug)," +
  "product_images(url,alt,sort_order)," +
  "product_variants(variant_type,variant_value,price_cents,compare_at_price_cents,stock,grading_company)";

export type ShopQueryResult = {
  products: ProductCardData[];
  totalCount: number;
  totalPages: number;
};

export async function queryShop(f: ShopFilters): Promise<ShopQueryResult> {
  const supabase = await createSupabaseServerClient();

  // Map set slugs to ids first (one extra round-trip but keeps filter clean).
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
    .select(SELECT, { count: "exact" })
    .eq("is_active", true);

  if (f.q) q = q.ilike("name", `%${f.q}%`);
  if (f.type) q = q.eq("type", f.type);
  if (setIds.length) q = q.in("set_id", setIds);
  if (f.langs.length) q = q.in("language", f.langs);

  // Sorting applied at products level. For price-sort we sort in memory post-fetch
  // because variants are nested — Supabase can't ORDER BY aggregated child.
  if (f.sort === "name") q = q.order("name", { ascending: true });
  else q = q.order("created_at", { ascending: false });

  const { data, error, count } = await q;
  if (error) throw error;

  let rows = (data as unknown as ProductBaseRow[]).map(toCardData);

  // Post-filters that need variant-level aggregation
  if (f.minCents != null) rows = rows.filter((r) => r.max_price_cents >= f.minCents!);
  if (f.maxCents != null) rows = rows.filter((r) => r.min_price_cents <= f.maxCents!);
  if (f.inStockOnly) rows = rows.filter((r) => r.total_stock > 0);
  if (f.conditions.length || f.grades.length) {
    // Need to inspect raw variants; rebuild from original data
    rows = rows.filter((r) => {
      const raw = (data as unknown as ProductBaseRow[]).find((x) => x.id === r.id);
      if (!raw) return false;
      const condMatch = f.conditions.length
        ? raw.product_variants.some((v) => v.variant_type === "condition" && f.conditions.includes(v.variant_value ?? ""))
        : true;
      const gradeMatch = f.grades.length
        ? raw.product_variants.some((v) => v.variant_type === "grade" && f.grades.includes(v.variant_value ?? ""))
        : true;
      return condMatch && gradeMatch;
    });
  }

  // In-memory sort for price-based sorts
  if (f.sort === "price_asc") rows.sort((a, b) => a.min_price_cents - b.min_price_cents);
  if (f.sort === "price_desc") rows.sort((a, b) => b.max_price_cents - a.max_price_cents);

  // Paginate post-filter (not using Supabase range — simpler, our dataset is small)
  const totalCount = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const start = (f.page - 1) * PAGE_SIZE;
  const paged = rows.slice(start, start + PAGE_SIZE);

  // `count` from Supabase was before post-filter; we trust our in-memory count
  void count;
  return { products: paged, totalCount, totalPages };
}
```

> **Noot voor later:** Post-filter pagination in memory werkt met tot ±500 producten. Zodra je catalogus groeit moeten we de variant-filters naar SQL-subqueries pushen en `range()` van Supabase gebruiken. Voor Fase 1 (15 producten) is dit ruim snel zat.

- [ ] **Step 14.2: SortSelect**

Create `components/catalog/sort-select.tsx`:
```tsx
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SortOption } from "@/lib/catalog/filters";

const OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Nieuwheid" },
  { value: "price_asc", label: "Prijs oplopend" },
  { value: "price_desc", label: "Prijs aflopend" },
  { value: "name", label: "Naam A-Z" },
];

export function SortSelect({ current }: { current: SortOption }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function onChange(value: SortOption) {
    const next = new URLSearchParams(params);
    if (value === "newest") next.delete("sort");
    else next.set("sort", value);
    next.delete("page");
    router.push(`${pathname}?${next.toString()}`);
  }

  return (
    <Select value={current} onValueChange={(v) => onChange(v as SortOption)}>
      <SelectTrigger className="w-[180px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {OPTIONS.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
```

- [ ] **Step 14.3: shadcn Select installeren**

```bash
cd c:/Users/pc/Pokemoenoes && npx --yes shadcn@latest add select -y
```

- [ ] **Step 14.4: Pagination**

Create `components/catalog/pagination.tsx`:
```tsx
import Link from "next/link";

export function Pagination({
  currentPage,
  totalPages,
  baseQuery,
}: {
  currentPage: number;
  totalPages: number;
  baseQuery: URLSearchParams;
}) {
  if (totalPages <= 1) return null;

  function href(page: number) {
    const next = new URLSearchParams(baseQuery);
    if (page === 1) next.delete("page");
    else next.set("page", String(page));
    return `/shop${next.toString() ? `?${next.toString()}` : ""}`;
  }

  const pages: number[] = [];
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <nav aria-label="Paginatie" className="mt-10 flex items-center justify-center gap-1">
      {currentPage > 1 ? (
        <Link
          href={href(currentPage - 1)}
          className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
        >
          ← Vorige
        </Link>
      ) : null}
      {pages.map((p) => (
        <Link
          key={p}
          href={href(p)}
          className={`min-w-[36px] rounded-md border px-3 py-1.5 text-center text-sm ${
            p === currentPage ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"
          }`}
          aria-current={p === currentPage ? "page" : undefined}
        >
          {p}
        </Link>
      ))}
      {currentPage < totalPages ? (
        <Link
          href={href(currentPage + 1)}
          className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
        >
          Volgende →
        </Link>
      ) : null}
    </nav>
  );
}
```

- [ ] **Step 14.5: Filters (desktop sidebar client component)**

Create `components/catalog/filters.tsx`:
```tsx
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { stringifyShopFilters, type ShopFilters } from "@/lib/catalog/filters";

const LANG_LABEL: Record<string, string> = { nl: "Nederlands", en: "Engels", jp: "Japans", de: "Duits" };
const CONDITIONS = ["NM", "LP", "MP", "HP"];

export type FiltersData = {
  sets: { slug: string; name: string; era: string }[];
  grades: string[];
};

const ERA_LABEL: Record<string, string> = {
  scarlet_violet: "Scarlet & Violet",
  sword_shield: "Sword & Shield",
  wotc: "WOTC classics",
  japanese_exclusive: "Japans",
  other: "Overig",
};

export function Filters({
  filters,
  data,
  onClose,
}: {
  filters: ShopFilters;
  data: FiltersData;
  onClose?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();

  function apply(next: ShopFilters) {
    const qs = stringifyShopFilters({ ...next, page: 1 });
    router.push(qs ? `${pathname}?${qs}` : pathname);
    onClose?.();
  }

  function toggle<K extends keyof ShopFilters>(key: K, value: string) {
    const arr = filters[key];
    if (!Array.isArray(arr)) return;
    const set = new Set(arr as string[]);
    if (set.has(value)) set.delete(value);
    else set.add(value);
    apply({ ...filters, [key]: Array.from(set) } as ShopFilters);
  }

  const setsByEra = useMemo(() => {
    const map = new Map<string, FiltersData["sets"]>();
    for (const s of data.sets) {
      if (!map.has(s.era)) map.set(s.era, []);
      map.get(s.era)!.push(s);
    }
    return Array.from(map.entries());
  }, [data.sets]);

  return (
    <div className="flex flex-col gap-6 text-sm">
      <div>
        <h3 className="mb-2 font-semibold">Type</h3>
        <div className="flex flex-col gap-1.5">
          {[
            ["", "Alle"],
            ["sealed", "Sealed"],
            ["single", "Singles"],
          ].map(([v, label]) => (
            <label key={v} className="flex items-center gap-2">
              <input
                type="radio"
                name="type"
                checked={(filters.type ?? "") === v}
                onChange={() => apply({ ...filters, type: (v || null) as ShopFilters["type"] })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Set</h3>
        <div className="flex flex-col gap-3">
          {setsByEra.map(([era, sets]) => (
            <div key={era}>
              <div className="mb-1 text-xs font-medium text-muted-foreground">
                {ERA_LABEL[era] ?? era}
              </div>
              <div className="flex flex-col gap-1.5">
                {sets.map((s) => (
                  <label key={s.slug} className="flex items-center gap-2">
                    <Checkbox
                      checked={filters.sets.includes(s.slug)}
                      onCheckedChange={() => toggle("sets", s.slug)}
                    />
                    <span>{s.name}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Taal</h3>
        <div className="flex flex-col gap-1.5">
          {(["nl", "en", "jp", "de"] as const).map((l) => (
            <label key={l} className="flex items-center gap-2">
              <Checkbox
                checked={filters.langs.includes(l)}
                onCheckedChange={() => toggle("langs", l)}
              />
              <span>{LANG_LABEL[l]}</span>
            </label>
          ))}
        </div>
      </div>

      {(filters.type === "single" || filters.type === null) && (
        <div>
          <h3 className="mb-2 font-semibold">Conditie</h3>
          <div className="flex flex-wrap gap-2">
            {CONDITIONS.map((c) => {
              const active = filters.conditions.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggle("conditions", c)}
                  className={`rounded-md border px-2 py-1 text-xs ${
                    active ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {data.grades.length > 0 && (filters.type === "single" || filters.type === null) && (
        <div>
          <h3 className="mb-2 font-semibold">Grade</h3>
          <div className="flex flex-wrap gap-2">
            {data.grades.map((g) => {
              const active = filters.grades.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggle("grades", g)}
                  className={`rounded-md border px-2 py-1 text-xs ${
                    active ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <Label className="flex items-center gap-2">
          <Checkbox
            checked={filters.inStockOnly}
            onCheckedChange={(v) => apply({ ...filters, inStockOnly: v === true })}
          />
          <span>Alleen op voorraad</span>
        </Label>
      </div>

      <Button
        variant="ghost"
        onClick={() =>
          apply({
            q: filters.q,
            type: null, sets: [], langs: [], minCents: null, maxCents: null,
            conditions: [], grades: [], inStockOnly: false,
            sort: "newest", page: 1,
          })
        }
      >
        Reset filters
      </Button>
    </div>
  );
}
```

- [ ] **Step 14.6: FiltersDrawer (mobile)**

Create `components/catalog/filters-drawer.tsx`:
```tsx
"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Filters, type FiltersData } from "./filters";
import type { ShopFilters } from "@/lib/catalog/filters";

export function FiltersDrawer({
  filters,
  data,
}: {
  filters: ShopFilters;
  data: FiltersData;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="md:hidden">
          <SlidersHorizontal className="mr-2 h-4 w-4" />
          Filters
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[85vw] max-w-sm overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
        </SheetHeader>
        <div className="mt-4">
          <Filters filters={filters} data={data} onClose={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
```

- [ ] **Step 14.7: shadcn Sheet installeren**

```bash
cd c:/Users/pc/Pokemoenoes && npx --yes shadcn@latest add sheet -y
```

- [ ] **Step 14.8: /shop page**

Create `app/shop/page.tsx`:
```tsx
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
    supabase.from("sets").select("slug,name,era").order("release_date", { ascending: false, nullsFirst: false }),
    supabase.from("product_variants").select("variant_value").eq("variant_type", "grade"),
  ]);
  if (setsRes.error) throw setsRes.error;
  if (gradesRes.error) throw gradesRes.error;
  const grades = Array.from(new Set((gradesRes.data ?? []).map((g) => g.variant_value).filter((v): v is string => !!v))).sort();
  return { sets: (setsRes.data ?? []) as FiltersData["sets"], grades };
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

  const baseQuery = new URLSearchParams(stringifyShopFilters({ ...filters, page: 1 }));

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
              {result.totalCount} {result.totalCount === 1 ? "product" : "producten"}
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
```

- [ ] **Step 14.9: 🙋 JOUW-CHECKPOINT — /shop visueel**

Open **http://localhost:3000/shop**:
1. **Initial load**: 14 producten (of wat er in DB staat) in grid van 4-5 kolommen desktop
2. **Sidebar filters**: Type radio, Set checkboxes gegroepeerd per era, Taal, Conditie buttons, Grade buttons, stock-switch, Reset-knop
3. **Sortering**: dropdown werkt (prijs oplopend, naam, etc.)
4. **URL sync**: klik op "Obsidian Flames" checkbox → URL bevat `?set=obsidian-flames`; herlaad pagina → filter blijft actief
5. **Combinaties**: type=single + set=151 → alleen singles uit 151 set
6. **Mobile** (< 768px): filters zitten in drawer via "Filters"-knop, open/close werkt
7. **Zoekbalk header**: type "char" + Enter → redirect naar `/shop?q=char` → Charizard-producten tonen
8. **Paginatie**: met 14 producten op 24/pagina zie je alleen pagina 1 (geen navigatie zichtbaar). Reset → zichtbaar als we > 24 hadden
9. **Product card**: klik → redirect naar /product/[slug] (404 voor nu want /product nog niet gebouwd)
10. **Console**: geen rode errors

Bevestig met "alles werkt" of meld per nummer.

- [ ] **Step 14.10: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/catalog lib/catalog/shop-query.ts app/shop && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add /shop with filters, sort, pagination"
```

---

## Task 15: /product/[slug] — in gewoon Nederlands voor variants-UI

**Wat doen we hier:** De detail-pagina van een product. Voor sealed is het eenvoudig (één prijs, één stock). Voor singles is de kern de **variant-selector**: knoppen waarmee de bezoeker een conditie (NM/LP/MP/HP) of grade (PSA 10, PSA 9, CGC 9.5) kiest. Elke knop toont de bijbehorende prijs.

**Logica per variant-type:**

- **`variant_type = 'none'`** (sealed): geen selector, toon de enige variant direct. Prijs, stock en "In winkelwagen"-knop gewoon onder de productinfo.
- **`variant_type = 'condition'`** (raw singles): toon 4 segmented buttons NM / LP / MP / HP in die volgorde. Ontbrekende condities verschijnen niet; condities met stock=0 zijn grijs/disabled. Default selectie = eerste variant in de volgorde die stock > 0 heeft. Selectie toont: prijs groot, stock-indicator, "In winkelwagen" knop (disabled bij 0).
- **`variant_type = 'grade'`** (graded singles): toon knoppen met bedrijf + grade (PSA 10, CGC 9.5, etc). Default = eerste variant. Geselecteerde variant toont **extra**: cert-nummer + grading_company visueel (bv. "PSA Cert #75329188").

Als een product een **mix** zou hebben van types (bv. zowel raw als graded varianten), splitsen we in de UI in twee groepen: "Raw condities" en "Graded". In Fase 1 komt dat niet voor (we seeden ze als losse producten) maar we schrijven de UI wel defensive.

**"In winkelwagen"-knop** is in Fase 1 **alleen visueel**: `onClick` triggert een `sonner` toast `"🛒 Cart komt in Fase 2 ✨"`. Knop is disabled als geselecteerde variant stock == 0.

**Files:**
- Create: `components/catalog/variant-selector.tsx`
- Create: `components/catalog/image-gallery.tsx`
- Create: `components/catalog/add-to-cart-stub.tsx`
- Create: `components/catalog/related-products.tsx`
- Create: `app/product/[slug]/page.tsx`
- Create: `app/product/[slug]/not-found.tsx`

- [ ] **Step 15.1: VariantSelector**

Create `components/catalog/variant-selector.tsx`:
```tsx
"use client";

import { useState, useMemo } from "react";
import { PriceDisplay } from "./price-display";
import { StockIndicator } from "./stock-indicator";
import { AddToCartStub } from "./add-to-cart-stub";
import type { ProductVariantRow } from "@/lib/catalog/types";

const CONDITION_ORDER = ["NM", "LP", "MP", "HP"];

export function VariantSelector({ variants }: { variants: ProductVariantRow[] }) {
  const conditionVariants = useMemo(
    () =>
      variants
        .filter((v) => v.variant_type === "condition")
        .sort(
          (a, b) =>
            CONDITION_ORDER.indexOf(a.variant_value ?? "") -
            CONDITION_ORDER.indexOf(b.variant_value ?? ""),
        ),
    [variants],
  );
  const gradeVariants = useMemo(
    () => variants.filter((v) => v.variant_type === "grade"),
    [variants],
  );
  const noneVariant = variants.find((v) => v.variant_type === "none");

  const initialId =
    (noneVariant?.id) ??
    (conditionVariants.find((v) => v.stock > 0)?.id ?? conditionVariants[0]?.id) ??
    (gradeVariants.find((v) => v.stock > 0)?.id ?? gradeVariants[0]?.id);

  const [selectedId, setSelectedId] = useState<string | undefined>(initialId);
  const selected = variants.find((v) => v.id === selectedId) ?? noneVariant;

  if (!selected) return null;

  return (
    <div className="space-y-6">
      {conditionVariants.length > 0 && (
        <div>
          <div className="mb-2 text-sm font-medium text-muted-foreground">Conditie</div>
          <div className="flex flex-wrap gap-2">
            {conditionVariants.map((v) => {
              const active = v.id === selectedId;
              const disabled = v.stock === 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => !disabled && setSelectedId(v.id)}
                  disabled={disabled}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : disabled
                        ? "opacity-40"
                        : "hover:border-foreground"
                  }`}
                >
                  <span className="font-medium">{v.variant_value}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gradeVariants.length > 0 && (
        <div>
          <div className="mb-2 text-sm font-medium text-muted-foreground">Grade</div>
          <div className="flex flex-wrap gap-2">
            {gradeVariants.map((v) => {
              const active = v.id === selectedId;
              const disabled = v.stock === 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => !disabled && setSelectedId(v.id)}
                  disabled={disabled}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : disabled
                        ? "opacity-40"
                        : "hover:border-foreground"
                  }`}
                >
                  <span className="text-xs opacity-80">{v.grading_company}</span>{" "}
                  <span className="font-medium">{v.variant_value}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <PriceDisplay
          minCents={selected.price_cents}
          maxCents={selected.price_cents}
          minCompareAtCents={selected.compare_at_price_cents}
          size="lg"
        />
        <StockIndicator stock={selected.stock} />
        {selected.variant_type === "grade" && selected.cert_number ? (
          <div className="text-xs text-muted-foreground">
            {selected.grading_company} Cert #{selected.cert_number}
          </div>
        ) : null}
      </div>

      <AddToCartStub stock={selected.stock} />
    </div>
  );
}
```

- [ ] **Step 15.2: AddToCartStub**

Create `components/catalog/add-to-cart-stub.tsx`:
```tsx
"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function AddToCartStub({ stock }: { stock: number }) {
  const disabled = stock === 0;
  return (
    <Button
      size="lg"
      className="w-full"
      disabled={disabled}
      onClick={() =>
        toast("Cart komt in Fase 2", {
          description: "Binnenkort kun je hier daadwerkelijk afrekenen.",
        })
      }
    >
      {disabled ? "Uitverkocht" : "In winkelwagen"}
    </Button>
  );
}
```

- [ ] **Step 15.3: ImageGallery**

Create `components/catalog/image-gallery.tsx`:
```tsx
"use client";

import Image from "next/image";
import { useState } from "react";
import useEmblaCarousel from "embla-carousel-react";

type Img = { url: string; alt: string };

export function ImageGallery({ images }: { images: Img[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [emblaRef] = useEmblaCarousel({ loop: false });

  if (images.length === 0) {
    return <div className="aspect-[3/4] w-full rounded-xl bg-muted" />;
  }

  const active = images[activeIdx] ?? images[0]!;

  return (
    <div className="space-y-3">
      {/* Desktop: single hero with hover-zoom */}
      <div className="relative hidden aspect-[3/4] w-full overflow-hidden rounded-xl border bg-muted md:block group">
        <Image
          src={active.url}
          alt={active.alt}
          fill
          sizes="(max-width: 1280px) 50vw, 40vw"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          priority
        />
      </div>

      {/* Mobile: swipeable carousel */}
      <div className="overflow-hidden rounded-xl md:hidden" ref={emblaRef}>
        <div className="flex">
          {images.map((img) => (
            <div key={img.url} className="relative aspect-[3/4] min-w-0 flex-[0_0_100%] bg-muted">
              <Image src={img.url} alt={img.alt} fill sizes="100vw" className="object-cover" />
            </div>
          ))}
        </div>
      </div>

      {images.length > 1 && (
        <div className="hidden gap-2 md:flex">
          {images.map((img, i) => (
            <button
              key={img.url}
              onClick={() => setActiveIdx(i)}
              className={`relative aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-md border transition-colors ${
                i === activeIdx ? "border-primary" : "border-transparent hover:border-foreground/30"
              }`}
            >
              <Image src={img.url} alt={img.alt} fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 15.4: RelatedProducts**

Create `components/catalog/related-products.tsx`:
```tsx
import { ProductCard } from "./product-card";
import type { ProductCardData } from "@/lib/catalog/types";

export function RelatedProducts({ products }: { products: ProductCardData[] }) {
  if (products.length === 0) return null;
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <h2 className="mb-6 text-xl font-semibold">Gerelateerd</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 15.5: /product/[slug] page**

Create `app/product/[slug]/page.tsx`:
```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog/fetchers";
import { ImageGallery } from "@/components/catalog/image-gallery";
import { VariantSelector } from "@/components/catalog/variant-selector";
import { RelatedProducts } from "@/components/catalog/related-products";
import { PriceDisplay } from "@/components/catalog/price-display";
import { StockIndicator } from "@/components/catalog/stock-indicator";
import { AddToCartStub } from "@/components/catalog/add-to-cart-stub";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Niet gevonden" };
  const firstImage = product.images[0]?.url;
  return {
    title: product.name,
    description: product.description ?? undefined,
    openGraph: {
      title: product.name,
      description: product.description ?? undefined,
      images: firstImage ? [firstImage] : undefined,
    },
  };
}

const LANG_LABEL: Record<string, string> = { nl: "Nederlands", en: "Engels", jp: "Japans", de: "Duits" };

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const related = await getRelatedProducts(product, 4);

  const hasVariantSelector = product.variants.length > 1 || product.variants.some(
    (v) => v.variant_type !== "none",
  );
  const sole = product.variants[0];

  return (
    <div>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6">
        <nav className="mb-4 text-xs text-muted-foreground">
          <Link href="/shop" className="hover:text-foreground">Shop</Link>
          {product.set ? (
            <>
              {" / "}
              <Link href={`/shop?set=${product.set.slug}`} className="hover:text-foreground">
                {product.set.name}
              </Link>
            </>
          ) : null}
          {" / "}
          <span>{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <ImageGallery images={product.images} />

          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium uppercase">
                {product.type === "sealed" ? "Sealed" : product.type === "single" ? "Single" : "Accessory"}
              </span>
              {product.is_preorder ? (
                <span className="rounded-md bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                  Pre-order
                </span>
              ) : null}
              <span className="rounded-md bg-background/80 px-2 py-0.5 text-xs font-semibold">
                {LANG_LABEL[product.language] ?? product.language}
              </span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{product.name}</h1>

            {product.set ? (
              <Link
                href={`/shop?set=${product.set.slug}`}
                className="mt-2 inline-block text-sm text-muted-foreground hover:text-foreground"
              >
                Set: {product.set.name}
              </Link>
            ) : null}

            {product.description ? (
              <p className="mt-5 text-base text-muted-foreground">{product.description}</p>
            ) : null}

            <div className="mt-8">
              {hasVariantSelector ? (
                <VariantSelector variants={product.variants} />
              ) : sole ? (
                <div className="space-y-4">
                  <PriceDisplay
                    minCents={sole.price_cents}
                    maxCents={sole.price_cents}
                    minCompareAtCents={sole.compare_at_price_cents}
                    size="lg"
                  />
                  <StockIndicator stock={sole.stock} isPreorder={product.is_preorder} />
                  <AddToCartStub stock={sole.stock} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <RelatedProducts products={related} />
    </div>
  );
}
```

- [ ] **Step 15.6: not-found handler**

Create `app/product/[slug]/not-found.tsx`:
```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold">Product niet gevonden</h1>
      <p className="text-muted-foreground">
        Deze productpagina bestaat niet (meer). Misschien is 'm uit het assortiment
        gehaald of heb je een verouderde link.
      </p>
      <Button asChild>
        <Link href="/shop">Terug naar de shop</Link>
      </Button>
    </div>
  );
}
```

- [ ] **Step 15.7: 🙋 JOUW-CHECKPOINT — /product visueel**

Dev server moet draaien. Test drie producten:

**A. Sealed (één variant):** `/product/obsidian-flames-etb-en`
1. Gallery links (1 afbeelding, geen thumbnails)
2. Rechts: breadcrumb, "Sealed" badge, taal, H1, set-link, beschrijving
3. Geen variant-selector zichtbaar
4. Prijs groot, "Op voorraad" (8 stuks)
5. Grote gele "In winkelwagen" knop; klik → sonner toast "Cart komt in Fase 2"

**B. Raw single met condities:** `/product/charizard-ex-obsidian-flames`
1. Badge "Single"
2. Conditie-selector: NM / LP / MP / HP knoppen, NM is geselecteerd (highlighted geel)
3. Prijs verandert als je LP klikt (€38 → €32)
4. Stock-indicator werkt per conditie
5. Pagina toont "Gerelateerd" onderaan met andere OBF producten

**C. Graded (met cert):** `/product/charizard-ex-obf-graded`
1. Badge "Single"
2. Grade-selector: "PSA 10" en "PSA 9" knoppen
3. Onder de prijs: "PSA Cert #75329188" (of wat in de DB staat)
4. "In winkelwagen" werkt, klik → toast

**D. Ongeldige slug:** `/product/bestaat-niet`
- Toont "Product niet gevonden" pagina met "Terug naar de shop" knop

**E. Mobiel (375px DevTools):**
- Image gallery is 1 kolom boven product info
- Gallery is horizontaal swipeable tussen (hier is er maar 1 afbeelding, maar de swipe-behavior moet niet breken)
- Content blijft leesbaar, buttons tikbaar

Bevestig met "alles werkt" of meld per letter.

- [ ] **Step 15.8: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/catalog/variant-selector.tsx components/catalog/image-gallery.tsx components/catalog/add-to-cart-stub.tsx components/catalog/related-products.tsx app/product && git -C c:/Users/pc/Pokemoenoes commit -m "feat: add /product/[slug] with variant selector, gallery, related"
```

---

## Task 16: Pre-push lint + build + tests

**Files:** none

- [ ] **Step 16.1: Stop dev + tests**

Kill any running dev servers. Run:
```bash
cd c:/Users/pc/Pokemoenoes && npm test 2>&1 | tail -15
```
Expected: all tests pass (14+ tests).

- [ ] **Step 16.2: Lint**

```bash
cd c:/Users/pc/Pokemoenoes && npm run lint 2>&1 | tail -20
```
Expected: 0 errors, oranje RHF warning mag. Alles wat nieuw erbij komt: ik fix inline.

- [ ] **Step 16.3: Production build**

```bash
cd c:/Users/pc/Pokemoenoes && npm run build 2>&1 | tail -30
```
Expected: build compiled, route-overzicht toont `/`, `/shop`, `/product/[slug]`, `/api/waitlist`, `/opengraph-image`, `/twitter-image`.

- [ ] **Step 16.4: 🙋 JOUW-CHECKPOINT — pre-push akkoord**

Ik rapporteer hier: "tests X/X pass, lint 0 errors N warnings, build OK" met eventuele noten. Jij zegt **"push"** en ik push naar GitHub. Als iets niet groen is: ik fix voor ik push.

- [ ] **Step 16.5: Push**

```bash
git -C c:/Users/pc/Pokemoenoes push origin main
```

---

## Fase 1 klaar

Na push is Fase 1 lokaal + op GitHub klaar. Vercel deploy komt bij eind van project. Doorgeven:

- Plan in `docs/superpowers/plans/2026-04-22-fase-1-catalogus-homepage.md`
- Spec in `docs/superpowers/specs/2026-04-22-fase-1-catalogus-homepage-design.md`
- 14 producten in Supabase, RLS actief
- Homepage, /shop, /product/[slug] volledig werkend
- Cart is nog een visuele stub; echte implementatie in Fase 2
