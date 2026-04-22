# Fase 0 — Project setup + Coming Soon pagina

**Datum:** 2026-04-22
**Status:** Goedgekeurd door eigenaar, klaar voor implementatieplan
**Volgende stap:** `writing-plans` skill voor gedetailleerd stappenplan

---

## Doel

Werkende Next.js 15 app live op Vercel met:

- Een coming-soon pagina (licht/donker thema, brand-identiteit Pokemoenoes)
- E-mailopname in `launch_waitlist` (Supabase) met AVG-consent
- Rate limit op de waitlist-endpoint (5/min per IP)
- OG meta tags + OG image voor nette social preview
- CI-deploy via GitHub → Vercel

## Scope

**In scope**
- Next.js 15 App Router + TypeScript strict
- Tailwind v4 + shadcn/ui primitives (`button`, `input`, `checkbox`, `label`, `sonner`)
- `next-themes` (system default, localStorage persist, toggle rechtsboven)
- Supabase client setup (server + service-role)
- DB-migratie `launch_waitlist` + `rate_limit_events`
- API route `POST /api/waitlist` met Zod-validatie, lowercased-email dedup, rate limit
- Coming-soon pagina: brand mark, hero tekst, waitlist-form, zwevende Poké-ball (Framer Motion, reduced-motion aware)
- `opengraph-image.tsx` + `twitter-image.tsx` via Next.js `ImageResponse`
- `.env.local.example` + gedocumenteerde env-variabelen
- Vercel deploy + smoke test

**Out of scope (komt later)**
- Mollie, Resend, Lottie, Zustand, CallMeBot, Sentry
- Admin UI voor de waitlist
- Double opt-in / bevestigingsmail
- Eigen domein koppelen (eind van project)

## Architectuur

```
/app
  layout.tsx              # ThemeProvider + font + metadata
  page.tsx                # server component: coming soon
  globals.css             # Tailwind v4 + CSS vars (light + dark)
  opengraph-image.tsx     # 1200x630 OG via ImageResponse
  twitter-image.tsx       # reuse same renderer
  /api/waitlist/route.ts  # POST handler
/components
  /ui                     # shadcn primitives
  theme-provider.tsx
  theme-toggle.tsx
  waitlist-form.tsx       # RHF + Zod, client
  brand-mark.tsx          # SVG wordmark
  floating-pokeball.tsx   # Framer Motion, client, reduced-motion aware
/lib
  /supabase/server.ts     # cookie-aware server client
  /supabase/admin.ts      # service-role client (server-only)
  /validation/waitlist.ts # Zod schema
  rate-limit.ts           # DB-gebaseerde limiter
/supabase/migrations/20260422000000_launch_waitlist.sql
/public/favicon.ico
.env.local.example
```

## Database

Migratie `20260422000000_launch_waitlist.sql`:

**`launch_waitlist`**
- `id uuid pk default gen_random_uuid()`
- `email text not null unique` — in API genormaliseerd naar lowercase vóór insert
- `consent_given_at timestamptz not null`
- `created_at timestamptz not null default now()`
- Check constraint op email-regex als vangnet
- RLS aan, geen publieke policies (alleen service-role via server)

**`rate_limit_events`**
- `id bigserial pk`
- `ip text not null`
- `route text not null`
- `created_at timestamptz not null default now()`
- Index op `(ip, route, created_at desc)`
- RLS aan, geen publieke policies

## API — `POST /api/waitlist`

1. Parse body met Zod: `{ email: z.string().email(), consent: z.literal(true) }`
2. IP uit `x-forwarded-for` (Vercel)
3. Rate limit via `rate_limit_events`: count rijen laatste 60s waar `ip = ?` en `route = 'waitlist'`. ≥5 → 429. Anders: insert nieuwe rij, ga door.
4. Insert in `launch_waitlist` (lowercased email). Unique-violation → stil als success behandelen (voorkomt e-mail enumeration).
5. 200 `{ ok: true }` bij happy path. Errors server-side loggen, geen details naar client.

## Frontend

**Theming**
- CSS variables in `globals.css`: `--background`, `--foreground`, `--accent`, `--accent-secondary`, `--border`
- Dark: bg `#0A0A0F`, accent `#FFD60A`, secondary `#A855F7`, text `#F5F5F7`
- Light: bg `#FAFAF7`, accent `#F5B800`, secondary `#7C3AED`, text `#0A0A0F`
- `next-themes`: attribute `class`, defaultTheme `system`, enableSystem

**Pagina**
- Brand mark (inline SVG wordmark)
- Hero: "Binnenkort verkrijgbaar" + 1-zin subtekst
- Waitlist form: email + consent checkbox + submit → na success toon succesboodschap
- Floating pokeball: Framer Motion loop, `prefers-reduced-motion` respecteert statische weergave, op mobiel verborgen of statisch
- Theme toggle absolute rechtsboven, aria-label, icon cross-fade
- Kleine footer: "© Pokemoenoes {year}"

**OG image**
- `app/opengraph-image.tsx` met Next.js `ImageResponse` (1200x630, near-black bg, gele/paarse accent-blob, wordmark + "Binnenkort verkrijgbaar")

## Environment variables

`.env.local.example` (committed, lege waardes):

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_APP_URL=
```

Productie-waardes in Vercel dashboard, niet in code. `NEXT_PUBLIC_APP_URL` start als Vercel-URL, wordt bij launch omgezet naar `pokemoenoes.nl` (of definitief domein).

## Deploy

1. Lokale `npm run build` moet groen
2. GitHub repo (privé aanbevolen) — eigenaar maakt aan, claude pusht
3. Vercel importeert repo, env-vars ingevuld, auto-deploy per push op `main`
4. `NEXT_PUBLIC_APP_URL` in Vercel zetten op definitieve preview-URL na eerste deploy → redeploy → OG tags correct

## Prerequisites (door eigenaar te leveren)

- Supabase project (regio `eu-central-1` Frankfurt) — `URL`, `anon key`, `service_role key`
- GitHub repo `pokemoenoes` (leeg) — URL of `gh` CLI toestemming
- Vercel account gekoppeld aan GitHub
- Node 22 LTS lokaal (bevestigen met `node -v`)

## Done criteria

- Vercel-URL toont coming-soon pagina, licht/donker toggle werkt
- Submit met geldig e-mail → success boodschap, rij verschijnt in `launch_waitlist`
- Dubbele submit met zelfde e-mail → success boodschap, geen extra rij
- 6e submit in < 1 min vanaf zelfde IP → 429 / vriendelijke foutmelding
- OG-preview klopt op opengraph.xyz (title, description, image)
- Lighthouse perf ≥ 90, a11y ≥ 95 op de pagina
- `prefers-reduced-motion`: animatie staat uit

## Beslissingen + rationale

- **Supabase-tabel voor rate limit** i.p.v. Upstash Redis: geen extra service/account in Fase 0. Ruilen we eventueel later in voor betalings- of cart-endpoints waar throughput groter is.
- **Altijd success bij duplicaat** i.p.v. "bestaat al"-melding: voorkomt enumeratie-aanvallen.
- **Geen `/src` map**: consistent met `CLAUDE.md`.
- **OG image via `ImageResponse`** i.p.v. statische PNG: blijft bij merk-iteratie in sync met code, geen designtool nodig.
- **Framer Motion i.p.v. Lottie in Fase 0**: kleinere bundel, Lottie komt terug in Fase 1 voor de hero.
