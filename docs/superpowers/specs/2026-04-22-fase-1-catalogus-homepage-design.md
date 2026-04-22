# Fase 1 — Productcatalogus & Homepage met animaties

**Datum:** 2026-04-22
**Status:** Concept, wacht op eigenaar-review + akkoord
**Volgende stap:** `writing-plans` na goedkeuring

---

## Doel

Bezoekers kunnen de shop inhoudelijk verkennen: homepage met merk-identiteit en abstracte animaties, /shop met filters/sortering/paginatie over de catalogus, /product/[slug] met gallery en variant-selectie. Voorraad en prijzen zijn zichtbaar. Daadwerkelijke cart/checkout volgt in Fase 2.

## Architectuur

- Server-rendered Next.js 16 pagina's (RSC) voor SEO en snelle LCP; client-components alleen waar interactie nodig is (filters, variant-selector, zoek, animaties)
- Supabase Postgres: 4 nieuwe tabellen (`sets`, `products`, `product_variants`, `product_images`) + seed
- Data-fetching via de **anon** key (publieke read) — singles RLS policy staat gecontroleerde read toe op actieve rijen
- Animaties: Framer Motion voor alles DOM-gebaseerd; optioneel één licht Lottie-bestand voor een accent
- Bestaand design-systeem (Orbitron, shadcn, `--primary` Pikachu-geel, `--brand-yellow`/`--brand-purple`) wordt hergebruikt

## Database schema

### `sets`
| Kolom | Type | Noot |
|---|---|---|
| `id` | uuid pk default gen_random_uuid() | |
| `name` | text not null | "Obsidian Flames" |
| `slug` | text not null unique | "obsidian-flames" |
| `code` | text | "OBF" — set-abbreviation, nullable (WOTC heeft geen) |
| `era` | text not null | enum-achtig via CHECK: `wotc`, `sword_shield`, `scarlet_violet`, `japanese_exclusive`, `other` |
| `release_date` | date | |
| `image_url` | text | |
| `created_at` | timestamptz default now() | |

Index op `era`, unique op `slug`.

### `products`
| Kolom | Type | Noot |
|---|---|---|
| `id` | uuid pk | |
| `name` | text not null | |
| `slug` | text not null unique | |
| `type` | text not null | CHECK in (`sealed`, `single`, `accessory`) — alleen sealed+single gezaaid in Fase 1 |
| `set_id` | uuid references sets(id) on delete restrict | nullable (WOTC-vintage, accessories) |
| `language` | text not null | CHECK in (`nl`, `en`, `jp`, `de`) — taal van de kaart/booster, niet UI-taal |
| `description` | text | short HTML-safe text |
| `is_featured` | boolean default false | handmatige flag |
| `is_preorder` | boolean default false | |
| `release_date` | date | alleen voor pre-order producten |
| `is_active` | boolean default true | soft-delete voor catalogus |
| `created_at`, `updated_at` | timestamptz | updated_at via trigger |

Indexes: `set_id`, `is_active`, `is_featured`, `type`, `created_at desc`, GIN op `to_tsvector('simple', name || ' ' || coalesce(description, ''))` voor zoek.

### `product_variants`
**Alle** producten hebben ≥1 variant-rij. Sealed = 1 rij met `variant_type='none'`. Singles hebben meerdere. Dit hield de queries uniform (één prijs/stock-bron). Wijkt af van het oudere CLAUDE.md-ontwerp waar sealed prijs/stock op de product-rij had — we updaten CLAUDE.md mee.

