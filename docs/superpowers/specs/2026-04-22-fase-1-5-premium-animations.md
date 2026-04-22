# Fase 1.5 — Premium Animations + Chase Cards (Enhancement Sprint)

**Datum:** 2026-04-22
**Positie:** tussen Task 13 (homepage compose) en Task 14 (/shop) van Fase 1
**Status:** Concept, wacht op eigenaar-akkoord

---

## Diagnose — asChild error

**Root cause gevonden in `components/ui/button.tsx`:**

shadcn's `init -d` heeft de `base-nova`-preset geïnstalleerd die gebruikmaakt van **Base UI** (`@base-ui/react/button`), niet Radix Slot. Base UI's Button support `asChild` **niet**; het gebruikt de `render` prop pattern in plaats daarvan. Mijn code gebruikt op 4 plaatsen `<Button asChild><Link>...</Link></Button>` — die `asChild` prop lekt door naar Base UI's Button die ermee niet overweg kan, wat de console-warning/error genereert.

**Fix:** vervang `asChild` pattern door Base UI's `render` prop. Voorbeeld:

```tsx
// vóór (kapot)
<Button asChild size="lg"><Link href="/shop">Shop bekijken</Link></Button>

// na (werkt met Base UI)
<Button render={<Link href="/shop" />} size="lg">Shop bekijken</Button>
```

Plekken waar `asChild` nu staat:
- `components/home/hero.tsx` (2×)
- `components/home/waitlist-reminder.tsx` (1×)
- `components/home/shop-by-set.tsx` (nope — dat gebruikt `<Link>` direct, geen Button)
- Geen elders in codebase (search bevestigt dit).

---

## Scope

Alles wat hieronder staat landt in een reeks commits tussen Task 13 en Task 14. Geen van de /shop of /product pagina-werk komt in scope; die volgen na deze sprint.

### 1. Animation upgrade (vervang bestaande primitives)

**A. `ParticleField`** (vervangt `LightningParticles`)
- Canvas-based, 100 particles desktop / 40 mobiel
- Kleuren random verdeeld uit: `#FFD60A` (geel), `#A855F7` (paars), `#FF006E` (hot pink), `#FFFFFF` (wit)
- Particle size 0.5–2.5px, glow via `ctx.shadowBlur` 6-12
- Snelheid ±0.4 in x en y, wrap bij canvas-randen (geen bounce — minder aandacht)
- **Mouse push**: binnen 120px radius duwt van cursor af met `dx/dist * 0.8`
- **Connecting lines**: lijnen tussen particles die < 60px uit elkaar zitten; alpha = `(60 - dist) / 60 * 0.15`, kleur geel; "spinnenweb" feel
- RAF-loop, cleanup op unmount
- `prefers-reduced-motion`: geen render
- Respecteert `window.devicePixelRatio` zodat het scherp blijft op retina

**B. `MultiOrb`** (vervangt `FloatingOrb` singular)
- 3 orbs: geel 360px, paars 440px, hot pink 200px
- Posities: geel linksboven, paars rechtsonder van hero, pink iets achter het centrum
- Animaties desync: 9s / 11s / 13s loops, verschillende eased bewegingen (translate X en Y, géén rotate deze keer)
- Opacity 0.25–0.40, blur 60–90px
- `prefers-reduced-motion`: statisch (geen motion.div, gewoon div)

**C. `HolographicCard`** (nieuw wrapper-component)
- Wraps existing ProductCard zonder structuur te breken
- Parent: `perspective: 1200px`, card: `transform-style: preserve-3d`
- `mousemove` handler:
  - `rotateX` = mapped mouseY (−18deg naar +18deg)
  - `rotateY` = mapped mouseX (+18deg naar −18deg) (inverse voor natuurlijk voelen)
  - `scale(1.06)`
  - `transition: transform 50ms` voor smoothness, maar niet te lang (anders laggy)
- Twee overlay `<div>`s binnen de card:
  1. **Glans strip**: `linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.6) 50%, transparent 70%)`, `mix-blend-mode: overlay`, horizontale positie schuift op basis van mouse X (`transform: translateX(...)`)
  2. **Rainbow sheen**: `conic-gradient(from 0deg, #ff006e, #ffd60a, #06ffa5, #00b4d8, #a855f7, #ff006e)`, `mix-blend-mode: color-dodge`, opacity 0 default → 0.3 op hover
