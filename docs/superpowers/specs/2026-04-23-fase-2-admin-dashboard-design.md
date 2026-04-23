# Fase 2 — Admin Dashboard

**Datum:** 2026-04-23
**Status:** Concept, wacht op eigenaar-akkoord
**Opmerking volgorde:** payments (Mollie) uitgesteld naar latere fase. Admin krijgt voorrang.

---

## Doel

Volledig admin-paneel op `/admin/*` waarmee jij (en later extra admins) producten, varianten, chase cards, sets, foto's en de waitlist beheert. Zonder admin kun je de catalogus nu alleen via SQL in Studio bijwerken — niet schaalbaar. Na deze fase is de shop volledig zelf-te-beheren.

## Scope samenvatting

- **Auth**: email+password via Supabase Auth; middleware op alle `/admin/*` routes; multi-admin via `admin_users` tabel met role (`owner`/`admin`/`staff`) — alle rollen hebben nu full access, granulariteit later
- **Dashboard home** met KPI-kaarten + recente audit entries
- **Products CRUD** met conditional variant forms (sealed vs raw single vs graded)
- **Chase cards admin** (inline edit van PSA10 prijzen)
- **Sets CRUD**
- **Waitlist overzicht** + CSV export
- **Admins management** (owner-only)
- **Audit log** view
- **CSV bulk import** met dry-run preview
- **Image uploads** naar Supabase Storage, client-side compressie tot max 1600px WebP
- **Realtime voorraad-sync** via Supabase Realtime
- **Placeholder** `/admin/orders` met "Orders komen in de volgende fase"

## Architectuur

- **Route groep** `app/(admin)/...` met eigen layout (sidebar nav + topbar), gescheiden van publieke shop
- **Middleware** (`middleware.ts`) beschermt `/admin/*`: bij geen sessie redirect naar `/admin/login`
- **Supabase server client** met cookie-sessie voor alle RSC + route handlers die admin-acties uitvoeren
- **Service-role client** in `/api/admin/*` route handlers voor operaties die RLS omzeilen (bv. image upload via signed URL, admin_users writes)
- **Audit log**: application-layer (niet via Postgres triggers — zie uitleg hieronder) — elke mutatie gaat via een helper die na succesvolle write een rij in `admin_audit_log` schrijft
- **State management** per form: React Hook Form + Zod
- **Realtime**: Supabase Realtime subscriptions op `products`, `product_variants`, `product_images`. Bij een remote change → refresh de getoonde lijst

---

## Database schema (migratie `20260423100000_admin.sql`)

### `admin_users`

Koppelt Supabase `auth.users` (wat Supabase beheert) aan onze app-specifieke admin-data.

```sql
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'staff')) default 'admin',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  last_login_at timestamptz
);
create index admin_users_active_idx on public.admin_users (is_active);

alter table public.admin_users enable row level security;

-- Admins zien hun eigen rij + (voor owners) alle rijen
create policy "admin_users_read_own_or_owner" on public.admin_users
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.admin_users me
      where me.user_id = auth.uid() and me.role = 'owner' and me.is_active
    )
  );

-- Alleen owner kan schrijven
create policy "admin_users_write_owner" on public.admin_users
  for all using (
    exists (
      select 1 from public.admin_users me
      where me.user_id = auth.uid() and me.role = 'owner' and me.is_active
    )
  ) with check (
    exists (
      select 1 from public.admin_users me
      where me.user_id = auth.uid() and me.role = 'owner' and me.is_active
    )
  );
```

### `admin_audit_log`

```sql
create table public.admin_audit_log (
  id bigserial primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null check (action in ('create', 'update', 'delete', 'activate', 'deactivate', 'login', 'logout', 'invite_admin', 'deactivate_admin', 'import_csv', 'upload_image')),
  entity_type text not null,   -- 'product' | 'variant' | 'set' | 'chase_card' | 'image' | 'admin_user' | 'session'
  entity_id uuid,               -- null toegestaan voor login/logout
  changes jsonb,                -- { before: {...}, after: {...} } voor updates; null voor create/delete/login
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.admin_audit_log (created_at desc);
create index audit_log_entity_idx on public.admin_audit_log (entity_type, entity_id);
create index audit_log_actor_idx on public.admin_audit_log (actor_id);

alter table public.admin_audit_log enable row level security;

-- Actieve admins mogen alles lezen
create policy "audit_log_read_admins" on public.admin_audit_log
  for select using (
    exists (
      select 1 from public.admin_users me
      where me.user_id = auth.uid() and me.is_active
    )
  );

-- Alleen service_role schrijft (via helper)
```