| Kolom | Type | Noot |
|---|---|---|
| `id` | uuid pk | |
| `product_id` | uuid references products on delete cascade | |
| `variant_type` | text not null | CHECK in (`none`, `condition`, `grade`) |
| `variant_value` | text | null voor type `none`; "NM"/"LP"/"MP"/"HP" voor condition; "PSA 10"/"PSA 9"/"CGC 9.5"/etc. voor grade |
| `price_cents` | integer not null | in eurocent; zichtbaar incl. 21% BTW |
| `compare_at_price_cents` | integer | origineel prijs voor sale; null als geen sale |
| `stock` | integer not null default 0 | fysieke voorraad |
| `reserved_stock` | integer not null default 0 | komt pas echt in Fase 2 — kolom nu al aanmaken |
| `grading_company` | text | alleen bij `variant_type='grade'`: "PSA" of "CGC" of "BGS" |
| `cert_number` | text | alleen bij graded |
| `created_at`, `updated_at` | timestamptz | |

Indexes: `product_id`, `(product_id, variant_type)`. CHECK: `price_cents > 0`, `stock >= 0`, `reserved_stock >= 0`, `reserved_stock <= stock`, compare_at nullable maar >= price_cents als niet null.

### `product_images`
| Kolom | Type | Noot |
|---|---|---|
| `id` | uuid pk | |
| `product_id` | uuid references products on delete cascade | |
| `url` | text not null | |
| `alt` | text not null | voor a11y |
| `sort_order` | smallint not null default 0 | |
| `created_at` | timestamptz | |

Index op `(product_id, sort_order)`.

### RLS-policies
- Alle 4 tabellen: RLS aan
- `sets`: `select for all using (true)` (public read, altijd)
- `products`: `select for all using (is_active = true)` — inactieve producten zijn onzichtbaar voor publiek
- `product_variants`: `select for all using (exists (select 1 from products p where p.id = product_id and p.is_active = true))`
- `product_images`: zelfde pattern als variants
- Alle INSERT/UPDATE/DELETE: **geen** policy → alleen service_role (server) mag schrijven

## Seed-strategie

Seed draait via aparte SQL file `supabase/seed/0001_initial_catalog.sql`. Idempotent (upsert op slug) zodat herhalen veilig is.

**Inhoud (± 15 producten):**

*Sets (8 stuks):*
- SV era: `151`, `Obsidian Flames`, `Paradox Rift`, `Temporal Forces`
- SWSH era: `Crown Zenith`, `Evolving Skies`
- WOTC: `Base Set`
- Japanese: `VSTAR Universe`

*Producten (15):*

Sealed (6):
- 151 Booster Box (EN) — €225 incl
- Obsidian Flames ETB (EN) — €59,95
- Paradox Rift Booster Bundle (EN) — €29,95, sale van €34,95
- Crown Zenith ETB (EN) — €54,95
- Evolving Skies Booster Pack (EN) — €29,95 (1 pack; laatste op voorraad)
- VSTAR Universe Booster Box (JP) — €119,95

Singles raw (5, elk met NM/LP/MP/HP variants):
- Charizard ex (Obsidian Flames, EN)
- Mew ex (151, EN)
- Pikachu V (Crown Zenith, EN)
- Rayquaza VMAX Alt Art (Evolving Skies, EN)
- Charizard Base Set (WOTC, EN) — de bekende

Singles graded (4, unieke stuks):
- Charizard ex PSA 10 (Obsidian Flames)
- Mew ex CGC 9.5 (151)
- Charizard Base Set PSA 9 (WOTC) — prijs €2.500+
- Pikachu Illustrator copy PSA 10 — **skip** (zou te nep voelen); gebruik liever iets bescheidners

Placeholder-**afbeeldingen**: SVG-bestanden gegenereerd met set-code + producttype als tekst op merkkleuren-gradient (bv. "OBF • BOOSTER BOX" op geel/paars blok). Gecommit naar `public/placeholders/`. Geen Pokémon-artwork, geen logos van TPCi, niks downloadbaars. Dit voldoet aan:
- Geen IP-schending (abstracte tekst-placeholder)
- Geen storage-setup nodig
- Reproduceerbaar in git
- Vervangbaar door echte foto's in Fase 3 via admin upload naar Supabase Storage

## Homepage (/)

Sectie-volgorde (top → bottom):