- `mouseleave`: reset met `transition: transform 150ms` naar neutral
- **Mobiel** (`pointer: coarse` media query): geen 3D tilt, alleen `active:scale(0.97)` voor tap feedback
- `prefers-reduced-motion`: geen tilt, geen holo sheen; wel gewone `hover:-translate-y-0.5` lift
- Apply op: `ProductCard` (alle instances) — homepage sections krijgen het dus direct, /shop & /product later

**D. `AnimatedHeaderBg`** (nieuw)
- Een soft gele glow orb (240px, `blur-3xl`, opacity max 0.15) die `translateX(-20% → 120%)` loopt in 20s, `ease-in-out`, infinite
- Positie: absolute achter header content, binnen header-container; `overflow: hidden` op header
- GPU-accel via `transform`, geen `left`
- `prefers-reduced-motion`: orb staat stil in het midden
- Mag navigatie-tekst niet overstemmen — kleur/opacity zo tuned dat blur + backdrop filter het subtiel houden

### 2. Chase Cards feature

**Nieuwe tabel `chase_cards`**:

```sql
create table public.chase_cards (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  card_name text not null,
  variant text,
  psa10_price_cents integer not null check (psa10_price_cents > 0),
  image_url text,
  rank smallint not null default 1,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index chase_cards_product_rank_idx on public.chase_cards (product_id, rank);
alter table public.chase_cards enable row level security;
create policy "chase_cards_public_read_active" on public.chase_cards for select using (
  exists (select 1 from public.products p where p.id = product_id and p.is_active = true)
);
```

**Seed**: `supabase/seed/0002_chase_cards.sql`, idempotent (where-not-exists). Voor elk van de 6 sealed producten 3-5 chase cards met realistische PSA10 richtprijzen (2026 marktdata approximaties). Placeholder-image per chase card: hergebruik bestaande product-SVG's of genereer nieuwe abstract chase-card SVG's met rainbow-rand.

Concrete seed-inhoud (richtprijzen in € PSA10):

| Product | Chase cards (rank, prijs) |
|---|---|
| 151 Booster Box | Charizard ex SIR €350, Mew ex SIR €180, Venusaur ex SIR €130, Blastoise ex SIR €110, Alakazam ex SIR €70 |
| Obsidian Flames ETB | Charizard ex SIR €200, Pidgeot ex SIR €110, Absol ex €60, Onix (teal mask) €45 |
| Paradox Rift Bundle | Roaring Moon ex SAR €180, Iron Valiant ex SAR €120, Gardevoir ex SAR €95 |
| Crown Zenith ETB | Giratina VSTAR Gold €180, Pikachu GG €130, Lugia GG €110, Rayquaza VMAX Gold €95 |
| Evolving Skies Pack | Umbreon VMAX Alt Art €700, Rayquaza VMAX Alt Art €280, Sylveon VMAX Alt Art €240, Dragonite V Alt Art €90 |
| VSTAR Universe (JP) | Charizard VSTAR UR €170, Espeon VMAX SAR €140, Mewtwo VSTAR UR €130, Lucario VSTAR SAR €75 |

Totaal: 26 chase cards rijen.

**UI — `ProductCard` (voor sealed met chase cards)**:
- Kleine bliksem-badge linksonder op het image-blok: `⚡` icon + "chase cards" text, achter licht merk-gekleurde pill
- Op desktop hover: floating popover rechts van de card toont top 3 chase cards (card name + PSA10 prijs)
- Popover gebruikt shadcn `HoverCard` (nog te installeren)

**UI — `/product/[slug]` voor sealed box** (wordt gebouwd in Task 15 van Fase 1):
- Sectie "Wat kun je pullen?" onder product-info
- Grid van alle chase cards gesorteerd op `rank`
- Per chase card: image, card_name, variant badge, PSA10 prijs (groot)
- Disclaimer: "Richtprijzen PSA10, exclusief slabbing kosten. Marktprijs wisselt."
- Chase cards fetcher komt er nu bij zodat Task 15 het direct kan gebruiken

---

## Task breakdown

Zes taken. Stop-momenten gemarkeerd met 🙋.

### Task A: Fix asChild error
- Vervang alle `Button asChild` door Base UI's `render` prop in hero + waitlist-reminder
- Start dev server, verifieer geen errors in dev log (`Failed to compile` / `Invalid prop`)
- Commit
- 🙋 **Checkpoint 1**: jij bevestigt dat console clean is in browser DevTools