### Uitbreidingen bestaande tabellen

```sql
alter table public.products
  add column if not exists last_modified_by uuid references auth.users(id) on delete set null;
alter table public.product_variants
  add column if not exists last_modified_by uuid references auth.users(id) on delete set null;
alter table public.chase_cards
  add column if not exists last_modified_by uuid references auth.users(id) on delete set null;
alter table public.sets
  add column if not exists last_modified_by uuid references auth.users(id) on delete set null;
```

### Supabase Storage bucket `product-images`

- Publiek **read** (iedereen mag foto's zien)
- Write alleen via service_role (server) → admins uploaden via `/api/admin/upload`
- Bestandslimieten: max 5 MB per bestand, toegestane MIME: `image/png`, `image/jpeg`, `image/webp`
- Folder-structuur: `products/{product_id}/{unique-uuid}.webp`

---

## Login rate limiting (kritiek voor productie)

Zodra `/admin/*` publiek bereikbaar wordt via Vercel is brute-force login een reëel risico — de URL is makkelijk te ontdekken ("probeer /admin" op elke shop), en zonder rate limit kan een bot duizenden paswoord-combinaties per seconde testen.

**Mitigatie**: hergebruik de bestaande DB-backed rate limiter uit `lib/rate-limit.ts` (nu al in gebruik voor `/api/waitlist`).

- **Where**: in de login server action / route handler, **vóór** `supabase.auth.signInWithPassword()` wordt aangeroepen
- **Config**: max **10 pogingen per 15 min per IP** (conservatief, normaal bereik je dat alleen bij vergeten password + overtype-pogingen)
- **Route key**: `"admin_login"` in de `rate_limit_events` tabel (naast de bestaande `"waitlist"`)
- **Bij 429**: render op de login pagina "Te veel login-pogingen. Probeer over 15 minuten opnieuw." zonder te vermelden of het e-mailadres bestond of niet — voorkomt timing + feedback leaks
- **IP uit `x-forwarded-for`** (Vercel zet die) met fallback op `x-real-ip`, daarna `"unknown"` — zelfde helper als `/api/waitlist`
- **Login-failure zelf** (verkeerd wachtwoord) logt ook in audit_log met `action='login'` + null actor_id — zo zie je in `/admin/audit-log` mislukte pogingen zelfs als de rate limiter ze doorlaat
- **Succesvolle login** logt ook in audit_log met de echte user_id — dubbel doel: monitoring + debug wanneer iemand vraagt "wie was wanneer ingelogd"

**Niet in scope voor deze fase** (later via rate-limiter uitbreiden): rate limit per e-mailadres (ipv alleen IP) — vereist iets zoals `rate_limit_events_by_email`; captcha na N fails — extra dependency. IP-only rate limit dekt 95% van realistische brute-force-aanvallen.

---

## Uitleg 1: het auth-model — in gewoon Nederlands

**Waarom `admin_users` náást `auth.users`?**

Supabase Auth (`auth.users`) beheert wachtwoorden, sessies, e-mailverificatie. Dat gaat via hun UI / API — wij sturen geen SQL naar `auth.users`. Maar wij moeten óók weten:

- **Is deze ingelogde gebruiker een admin?** (of is het een gewone klant in Fase 5?)
- **Wat is zijn rol?** (owner/admin/staff)
- **Wie heeft 'm aangemaakt?** (audit)
- **Is hij actief of gedeactiveerd?** (deactivate zonder account te verwijderen)

Die extra kolommen horen niet in `auth.users` — daar komen we niet bij. Dus `admin_users` is een 1-op-1 uitbreiding met onze admin-specifieke velden.

**Bij login**: Supabase Auth authenticeert → stuurt cookie → onze middleware haalt `user_id` eruit → vraagt `admin_users` of die user in de admin-lijst staat en actief is. Zo niet → redirect naar login met foutmelding.

**Eerste admin** (jij): kunnen we niet via de admin-UI aanmaken (er is nog geen admin om 'm aan te maken). Dus:
1. Jij maakt via Supabase Studio handmatig een user aan in Auth → Users (met email + password)
2. Jij draait één `INSERT` in SQL Editor om die user-id in `admin_users` met `role='owner'` te zetten
3. Eenmalig, daarna kun je nieuwe admins via `/admin/admins` invite'n

**Multi-admin is strikt afgesloten**: geen self-signup op `/admin/login`. Nieuwe admins worden door een bestaande owner aangemaakt — die entry writes zijn alleen toegestaan met owner-rol.

---

## Uitleg 2: het audit log principe — in gewoon Nederlands

**Waarom een audit log?**

Zodra jij niet alleen beheert (staff erbij, of een extra owner), komt de vraag onvermijdelijk: "wie heeft die prijs aangepast?" of "wie heeft dat product deactiveerd?". Zonder log geen antwoord. Met log:

```
2026-05-12 14:23:11  owner@pokemoenoes.nl  UPDATE  product  charizard-ex-obsidian-flames
  variant NM: price_cents 4500 → 3800
```

**Application-layer vs. database-triggers**:

Twee manieren om audit te bouwen:

1. **Database-triggers** (Postgres `CREATE TRIGGER`) — elke INSERT/UPDATE/DELETE op products/variants schrijft automatisch naar `admin_audit_log`. Voordeel: kan niet vergeten worden, zelfs vanuit SQL Studio. Nadeel: triggers moeten de `actor_id` ergens vandaan halen, meestal via `SET` op connection-level variabele — complex om goed in te richten, en foutgevoelig in async contexten.

2. **Application-layer helper** (`logAudit(supabase, { action, entityType, entityId, changes, actorId })`) — we roepen 'm expliciet aan na elke mutatie in onze API routes / server actions. Voordeel: simpel, leesbaar, werkt altijd met de request-context. Nadeel: als iemand direct in Studio SQL draait zonder `logAudit`, wordt die verandering niet gelogd.

**We kiezen application-layer.** Reden: onze admin-UI is de enige plek waar niet-SQL-kundige mensen (straks) wijzigingen doen. Wijzigingen vanuit Studio zijn sowieso owner-only (jij weet dan wat je doet). Leesbaarheid wint van trigger-magie.

Elke admin-actie in de UI doet dus: `update → logAudit`. Een failing log-insert stopt de actie niet (we loggen 'm dan server-side als "audit miss" en jij kunt 'm achteraf opzoeken).

---

## Uitleg 3: conditional form logic voor variant types — in gewoon Nederlands

**Het probleem**: een product-form moet 3 totaal verschillende UI's kunnen tonen afhankelijk van wat voor soort product je aanmaakt.

- **Sealed** (boosterbox, ETB, bundle): één simpele regel — prijs + voorraad. Geen varianten. Intern zetten we 1 variant-rij met `variant_type='none'`.
- **Raw single** (losse kaart in staat): meerdere condities. Je wilt NM/LP/MP/HP kunnen invoeren elk met eigen prijs + voorraad. Minstens 1, max 4. Intern worden dit meerdere variant-rijen met `variant_type='condition'`.
- **Graded single** (PSA/CGC kaart): meerdere grades mogelijk, elk uniek. Je voert per variant grade in (PSA 10, PSA 9, CGC 9.5 etc.) + bedrijf + cert-nummer + prijs + stock (meestal 1). Intern `variant_type='grade'`.

**De UI-flow**:

1. Bovenaan de form staat de **Type-picker**: 4 grote buttons (Sealed / Raw Single / Graded Single / Accessory). Keuze bepaalt wat eronder verschijnt.
2. Onder de type-picker zijn er **shared velden**: naam, slug (auto-gegenereerd uit naam, maar editable), set, taal, description, release_date, is_preorder, is_featured, is_active.
3. Afhankelijk van type verschijnt een andere sectie:
   - **Sealed**: 2 velden — prijs (in €), voorraad (integer). Plus optioneel compare_at_price voor sale.
   - **Raw Single**: een lijst "variants" waar je per rij kunt kiezen NM/LP/MP/HP, prijs, stock. "Voeg variant toe" knop. Geen duplicates toegestaan (geen 2x NM).
   - **Graded Single**: zelfde structuur als raw maar per rij: grading_company, grade (vrije invoer, bv "PSA 10"), cert_number, prijs, stock.
   - **Accessory**: alleen prijs + stock (voor nu ongebruikt).
4. **Image uploads sectie** altijd zichtbaar, onafhankelijk van type.
5. **Chase cards sectie** alleen als type=sealed: 3-5 rijen met naam, variant, PSA10 prijs.

**Switchen tussen types na invullen**: als je een raw single half hebt ingevuld en switcht naar graded, verliezen we de conditie-data. Toon dan een confirmation dialog: "Data gaat verloren. Doorgaan?"

**Validatie** (Zod):
- Sealed: precies 1 variant met type='none'
- Raw: 1-4 variants, types allemaal 'condition', variant_values uniek uit {NM, LP, MP, HP}
- Graded: 1+ variants, types allemaal 'grade', cert_numbers uniek (als opgegeven)

**Opslaan**: één server-action `saveProduct(input)` die de hele form-tree accepteert, validatie doet, en een transactie-achtige sequence uitvoert: upsert product → delete oude variants van dat product → insert nieuwe variants → upsert chase_cards → upsert images → logAudit. Bij fout overal rollback via try/catch + `supabase.rpc('rollback_product', {...})` OF simpeler: we accepteren dat bij fout de tussenresultaten bestaan en tonen de gebruiker welke stap faalde zodat ze het kunnen corrigeren. Voor Fase 2 kiezen we de simpele aanpak — echte transacties voegen we toe als we er last van krijgen.

---

## Uitleg 4: Supabase Storage + image upload flow — in gewoon Nederlands

**Het probleem**: we willen dat admins foto's kunnen uploaden, opgeslagen in Supabase Storage. De foto's verschijnen dan op de shop (vervangt SVG placeholder). Maar direct uploaden vanuit de browser met de service_role key is onveilig — die key staat dan in de frontend-bundle. En de anon key mag geen storage writes.

**De oplossing**: upload via onze eigen API route die de service_role aan de server-kant gebruikt.

**Stap voor stap**:

1. **Admin kiest bestanden** in de browser (drag-and-drop of klik)
2. **Client-side compressie** via `browser-image-compression` library: elke afbeelding wordt herschaald naar max 1600px langste zijde + geconverteerd naar WebP waar mogelijk (fallback JPEG). Voor een 10 MB originele foto wordt dat ~300 KB. Gebeurt in de browser zelf, server-tijd bespaard.
3. **POST** naar `/api/admin/upload` met FormData: `{ product_id, files[] }`
4. **Route handler** server-side:
   - Authenticatie check (is deze request van een actieve admin?)
   - Validatie: MIME type `image/webp|jpeg|png`, max 5 MB per bestand
   - Voor elk bestand: `supabase.storage.from('product-images').upload(...)` met service_role → krijgt publieke URL terug
   - Insert rij in `product_images` met url, alt (default van productnaam), sort_order (einde van lijst)
   - logAudit per image
   - Return de nieuwe image URLs
5. **Client toont succes** + rerendert image list met nieuwe entries

**Herordenen** (drag-and-drop): update de `sort_order` kolom per rij. Batched via `/api/admin/images/reorder` met `[{id, sort_order}]`.

**Verwijderen**: `/api/admin/images/[id]` DELETE → verwijdert rij uit `product_images` + verwijdert blob uit Storage + logAudit.

**Publiek kijken**: `/public/products/{product_id}/{uuid}.webp` URL is direct opvraagbaar door iedereen (shop bezoeker, Google image search, etc.). Geen auth nodig — product foto's zijn publiek marketing.

**Placeholder fallback**: zolang een product 0 foto's heeft in `product_images`, toont de shop de SVG-placeholder. Zodra er ≥1 echte foto is, vervangt die de SVG automatisch (zijn huidige query neemt al de eerste image uit `product_images`).

---

## Routes + pagina's

| Route | Type | Wie | Wat |
|---|---|---|---|
| `/admin/login` | public | anon | login form, custom styling, "vergeten wachtwoord" link |
| `/admin` | guarded | admin | dashboard home: KPI's + recente audit |
| `/admin/products` | guarded | admin | tabel met zoek + filters |
| `/admin/products/new` | guarded | admin | create form (conditional) |
| `/admin/products/[id]/edit` | guarded | admin | edit form |
| `/admin/products/import` | guarded | admin | CSV bulk import met preview |
| `/admin/sets` | guarded | admin | sets CRUD |
| `/admin/sets/new`, `/admin/sets/[id]/edit` | guarded | admin | set form |
| `/admin/chase-cards` | guarded | admin | all chase cards, gegroepeerd per product, inline prijs-edit |
| `/admin/waitlist` | guarded | admin | lijst + CSV export |
| `/admin/orders` | guarded | admin | placeholder: "Orders komen zodra payments live zijn" |
| `/admin/admins` | guarded | **owner-only** | lijst + invite + deactivate |
| `/admin/audit-log` | guarded | admin | filterable chronological log |

Niet-owners die `/admin/admins` proberen: 403 pagina met "alleen owners".

## Shared admin UX patterns

- **Layout** `app/(admin)/layout.tsx`: sticky sidebar met nav sections: Overzicht / Catalogus (Products, Sets, Chase cards) / Bestellingen / Community (Waitlist) / Beheer (Admins, Audit). Top-bar met zoek + logout.
- **Design system**: dezelfde tokens als de shop — Pikachu-geel primary, dark/light support via next-themes. Admin mag iets "werk-neutraler" voelen — geen particles of holo, alleen strakke tabellen + forms.
- **Toasts** via sonner voor elke save/delete/error.
- **Destructive dialogs** (shadcn `alert-dialog`): "Weet je zeker dat je product X wilt verwijderen? Dit kan niet ongedaan gemaakt worden."
- **Unsaved changes warning**: beforeunload event + Next.js navigation guard (react-hook-form `isDirty` + `usePathname` trick).
- **Skeletons**: tijdens fetching toon `<Skeleton>` rijen/kaarten, niet een blanke pagina.
- **Confirmation bij rol-switch in form**: bij data-verlies.

---

## CSV bulk import

**Route**: `/admin/products/import`

**Template**: downloadbaar als `product-import-template.csv` met headers:

```
product_name,slug,type,set_slug,language,description,variant_type,variant_value,price_cents,compare_at_price_cents,stock,grading_company,cert_number
```

Eén rij per variant. Meerdere rijen kunnen naar hetzelfde product verwijzen (via slug-match) — dan worden ze als variants daarvan gegroepeerd.

**Dry-run flow**:
1. Upload CSV → server parst en valideert
2. **Preview pagina** toont: `X rijen herkend, Y producten (nieuwe), Z variants. Errors op rij 4, 12.` met detail per fout
3. "Bevestig import" knop → commit alle valid rijen in één batch
4. **Rapport**: `N producten aangemaakt, M variants, K errors` + link naar /admin/audit-log

**Validatie**:
- `set_slug` moet bestaan in `sets` tabel (of leeg)
- `type` in enum
- `variant_type` past bij `type` (sealed → none; single + condition/grade)
- prijzen integers > 0
- `language` in enum
- duplicates gedetecteerd (dezelfde slug + variant_value)

**Niet in scope** voor import: image upload (apart via UI na import), chase_cards (apart via chase-cards admin).

---

## Realtime voorraad-sync

- Elke admin-list pagina (producten, chase cards, sets) subscribet op de betreffende tabel via `supabase.channel('admin-products').on('postgres_changes', ...)`.
- Bij een change event → refetch de zichtbare data (of patch lokaal als change event volledige row oplevert).
- Test: open 2 browser tabs op `/admin/products`, wijzig voorraad in tab A → tab B update binnen 1-2 seconden zonder refresh.

Niet voor de publieke shop — daar stale-data acceptabel (LCP/caching belangrijker). Realtime alleen in admin waar collaboratie relevant is.

---

## Open ontwerpkeuzes

Geef per punt akkoord of kies een andere route.

1. **Admin invite mechanism**: Supabase Auth's built-in invite-user functie stuurt een magic link via Supabase's default SMTP (goed genoeg voor incidenteel admin-invites). Alternatief: Resend integreren (professioneel, onze eigen SMTP, vereist Resend-setup + domain verificatie). — **Voorkeur: Supabase default**. Resend upgrade doen we tegelijk met transactionele email in latere fase wanneer we waitlist + order mails gaan sturen.

2. **Audit-log niveau**: application-layer (mijn advies — zie uitleg). Alternatief: Postgres triggers. — **Voorkeur: application-layer**.

3. **Image optimization**: client-side via `browser-image-compression` library (WebP/JPEG, max 1600px). Alternatief: server-side via `sharp` (meer controle, meer server-tijd). — **Voorkeur: client-side**, met server-side validatie (MIME, size).

4. **CSV import foutafhandeling**: lenient (import wat kan, rapporteer wat niet). Alternatief: strict (reject hele file bij één fout). — **Voorkeur: lenient** — met duidelijke error-lijst.

5. **First admin flow**: jij draait SQL in Studio om je eigen user `owner`-status te geven nadat je via Supabase Auth een user hebt aangemaakt. Alternatief: bootstrap-script. — **Voorkeur: SQL in Studio**, want eenmalig.

6. **Admin user deactivation vs delete**: we gebruiken `is_active` flag i.p.v. delete → historische audit entries blijven herleidbaar aan een bekende user. Alternatief: hard-delete. — **Voorkeur: soft-delete via is_active**.

7. **Realtime reikwijdte**: alleen `products`, `product_variants`, `product_images` (waar collaboratie-risico is). Alternatief: ook chase_cards, sets, waitlist. — **Voorkeur: alleen de 3 belangrijkste** om channel-overhead laag te houden. Andere tabellen werken met normale refetch bij nav-change.

## Niet in deze fase

- Geen orders management (komt samen met Mollie integratie in volgende fase)
- Geen analytics / revenue rapportages
- Geen granulaire permissions (owner=admin=staff qua rechten)
- Geen price-feed API's (Cardmarket, TCGPlayer)
- Geen bulk stock-check scanner workflow
- Geen image auto-tagging / AI-enrichment

## Done criteria

- Ingelogde admin ziet dashboard met KPI-kaarten en recente audit entries
- Admin kan product aanmaken van elk type (sealed/raw/graded) met varianten + foto's + (voor sealed) chase cards
- Admin kan producten bewerken, toggles (actief/inactief, featured, pre-order), varianten wijzigen/toevoegen/verwijderen, foto's uploaden/verwijderen/herordenen
- Admin kan sets beheren
- Admin kan chase cards inline prijzen bijwerken
- Admin kan waitlist bekijken + exporteren
- Owner kan nieuwe admin uitnodigen, andere admin deactiveren
- Elke mutatie verschijnt in audit-log met actor, timestamp, before/after-diff (waar van toepassing)
- CSV import werkt met preview + rapport
- Image uploads: drag-drop, client-side compressie, upload naar Storage, zichtbaar in shop
- Realtime: 2 browser tabs zien elkaars voorraad-wijzigingen binnen 2 sec
- `/admin/orders` toont placeholder zonder bestaande orders data te proberen
- Middleware bescherming: anon → redirect naar login; niet-admin ingelogd → 403
- Geen console errors, lint groen, build groen, tests groen
- 100% NL admin-tekst (net als shop)

## Risico's en afwegingen

- **Complexiteit**: deze fase is verreweg de grootste tot nu toe. Breuk-kans bij zo'n breed oppervlak (auth + CRUD + upload + realtime + CSV + audit). Mitigatie: task-breakdown in implementatieplan zo klein mogelijk, frequente visuele checkpoints.
- **Storage kosten**: Supabase Storage gratis tier = 1 GB. Bij WebP-compressie op 1600px past ±2000 foto's = ruim zat voor v1. Monitoring via Supabase dashboard.
- **Audit log groei**: bij veel wijzigingen groeit deze tabel. Plan: pruning na 6 maanden automatisch in Fase 6+ wanneer we operationele rust hebben.
- **Image upload failures**: user internet hapert mid-upload → client-side retry met exponential backoff, tot 3x, dan toast met "probeer opnieuw".
