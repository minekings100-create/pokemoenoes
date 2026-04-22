# Pokémon Shop — Project Context

Pokémon TCG webshop gericht op de Nederlandse markt. Verkoopt sealed products (boosterboxen, packs, tins) en losse kaarten (raw én graded).

## Tech stack (vaststaand)

- **Framework**: Next.js 16 (App Router) + TypeScript strict mode
- **Styling**: Tailwind CSS v4 + shadcn/ui
- **Database**: Supabase (Postgres)
- **Auth**: Supabase Auth (email + Google OAuth voor klanten, email voor admin)
- **Storage**: Supabase Storage (productfoto's)
- **Payments**: Mollie (iDEAL primair, creditcard + Bancontact secundair)
- **Email**: Resend (transactioneel)
- **Animaties**: Framer Motion + Lottie (lottie-react)
- **Forms**: React Hook Form + Zod
- **Cart state**: Zustand
- **Hosting**: Vercel (main branch = production, PRs = preview)
- **WhatsApp notificaties**: CallMeBot API
- **Error tracking**: Sentry

## Code conventies

- TypeScript strict mode — geen `any` tenzij met duidelijke reden
- Server Components by default, alleen "use client" waar state/events nodig zijn
- shadcn/ui components gebruiken boven custom waar mogelijk
- Forms altijd React Hook Form + Zod validatie
- Error handling: nooit errors stil inslikken, altijd naar gebruiker tonen met vriendelijke boodschap
- Comments in Engels, gebruikersgerichte tekst in Nederlands
- Geen inline styles — Tailwind classes of shadcn variants

## File structuur

```
/app
  /(shop)          # publieke shop routes
    /page.tsx      # homepage
    /shop          # productoverzicht
    /product       # product detail
    /cart          # winkelwagen
    /checkout      # checkout flow
    /account       # klantaccount
    /order         # order bevestiging + tracking
  /(admin)         # admin dashboard (protected)
    /dashboard
    /products
    /orders
    /customers
  /api             # API routes (webhooks, server actions)
    /webhooks
      /mollie      # Mollie payment webhook
/components
  /ui              # shadcn primitives
  /shop            # shop-specifieke components
  /admin           # admin-specifieke components
/lib
  /supabase        # DB client setup (server + client)
  /mollie          # Mollie integratie
  /email           # Resend templates
  /whatsapp        # CallMeBot helper
  /inventory       # voorraadreservering logica
  /invoice         # PDF factuur generatie
/supabase
  /migrations      # DB migratie files
```

## Kritieke business rules

### 1. Voorraadreservering — MUST WORK
- Bij "toevoegen aan winkelwagen": reserveer stock in DB met timestamp
- Reservering vervalt na 15 minuten
- Check bij checkout submit opnieuw of stock beschikbaar
- Bij betaling: converteer reservering naar verkoop
- Dit voorkomt oversells op zeldzame singles — kritiek!

### 2. Mollie webhook security
- Altijd Mollie webhook signature verifiëren
- Payment status NOOIT van client-side vertrouwen
- Alleen webhook mag order status naar "paid" zetten
- Idempotent handlen (webhooks kunnen dubbel komen)

### 3. BTW (Nederlands)
- Alle getoonde prijzen zijn inclusief 21% BTW
- Checkout toont BTW-bedrag apart
- Factuur PDF toont: exclusief bedrag, BTW bedrag (21%), totaal
- Voor EU-klanten buiten NL: BTW-regels checken bij expansie (v2)

### 4. Product model
Sealed products:
- Eén rij in `products` tabel
- Voorraad als integer

Losse kaarten (raw):
- `products` rij voor de kaart
- `product_variants` rijen voor elke conditie (NM / LP / MP / HP)
- Elke variant heeft eigen voorraad en prijs

Graded kaarten:
- `products` rij voor de kaart
- `product_variants` rijen voor elke grade (PSA 10, PSA 9, CGC 9.5, etc.)
- Elke gegradeerde kaart is doorgaans uniek (voorraad 1)
- Grade certificate nummer opslaan per variant

### 5. Order statussen
`pending` → `paid` → `processing` → `shipped` → `delivered`  
Aparte state: `cancelled`, `refunded`

Altijd audit log bijhouden in `order_events` tabel.

### 6. Pre-orders
- `is_preorder` boolean op product
- `release_date` field
- Pre-order items direct factureren maar niet verzenden
- Bij release datum: admin krijgt reminder om te versturen

## Environment variables

Benodigd in `.env.local` (lokaal) en Vercel dashboard (productie):

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=  # server-only, nooit naar client

# Mollie
MOLLIE_API_KEY=  # test_ prefix voor test, live_ voor productie

# Resend
RESEND_API_KEY=
RESEND_FROM_EMAIL=

# CallMeBot WhatsApp
CALLMEBOT_PHONE=
CALLMEBOT_APIKEY=

# App
NEXT_PUBLIC_APP_URL=  # bijv. https://pokemonshop.nl

# Sentry (optioneel)
SENTRY_DSN=
```

## Commands

- `npm run dev` — lokaal ontwikkelen (http://localhost:3000)
- `npm run build` — productie build testen
- `npm run lint` — linting
- `npx supabase migration new [naam]` — nieuwe migratie
- `npx supabase db push` — migraties uitvoeren

## Testen

- Mollie test iDEAL: gebruik test API key, elke bank werkt in sandbox
- Test webhooks lokaal: gebruik ngrok of Vercel preview deployments
- Test e-mails: Resend heeft test mode met inbox preview

## Deployment

- Main branch → productie op Vercel
- Feature branches → preview deployment per branch
- Environment variables in Vercel dashboard, niet in code
- Migraties handmatig uitvoeren voor productie deploy

## Wat is OFF-LIMITS

- Geen Stripe gebruiken (iDEAL prioriteit, Mollie beter voor NL)
- Geen features buiten huidige fase toevoegen
- Geen nieuwe libraries zonder vooraf af te stemmen
- Geen `.env` files committen
- Geen data hardcoden — alles uit DB
- Geen API keys in client-side code
- Niet meer dan één database query per request waar mogelijk — gebruik joins/views

## Werkwijze met Claude Code

- Altijd eerst plan voorstellen voordat grote wijzigingen worden gemaakt
- Na elke werkende fase: commit naar GitHub
- Bij bugs: eerst diagnosticeren, dan pas fixen (geen random probeersels)
- Gebruik Context7 MCP voor up-to-date library docs
- Gebruik Chrome DevTools MCP om UI echt te testen na wijzigingen
- Bij twijfel over scope: stop en vraag