### Task B: ParticleField vervangt LightningParticles
- Create `components/animations/particle-field.tsx` (canvas-based)
- Verwijder `components/animations/lightning-particles.tsx`
- Update `components/home/hero.tsx` to import ParticleField
- Commit

### Task C: MultiOrb vervangt FloatingOrb singular
- Breid `components/animations/floating-orb.tsx` uit OF vervang door nieuwe `components/animations/multi-orb.tsx`
- Update Hero en potentieel andere homepage sections
- Commit

### Task D: HolographicCard + ProductCard integratie
- Create `components/catalog/holographic-card.tsx` (client component)
- Modify `components/catalog/product-card.tsx` om HolographicCard te wrappen
- Commit

### Task E: AnimatedHeaderBg
- Create `components/layout/animated-header-bg.tsx`
- Modify `components/layout/header.tsx` om het te renderen
- Commit

### Task F: Upgrade-checkpoint
- 🙋 **Checkpoint 2**: volledige visuele check op homepage
  - Particles zichtbaar + mouse push werkt + spinnenweb lijnen
  - 3 orbs bewegen asynchroon
  - Holographic tilt op product cards bij hover
  - Header glow zichtbaar maar niet storend
  - Geen performance drops
  - `prefers-reduced-motion` respecteert alles (DevTools → Emulate CSS media feature → prefers-reduced-motion: reduce)

### Task G: chase_cards migratie
- Create `supabase/migrations/20260422110000_chase_cards.sql`
- 🙋 **Checkpoint 3**: jij draait in Supabase Studio

### Task H: chase_cards seed
- Create `supabase/seed/0002_chase_cards.sql`
- 🙋 **Checkpoint 4**: jij draait in Supabase Studio

### Task I: Chase cards UI (card badge + HoverCard popover)
- Install shadcn `hover-card`
- Create `components/catalog/chase-cards-badge.tsx` + popover
- Extend fetchers met `getChaseCardsForProduct(productId)`
- Modify `ProductCard` om badge te tonen voor producten met chase cards
- Voor detail-page sectie: create `components/catalog/chase-cards-section.tsx` — wordt in Task 15 van originele Fase 1 gebruikt, maar we bouwen 'm nu vast
- Commit
- 🙋 **Checkpoint 5**: eindcheck homepage met alle enhancements; "Nieuw binnen" productkaarten met sealed-boxen tonen bliksem-badge, hover toont popover met top 3 chase cards

### Na deze sprint
Door naar originele Task 14 (/shop) en Task 15 (/product), waar HolographicCard automatisch op alle product cards werkt en de chase cards sectie op sealed detail-pages verschijnt.

---

## Libraries nog te installeren

- Géén extra voor particles/orbs/holo (alles pure Framer Motion + CSS)
- `@radix-ui/react-hover-card` via `npx shadcn@latest add hover-card`

## Performance budget

- ParticleField: RAF met ≤100 particles + 60px connection threshold = ~hoogstens 100×N nabije checks. Op 60fps = ~6000 ops/frame. Goed onder 16ms op moderne laptops. Als FPS onder 55 zakt: reduce to 60 particles.
- HolographicCard: per hover 1 card tegelijk, mousemove throttled naar RAF. Verwaarloosbaar.
- Multi-orb: 3 motion.div's met blur + transform. GPU-accel via `will-change: transform`. Blur is duur maar statisch genoeg.
- AnimatedHeaderBg: 1 orb met 20s translateX. Triviaal.

## Out of scope

- Lottie file (blijft weg tot we een legit CC0 animatie vinden)
- Chase cards admin UI (Fase 3)
- Prijsupdates scheduler (Fase 6+)
- JSON-LD / SEO voor chase cards (nooit — interne feature)

## Done criteria

- Console schoon (geen asChild warning)
- Particles met mouse-push + connecting lines visueel zichtbaar
- 3 orbs asynchroon
- Product cards kantelen in 3D op hover (desktop), tap-scale op mobiel
- Header heeft subtiel bewegende glow
- `chase_cards` tabel in Supabase, 26 rijen gezaaid
- Sealed product cards tonen "⚡ chase cards" badge
- Hover op zo'n badge → popover met top 3 chase cards
- `prefers-reduced-motion`: alle upgraded animaties zijn statisch
- `npm run lint` + `npm run build` groen
- Homepage blijft > 90 Lighthouse performance (of geef eerlijke uitslag terug)