1. **Hero**
   - Brand wordmark groot links, kleine pill "Launch Collection 2026"
   - Heading H1: "Jouw Pokémon TCG thuisbasis" + sub
   - Twee CTA's: "Shop bekijken" (primary, naar /shop) en "Wat is graded?" (ghost, naar /product anchor of klein modal in Fase 6)
   - **Animatie**: abstracte lightning-particles (SVG + Framer Motion) + floating glow-orb op de achtergrond. Particle count: 12 desktop, 6 mobiel, 0 bij prefers-reduced-motion. Particles bewegen licht verticaal + wegfaden. Geen Pokémon-symbolen.

2. **Scroll-gevolgd accent-element**
   - Abstract "vlam" of "lightning streak" in geel/paars dat via Framer Motion `useScroll` + `useTransform` meescrolt
   - Positie varieert per sectie: wijst/hint subtiel naar "Sale", "Nieuw", "Pre-order"
   - Op mobiel: statisch klein icoon in hoek, geen scroll-binding (perf)
   - `prefers-reduced-motion`: verborgen

3. **USP strip** (4 bullets horizontaal)
   - "Snelle verzending vanaf NL", "Kaarten direct uit eigen voorraad", "Veilig betalen met iDEAL", "14 dagen retourrecht"
   - Klein Lucide icoon per USP

4. **Nieuw binnen** (horizontal scroll)
   - ORDER BY products.created_at DESC LIMIT 8
   - Horizontal scroll-snap op mobiel, grid 4-kolom op desktop
   - Product card component

5. **Sale** (grid 3×2)
   - WHERE exists (select 1 from product_variants where compare_at_price_cents > price_cents and product_id = products.id) LIMIT 6
   - Product card toont % korting badge

6. **Shop per set** (4 tegel-links)
   - Top 4 sets op product-count
   - Tegel toont set-naam, era, en aantal producten
   - Links naar /shop?set=<slug>

7. **Pre-orders** (teaser)
   - Leeg in Fase 1 (is_preorder staat false in seed). Sectie toont 3 "binnenkort"-placeholder-cards met grayscale + "Pre-order opent binnenkort" label
   - In Fase 4 wordt dit echte data

8. **Newsletter / waitlist footer reminder**
   - Klein blok: "Mis niks — meld je aan voor de launch-lijst" + link naar /

## /shop

**Lay-out**
- Desktop: linker sidebar (280px) met filters, rechts de grid
- Mobiel: knop "Filters" bovenin die een drawer (shadcn `Sheet` of vergelijkbaar) opent

**Filters**
- Type: radio `alle / sealed / single` (accessory verborgen tot Fase waarin we dat ondersteunen)
- Set: multi-select checkboxes, gegroepeerd per era
- Taal: multi-select (NL/EN/JP/DE)
- Prijsrange: dual slider in €, incl BTW, min/max uit DB
- Conditie/grade: checkbox groep, verschijnt alleen als type=single of alle
- Alleen op voorraad: switch, default uit
- "Reset filters" button

**Sortering** (dropdown rechtsboven grid)
- Nieuwheid (default)
- Prijs oplopend / aflopend (gebaseerd op MIN(price_cents) per product)
- Naam A-Z

**Paginatie**
- 24 producten per pagina
- Klassieke paginatie met pagina-nummers (SEO-friendly), geen infinite scroll
- URL-params: `?q=`, `?type=`, `?set=obsidian-flames,151`, `?lang=en,jp`, `?min=0&max=100`, `?condition=NM,LP`, `?in_stock=1`, `?sort=newest|price_asc|price_desc|name`, `?page=2`
- Server-rendered op basis van searchParams, RSC fetch

**Zoekbalk** (header)
- Input in header redirect naar `/shop?q=...`
- Server-side filter: `ILIKE %q%` op `products.name` en `sets.name`
- Full-text search (tsvector-index staat er) later; Fase 1 is ILIKE voldoende

