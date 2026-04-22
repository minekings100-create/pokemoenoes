# Pokémon Shop — Claude Code Playbook

Dit is je complete draaiboek om een Pokémon webshop te bouwen met Claude Code. Alles is stap voor stap — je hoeft zelf geen code te schrijven, alleen te kopiëren/plakken en beslissingen te maken.

---

## Voordat je begint — accounts aanmaken

Maak deze accounts aan *voordat* je Claude Code opent. Dit bespaart je veel onderbrekingen later. De Mollie verificatie duurt 1-2 werkdagen, dus begin daar als eerste mee.

**Verplicht:**
- [ ] **KvK-inschrijving** (als je die nog niet hebt) — vereist voor Mollie
- [ ] **Mollie account** ([mollie.com](https://mollie.com)) — kies "Nederland", voeg je KvK toe. Duurt 1-2 dagen voor verificatie. Begin hier NU mee.
- [ ] **Supabase account** ([supabase.com](https://supabase.com)) — gratis tier is genoeg om te beginnen
- [ ] **Vercel account** ([vercel.com](https://vercel.com)) — koppel aan je GitHub
- [ ] **GitHub account** ([github.com](https://github.com)) — voor versiebeheer
- [ ] **Resend account** ([resend.com](https://resend.com)) — voor transactionele e-mails (gratis tier: 3000 mails/maand)
- [ ] **Domeinnaam** kopen (bijv. via TransIP of Namecheap) — bijvoorbeeld `jouwpokemonshop.nl`

**Optioneel maar aangeraden:**
- [ ] **Sentry account** — error tracking in productie (gratis tier)
- [ ] **CallMeBot** WhatsApp API instellen ([callmebot.com/blog/free-api-whatsapp-messages](https://www.callmebot.com/blog/free-api-whatsapp-messages/)) — gratis WhatsApp notificaties

---

## Claude Code setup

### 1. Installeer Claude Code
Volg de officiële instructies op de Anthropic site. Zorg dat je ingelogd bent op je Claude account.

### 2. MCP servers installeren
Open Claude Code en voeg deze MCPs toe (in je settings of via `claude mcp add`):

| MCP | Waarvoor | Prioriteit |
|-----|----------|------------|
| **Supabase** | Database beheren vanuit Claude | Must-have |
| **GitHub** | Commits, PRs, issues | Must-have |
| **Vercel** | Deployments en logs | Must-have |
| **Context7** | Up-to-date docs van Next.js/Mollie/Supabase | Must-have |
| **Chrome DevTools** | Claude kan je site testen in browser | Must-have |
| **Sentry** | Error tracking (als je Sentry gebruikt) | Nice-to-have |

### 3. Project map aanmaken
```bash
mkdir pokemon-shop
cd pokemon-shop
claude
```

### 4. Drop `CLAUDE.md` in je project
Nadat Claude Code het project heeft geïnitialiseerd, zet je de meegeleverde `CLAUDE.md` file in de root. Claude leest die automatisch elke sessie.

---

## Master brief — plak dit als eerste bericht in Claude Code

Dit is je "opening move". Dit bericht legt het hele project uit. Pas alleen `[NAAM VAN JE SHOP]` aan.

```
Ik wil een Pokémon TCG webshop bouwen gericht op de Nederlandse markt. Ik verkoop sealed products (boosterboxen, packs, tins) én losse kaarten (raw én graded). Ik heb weinig code-ervaring, dus jij doet het implementatiewerk. Stel gerust vragen als iets onduidelijk is.

# Tech stack (vaststaand — niet afwijken)
- Next.js 15 (App Router) + TypeScript strict mode
- Tailwind CSS v4 + shadcn/ui
- Supabase (Postgres + Auth + Storage + Realtime)
- Mollie voor betalingen (iDEAL primair)
- Framer Motion voor animaties, Lottie voor complexe Pokémon animaties
- Resend voor transactionele e-mails
- React Hook Form + Zod voor forms
- Zustand voor cart state
- Vercel voor hosting
- CallMeBot voor WhatsApp notificaties

# Scope v1 (in volgorde van prioriteit)
1. Mooie UX met animaties — vuurspuwende Pokémon op homepage, scroll-gevolgde Pokémon die naar secties wijst, hover-effecten op producten
2. Admin dashboard — producten CRUD, voorraadbeheer, orderoverzicht, low-stock alerts, CSV bulk import
3. Pre-orders & back-in-stock waitlist met e-mail notificaties
4. Klantaccounts + orderhistorie
5. SEO — sitemap, meta tags, product structured data, snelle LCP

# Kritieke business rules
- Voorraad MOET gereserveerd worden bij "in winkelwagen" met 15-min timeout (anders oversells op zeldzame kaarten)
- Sealed products: alleen voorraadaantal. Singles: één rij per conditie (NM/LP/MP/HP) of grade (PSA 10, PSA 9, CGC 9.5, etc.)
- Alle prijzen inclusief 21% BTW
- BTW-factuur als PDF per e-mail bij elke betaalde order
- 14 dagen retourrecht (Nederlandse wet)
- AVG cookie consent banner verplicht

# Animatie richtlijnen
- Homepage hero: Lottie animatie van vuurspuwende Pokémon
- Scroll-getriggerd: vliegende/rennende Pokémon volgt scroll naar beneden, wijst naar sale, nieuw, pre-order secties
- Performance eerst — geen 60fps drops, lazy-load zware animaties
- Mobiel: simpelere of uitgeschakelde zware animaties
- Geen rommelige/kinderachtige feel — denk Apple meets Pokémon Center

# Nederlandse juridische must-haves
- AVG cookie consent banner
- Privacybeleid, algemene voorwaarden, retourvoorwaarden pagina's
- BTW-inclusieve prijzen
- KvK-nummer en BTW-nummer in footer
- BTW-factuur bij elke betaalde order

# Wat NIET doen
- Niet direct beginnen met coderen — eerst architectuur voorstellen en goedkeuring vragen
- Geen Stripe gebruiken (iDEAL is een must, Mollie is beter voor NL)
- Geen features buiten bovenstaande scope in v1 (geen loyalty, geen meertaligheid, geen live chat)
- Geen API keys committen — alles via .env
- Geen data hardcoden — alles uit DB

# Hoe we werken
We werken fase voor fase. Elke fase moet apart testbaar en deploybaar zijn. Na elke fase pauzeer je en laat je mij eerst verifiëren voordat we verder gaan.

We beginnen met Fase 0: projectstructuur, Supabase koppeling, en een lege "coming soon" pagina live op Vercel.

Stel eerst je plan voor Fase 0 voor en wacht op mijn goedkeuring voordat je code schrijft.
```

---

## Fase 0 — Project setup (1-2 uur)

**Doel:** werkende Next.js project, gekoppeld aan Supabase en Vercel, met een "coming soon" pagina live.

Nadat Claude zijn plan heeft voorgesteld en jij akkoord bent, zeg simpelweg:

> "Akkoord. Ga verder."

**Wat je moet doen:**
- API keys toevoegen aan `.env.local` als Claude erom vraagt (Supabase URL, Mollie test key, Resend key)
- Als Claude om deployment vraagt: login bij Vercel via browser
- Controleer dat je site live staat op Vercel URL

**Klaar wanneer:** coming-soon pagina is live op een Vercel URL én je kunt naar Supabase dashboard kijken en daar een database zien.

---

## Fase 1 — Catalogus + Homepage met animaties (4-8 uur)

Plak dit in Claude Code als Fase 0 klaar is:

```
Fase 0 is getest en werkend. We gaan door naar Fase 1: productcatalogus + homepage met animaties.

Scope van deze fase:
- Database schema voor: products, product_variants (voor conditions/grades), categories, product_images
- Seed data: 10 sealed products + 15 losse kaarten met verschillende condities als voorbeeld
- Homepage met:
  - Hero sectie met Lottie animatie van vuurspuwende Pokémon
  - "Nieuw binnen" sectie
  - "Sale" sectie
  - "Pre-order" sectie (leeg placeholder voor nu)
  - Scroll-getriggerde Pokémon die meebeweegt en naar secties wijst (Framer Motion)
- Productoverzicht pagina (/shop) met filters: set, conditie, prijsrange, taal
- Product detail pagina met:
  - Image gallery (meerdere foto's, zoom)
  - Condition/grade selector voor singles
  - Voorraadindicator ("Nog 2 beschikbaar")
  - "In winkelwagen" knop (visueel alleen — cart functionaliteit komt in Fase 2)
- Zoekbalk in header
- Responsive — mobiel-first

Stel eerst je plan en database schema voor. Wacht op goedkeuring voordat je codeert.
```

**Klaar wanneer:** je kunt producten bladeren, filteren en een productpagina openen. Animaties werken soepel op desktop en mobiel.

---

## Fase 2 — Winkelwagen + Checkout + Mollie (6-10 uur)

```
Fase 1 is getest en werkend. We gaan door naar Fase 2: winkelwagen + checkout + Mollie integratie.

Scope van deze fase:
- Winkelwagen state (Zustand) + drawer UI
- "In winkelwagen" functionaliteit met voorraadreservering:
  - Bij toevoegen: reserveer stock in DB met 15-min TTL
  - Release bij verwijderen of timeout
  - Prevent overselling — als voorraad 0 tijdens reservering, weiger
- Winkelwagen pagina met hoeveelheid aanpassen, verwijderen
- Checkout flow:
  - Stap 1: gast checkout of inloggen
  - Stap 2: bezorgadres (met Postcode API voor NL autocomplete)
  - Stap 3: betaalmethode (iDEAL + creditcard + Bancontact via Mollie)
  - Stap 4: overzicht + algemene voorwaarden checkbox
- Mollie integratie:
  - Payment creation server-side
  - Webhook handler met signature verificatie
  - Redirect naar Mollie, terug naar /order/[id]/success
- Order bevestiging:
  - Pagina met orderdetails
  - E-mail via Resend met orderbevestiging
  - PDF factuur genereren en meesturen (BTW breakdown)
- Verzendkosten berekening:
  - €6,95 standaard PostNL
  - Gratis vanaf €75
  - Boven €500: verzekerd/handtekening verplicht

Stel eerst je plan voor. Let vooral op de voorraadreservering logica — dat moet waterdicht zijn.
```

**Klaar wanneer:** je kunt een test-aankoop doen met Mollie's test iDEAL, je krijgt een bevestigingsmail met factuur, en je ziet de order in Supabase.

---

## Fase 3 — Admin dashboard (6-10 uur)

```
Fase 2 is getest en werkend. We gaan door naar Fase 3: admin dashboard.

Scope van deze fase:
- Admin auth (aparte rol in Supabase, email+password login)
- /admin route groep, protected
- Admin dashboard home met:
  - KPI kaarten: omzet vandaag/week/maand, aantal orders, lage voorraad items
  - Recente orders lijst
  - Low-stock waarschuwingen (≤3 stuks)
- Producten beheer:
  - Lijst met zoek/filter
  - Nieuw product aanmaken form
  - Product bewerken form (incl. variants voor condities)
  - Foto's uploaden naar Supabase Storage
  - CSV bulk import (naam, set, conditie, prijs, voorraad)
- Orders beheer:
  - Lijst met status filter
  - Order detail met klantgegevens, items, betaalstatus
  - Status update (in behandeling → verzonden → geleverd)
  - Track & trace code invullen en e-mail naar klant
- WhatsApp notificatie via CallMeBot:
  - Bij nieuwe betaalde order: stuur WhatsApp naar jouw nummer
  - Format: "🔔 Nieuwe order €[bedrag] — [aantal] items — [klantnaam]"

Stel eerst je plan en wacht op goedkeuring.
```

**Klaar wanneer:** je kunt producten toevoegen, orders zien, status updaten, en je krijgt WhatsApp bij nieuwe orders.

---

## Fase 4 — Pre-orders + Back-in-stock waitlist (3-5 uur)

```
Fase 3 is getest en werkend. We gaan door naar Fase 4: pre-orders + waitlist.

Scope van deze fase:
- Pre-order flag op producten met verwachte release datum
- Pre-order product toont countdown timer en "Pre-order nu" knop
- Bij pre-order: direct betalen, voorraad wordt voorraad genoemd maar geleverd bij release
- Back-in-stock waitlist:
  - "Meld me aan" knop op uitverkochte producten
  - E-mail invoeren
  - Admin kan waitlist zien per product
  - Bij voorraad-update: automatische e-mail naar waitlist
- Dedicated /pre-orders pagina met alle aankomende drops
- Admin: sectie om releasedatums te beheren en waitlist emails te bekijken

Stel eerst je plan voor.
```

---

## Fase 5 — Klantaccounts (3-5 uur)

```
Fase 4 is getest en werkend. We gaan door naar Fase 5: klantaccounts.

Scope van deze fase:
- Customer auth via Supabase (email + Google OAuth)
- /account route voor ingelogde klanten
- Orderhistorie met status en track & trace links
- Opgeslagen bezorgadressen
- Profielgegevens bewerken
- Wachtwoord reset flow
- E-mailverificatie
- Bij checkout: optie om tijdens checkout een account aan te maken
- Gast-orders koppelen aan account als e-mail later wordt geregistreerd

Stel eerst je plan voor.
```

---

## Fase 6 — SEO + juridisch + polish (3-5 uur)

```
Fase 5 is getest en werkend. We gaan door naar Fase 6: SEO, juridisch en polish — de laatste stap voor launch.

Scope van deze fase:
SEO:
- Dynamische sitemap.xml
- robots.txt
- Meta tags per pagina (title, description, OG)
- JSON-LD structured data voor Product pages (prijs, voorraad, rating)
- Open Graph afbeeldingen per productpagina
- Image optimization check
- Lighthouse score >90 op alle metrics

Juridische pagina's (NL):
- Privacybeleid (AVG-compliant)
- Algemene voorwaarden
- Retourvoorwaarden (14 dagen bedenktijd)
- Verzend- en leveringsinformatie
- Cookie policy
- AVG cookie consent banner (accept/reject/settings)

Footer:
- KvK-nummer en BTW-nummer zichtbaar
- Links naar alle juridische pagina's
- Contact info
- Social media iconen

Polish:
- 404 en error pagina's met Pokémon thema
- Loading states overal
- Toast notifications voor acties
- Accessibility audit (keyboard navigation, screen reader)
- Dark mode support

Stel eerst je plan voor.
```

---

## Na launch — tips

**Monitoring eerste week:**
- Check Vercel logs dagelijks
- Check Sentry op errors
- Check Supabase op trage queries
- Check Mollie dashboard voor mislukte betalingen

**Eerste features om later toe te voegen (v2):**
- Reviews systeem
- Bundle deals
- Cardmarket/TCGPlayer prijs-referentie
- Loyalty punten
- Gastenboek / community features

---

## Als er iets misgaat

**"Claude heeft iets gesloopt" flow:**
1. Stop Claude. Laat 'm geen nieuwe dingen proberen.
2. Zeg: "Iets is kapot. Maak eerst een debug-plan: lees de relevante files, vat samen wat er kan misgaan, en stel een aanpak voor. NIET coderen tot ik akkoord ben."
3. Als het echt erg is: `git reset --hard HEAD~1` (Claude kan dit voor je doen) om terug te gaan naar vorige werkende versie
4. Daarom commit je na elke werkende fase.

**"Claude gaat te ver":**
Zeg: "Stop. Scope check — dit valt buiten de huidige fase. Laten we teruggaan naar alleen [specifieke taak]."

**"Claude blijft hetzelfde probleem proberen":**
Na 2-3 mislukte pogingen: "Pauzeer. Lees documentatie via Context7 over [onderwerp] en kom met een fundamenteel andere aanpak."

---

## Veel succes! 🎮

Als je tijdens een fase vastloopt op een specifiek probleem, kom terug naar Claude op claude.ai (dus niet Claude Code) en leg het voor. Ik kan meedenken over architectuur, debuggen waar Claude Code het mist, of prompts verfijnen.