**Product card componentvul**
- Afbeelding top (aspect 3:4)
- Naam onder, set-badge klein
- Taal-badge (mini vlag of tekst bv. "JP")
- Prijs: **"vanaf €X"** bij singles met >1 variant, **"€X"** bij sealed; sale toont strikethrough + nieuwe prijs + % badge
- Stock indicator: "Op voorraad", "Nog X" (als ≤3), "Uitverkocht"
- Hover op desktop: subtiele tilt + glow (Framer Motion spring)
- Tap op mobiel: navigeer direct

## /product/[slug]

**Lay-out**
- 2-koloms desktop (image gallery links, info rechts), 1 kolom mobiel
- Ademende witruimte, Apple-feel

**Image gallery**
- Hoofd-afbeelding groot
- Thumbnail strip onder (of links op desktop)
- Desktop: hover op hoofd-afbeelding zoomt naar 1.5× met pan
- Mobiel: horizontale swipe tussen images (Embla carousel of Framer Motion `<PanInfo>`)

**Productinfo rechts**
- Breadcrumb: Shop / {set-name} / {product-name}
- Type badge (sealed / single)
- Naam als H1
- Set-link + taal-badge
- Pre-order/nieuw-indicator als relevant
- Beschrijving (paragraaf)

**Variant-selector**
- Alleen zichtbaar als >1 variant
- Conditie → segmented buttons (NM | LP | MP | HP), geselecteerde krijgt gele highlight
- Grade → buttons met bedrijf + grade (PSA 10, PSA 9, CGC 9.5)
- Elke knop toont prijs mini-label (of disabled als out-of-stock)
- Geselecteerde variant toont:
  - Prijs groot (met compare_at-strikethrough als sale)
  - Stock-indicator
  - Cert-nummer (alleen graded) + grading_company

**Actie-knop**
- Primary Pikachu-gele knop: "In winkelwagen"
- In Fase 1 alleen visueel: `onClick` toont `toast("Cart komt in Fase 2 ✨")`
- Disabled als stock == 0

**Gerelateerde producten** (onder de fold)
- Query: same `set_id` eerst, fallback same `type`, LIMIT 4
- Carousel of grid

## Shared components (nieuwe in Fase 1)

- `ProductCard` — consumer in home sections + shop grid
- `ProductGrid` — met skeleton loading
- `VariantSelector` — subcomponent van product detail
- `ImageGallery` — met zoom + swipe
- `PriceDisplay` — "vanaf", sale strike-through, % badge
- `ConditionBadge` / `GradeBadge` — kleurgecodeerd
- `StockIndicator`
- `SearchInput` — in header, enter + submit → /shop?q=...
- `Filters` (server-component orchestratie + client state voor URL-params sync)
- `LightningParticles` / `FloatingOrb` / `ScrollFollower` — abstract animatie-primitives in merkkleuren

## Animaties — regels

- Alles DOM-gebaseerd via Framer Motion; enkel optionele Lottie als ik een licht-gelicensed abstract bestand vind (MIT / CC0) — dan commit ik 't als JSON in `public/lottie/`
- Desktop: volledige particles + parallax + scroll-followers
- Mobiel (< md): particles → max 6, parallax uitgeschakeld, scroll-followers → statisch icoon
- `prefers-reduced-motion`: alle animaties statisch/uitgeschakeld, alleen fade-ins onder 150ms toegestaan
- Geen Pokémon-silhouetten, -symbolen, -typetekens, of herkenbare afgeleide designs
- Particles gebruiken uitsluitend `--brand-yellow` en `--brand-purple` + wit/zwart als contrast

## SEO / metadata

- Homepage: updated metadata (title, description, OG reuse)
- /shop: `robots: index, follow`, dynamic title per filter (bv. "Obsidian Flames producten — Pokemoenoes")
- /product/[slug]: full Product metadata (title = product naam, description = desc, og:image = eerste product_image)
- JSON-LD `Product` structured data komt pas in Fase 6 — in Fase 1 alleen basis-meta

## Out of scope (bewust niet Fase 1)

- Echte cart-toestand, `reserved_stock`-logic (Fase 2)
- Admin CRUD (Fase 3)
- Pre-order betaling (Fase 4)
- Klantaccounts, favorieten (Fase 5)
- JSON-LD Product, sitemap, cookie-banner (Fase 6)
- Zoek met FTS, aggregaties, fuzzy — ILIKE volstaat

## Open ontwerpkeuzes (bevestig of overrule)

1. **Placeholder images = gegenereerde SVG's in `public/placeholders/`** i.p.v. externe service (placehold.co) of Supabase Storage. Reden: reproduceerbaar, geen netwerkcalls, geen legal-footprint. Alternatief als je wél externe wilt: zeg het.

2. **Uniform variants-model** (ook sealed krijgt 1 variant-rij met `variant_type='none'`). Wijkt af van CLAUDE.md. Voordeel: één query-pad voor prijs/stock. Nadeel: sealed heeft een "meta"-rij. Als je dit liever niet wilt: dan split ik, maar dat maakt card-logica lelijker.

3. **"Nieuw binnen" criterium** = `ORDER BY created_at DESC LIMIT 8`. Niet gebaseerd op `is_featured`. Als je liever handmatig beheert welke producten hier komen: zeg het, dan gebruik ik `is_featured`. **Fase 3-uitbreiding (bevestigd door eigenaar):** admin krijgt mogelijkheid om producten handmatig te pinnen via `is_featured`; query wordt dan `ORDER BY is_featured DESC, created_at DESC LIMIT 8`.

4. **Pricing display op card** = "vanaf €X" voor singles met meerdere varianten. Alternatief: "€12–€45" range. Mijn voorkeur: "vanaf", schoner. Prijs-range vraagt smallere varianten in UI.

5. **Related products fallback** — als product geen set heeft (vintage WOTC zonder set_id): gebruik `same type`. OK?

6. **Zoek-input** staat permanent in header of komt als icon-knop die een overlay opent? Mijn voorkeur: permanent in header op ≥md, icon-knop + overlay op mobiel. Akkoord?

7. **Pre-orders teaser** met drie statische "binnenkort"-cards. Alternatief: sectie helemaal verbergen als er 0 pre-orders zijn. Mijn voorkeur: teaser tonen — zet verwachting dat pre-orders straks komen. Akkoord?

## Done criteria

- Alle 4 tabellen bestaan, RLS-policies actief, 15 producten gezaaid
- Homepage toont alle 8 secties, animaties draaien 60fps op desktop en degraderen correct op mobiel/reduced-motion
- /shop laat alle 15 producten zien met werkende filters (alle combinaties), sortering en paginatie. URL-params reflecteren filters.
- /product/[slug] werkt voor minimaal 1 sealed, 1 single met condities, 1 graded. Variant-selector toont juiste prijs/stock. "In winkelwagen" toont toast.
- Zoeken via header redirect naar /shop?q=, resultaten filterend op naam
- Gerelateerde producten tonen onder productpagina
- `npm run lint` + `npm run build` groen
- Geen Pokémon-IP-inhoud in animaties (alleen abstract in merkkleuren)
- `prefers-reduced-motion`: alle animaties gestopt / statisch

## Risico's / bekend-niet-ideaal

- Aspectratio van placeholder SVG's moet matchen met echte productfoto's straks — ik gebruik 3:4 standaard (boosterboxen en kaarten in sleeve zijn beide rond daarin)
- `tsvector`-index wordt voorbereid maar nog niet gebruikt tot Fase 6; kleine ruimte-winst als we 'm later toevoegen — maar is triviaal, dus nu meteen erin
- Seed-data heeft realistisch prijsindicaties; wijk niet 10× af van marktprijs. Je corrigeert ze in Fase 3.
