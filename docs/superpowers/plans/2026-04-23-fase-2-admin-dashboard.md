# Fase 2 — Admin Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Volledig admin-dashboard op `/admin/*` waarin eigenaren/admins producten, varianten, sets, chase cards, foto's, waitlist en andere admins beheren, met audit log + login rate-limit en realtime voorraad-sync.

**Architecture:** Supabase Auth (e-mail+password) + eigen `admin_users` tabel voor rol/audit. Middleware beveiligt `/admin/*`. Admin writes gebruiken RLS-based access (cookie-auth via Supabase server client); Storage uploads proxy via `/api/admin/upload` met service_role. Audit log is application-layer (helper na elke mutation). Realtime via Supabase subscriptions op de 3 meest gedeelde tabellen.

**Tech Stack:** Next.js 16 App Router, TS strict, Supabase Auth + Storage + Realtime, Tailwind v4 + shadcn/ui, React Hook Form + Zod, sonner, `browser-image-compression`, `csv-parse`.

**Spec:** [`docs/superpowers/specs/2026-04-23-fase-2-admin-dashboard-design.md`](../specs/2026-04-23-fase-2-admin-dashboard-design.md)

**Afgesproken stop-momenten (🙋):**
1. Task 2 — admin DB migratie in Supabase Studio draaien
2. Task 3 — Storage bucket `product-images` via Studio aanmaken
3. Task 4 — eerste admin-user bootstrap (Auth + SQL) door eigenaar
4. Task 10 — visuele check login flow
5. Task 17 — visuele check products CRUD
6. Task 20 — visuele check CSV import
7. Task 22 — visuele check foto uploads
8. Task 28 — pre-push: lint + tests + build

Tussentaken: soepele flow, korte status, auto-verify.

---

## File structuur — nieuwe admin-surface

```
/app
  /(admin)                              # nieuwe route groep, eigen layout
    layout.tsx                          # sidebar + topbar
    /login
      page.tsx                          # public login form
      action.ts                         # server action met rate-limit
    /admin
      page.tsx                          # dashboard home (KPIs)
      /products
        page.tsx                        # lijst + zoek + filters
        /new/page.tsx                   # new form
        /[id]/edit/page.tsx             # edit form
        /import
          page.tsx                      # CSV import + preview
      /sets
        page.tsx
        /new/page.tsx
        /[id]/edit/page.tsx
      /chase-cards
        page.tsx                        # groepeerd per product, inline edit
      /waitlist
        page.tsx                        # lijst + CSV export
      /orders
        page.tsx                        # placeholder
      /admins
        page.tsx                        # owner-only
      /audit-log
        page.tsx
  /api
    /admin
      /upload/route.ts                  # image upload proxy
      /images/[id]/route.ts             # DELETE single image
      /images/reorder/route.ts          # PATCH sort_order batch
      /products/route.ts                # POST/PATCH via server action alt path
      /csv-import/route.ts              # POST dry-run + commit
      /admins/route.ts                  # owner-only invite/deactivate
/components
  /admin
    admin-sidebar.tsx                   # nav met sections
    admin-topbar.tsx                    # search + user menu + logout
    kpi-card.tsx
    audit-list.tsx
    product-form.tsx                    # parent, type-picker + shared fields
    product-variants-sealed.tsx
    product-variants-raw.tsx
    product-variants-graded.tsx
    product-images-uploader.tsx
    product-chase-cards-editor.tsx      # sealed-only sub
    confirm-dialog.tsx
    csv-import-preview.tsx
    invite-admin-dialog.tsx
/lib
  /admin
    auth.ts                             # requireAdmin, requireOwner helpers
    audit.ts                            # logAudit helper
    rate-limit-login.ts                 # wrapper around existing rate-limit for login
    product-schema.ts                   # Zod schemas per variant type
    csv-parse.ts                        # parse + validate + group-by-slug
    storage.ts                          # upload/compress/delete helpers
  /supabase
    middleware.ts                       # cookie-aware client for Next middleware
/middleware.ts                          # Next.js root middleware, guards /admin/*
/supabase/migrations
  20260423100000_admin.sql              # admin_users + audit_log + last_modified_by + RLS
/supabase/seed                          # geen nieuwe seeds — admin data is user-driven
```

---

## Task 0: Prerequisites

**Files:** none

- [ ] **Step 0.1: State check**

```bash
git -C c:/Users/pc/Pokemoenoes status --short
git -C c:/Users/pc/Pokemoenoes log --oneline | head -5
```

Expected: werkdir clean, laatste commit is de Fase 1.5 push.

- [ ] **Step 0.2: Run existing tests**

```bash
cd c:/Users/pc/Pokemoenoes && npm test 2>&1 | tail -5
```

Expected: 18/18 tests pass.

---

## Task 1: Install dependencies

**Files:** Modify: `package.json`, `package-lock.json`

- [ ] **Step 1.1: Installs**

```bash
cd c:/Users/pc/Pokemoenoes && npm install browser-image-compression csv-parse
```

- [ ] **Step 1.2: shadcn components die we gaan nodig hebben**

```bash
cd c:/Users/pc/Pokemoenoes && npx --yes shadcn@latest add table dialog alert-dialog dropdown-menu tabs textarea switch skeleton badge avatar -y
```

Wanneer shadcn vraagt om bestaande bestanden te overschrijven: **nee** op alle bekende (button.tsx etc). Alleen nieuwe components toevoegen.

- [ ] **Step 1.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add package.json package-lock.json components/ui/ && git -C c:/Users/pc/Pokemoenoes commit -m "chore: install admin deps + shadcn components (table, dialog, alert-dialog, etc)"
```

---

## Task 2: DB migratie admin + RLS — in gewoon Nederlands

**Wat doen we hier:** 2 nieuwe tabellen maken (`admin_users`, `admin_audit_log`), 4 bestaande tabellen krijgen een `last_modified_by` kolom, en we voegen RLS policies toe zodat ingelogde admins via hun gewone cookie-sessie (geen service_role nodig) writes mogen doen op producten/varianten/images/chase_cards/sets. Audit log kan door elke actieve admin gelezen worden maar alleen inserted (nooit geüpdated/verwijderd — audit moet onaantastbaar zijn).

**Waarom RLS i.p.v. service_role proxy overal:** cookie-based writes laten Postgres zelf controleren wie er schrijft (kan niet omzeild worden). Service_role bypass zouden we voor elke API route handmatig moeten afdwingen. Uitzondering: Storage uploads — die blijven via service_role in een aparte route (`/api/admin/upload`) omdat Storage RLS complexer werkt.

**Files:** Create: `supabase/migrations/20260423100000_admin.sql`

- [ ] **Step 2.1: Migratie bestand schrijven**

Create `supabase/migrations/20260423100000_admin.sql`:
```sql
-- ============================================================================
-- Fase 2 — Admin dashboard schema
-- admin_users, admin_audit_log, last_modified_by columns, admin RLS policies
-- ============================================================================

-- ---------- admin_users ----------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','staff')) default 'admin',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  last_login_at timestamptz
);
create index if not exists admin_users_active_idx on public.admin_users (is_active);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users_read_own_or_owner" on public.admin_users;
create policy "admin_users_read_own_or_owner" on public.admin_users
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.admin_users me
      where me.user_id = auth.uid() and me.role = 'owner' and me.is_active
    )
  );

drop policy if exists "admin_users_write_owner" on public.admin_users;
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

-- ---------- admin_audit_log ----------
create table if not exists public.admin_audit_log (
  id bigserial primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null check (action in (
    'create','update','delete','activate','deactivate',
    'login','logout','login_failed','invite_admin','deactivate_admin',
    'import_csv','upload_image','reorder_images'
  )),
  entity_type text not null,
  entity_id uuid,
  changes jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_log_created_idx on public.admin_audit_log (created_at desc);
create index if not exists audit_log_entity_idx on public.admin_audit_log (entity_type, entity_id);
create index if not exists audit_log_actor_idx on public.admin_audit_log (actor_id);

alter table public.admin_audit_log enable row level security;

drop policy if exists "audit_log_read_admins" on public.admin_audit_log;
create policy "audit_log_read_admins" on public.admin_audit_log
  for select using (
    exists (
      select 1 from public.admin_users me
      where me.user_id = auth.uid() and me.is_active
    )
  );

drop policy if exists "audit_log_insert_admins" on public.admin_audit_log;
create policy "audit_log_insert_admins" on public.admin_audit_log
  for insert with check (
    actor_id = auth.uid() or actor_id is null  -- null actor for login_failed
  );

-- ---------- last_modified_by op bestaande tabellen ----------
alter table public.products
  add column if not exists last_modified_by uuid references auth.users(id) on delete set null;
alter table public.product_variants
  add column if not exists last_modified_by uuid references auth.users(id) on delete set null;
alter table public.product_images
  add column if not exists last_modified_by uuid references auth.users(id) on delete set null;
alter table public.chase_cards
  add column if not exists last_modified_by uuid references auth.users(id) on delete set null;
alter table public.sets
  add column if not exists last_modified_by uuid references auth.users(id) on delete set null;

-- ---------- admin RLS write-policies op bestaande tabellen ----------
-- Publieke read policies blijven (is_active filter uit Fase 1 migraties).
-- Admins mogen alles schrijven zolang ze in admin_users actief zijn.

create or replace function public.is_active_admin() returns boolean
language sql stable as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid() and is_active
  );
$$;

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write" on public.products
  for all using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "product_variants_admin_write" on public.product_variants;
create policy "product_variants_admin_write" on public.product_variants
  for all using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "product_images_admin_write" on public.product_images;
create policy "product_images_admin_write" on public.product_images
  for all using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "chase_cards_admin_write" on public.chase_cards;
create policy "chase_cards_admin_write" on public.chase_cards
  for all using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "sets_admin_write" on public.sets;
create policy "sets_admin_write" on public.sets
  for all using (public.is_active_admin())
  with check (public.is_active_admin());

-- Waitlist admin-read (voor /admin/waitlist)
drop policy if exists "launch_waitlist_admin_read" on public.launch_waitlist;
create policy "launch_waitlist_admin_read" on public.launch_waitlist
  for select using (public.is_active_admin());
```

- [ ] **Step 2.2: 🙋 JOUW-CHECKPOINT — migratie in Studio draaien**

1. Supabase Studio → SQL Editor → + New query
2. Plak inhoud van `supabase/migrations/20260423100000_admin.sql`
3. Run
4. Expected: Success
5. Table Editor: verifieer `admin_users`, `admin_audit_log` bestaan (leeg), en `last_modified_by` kolom zichtbaar op products/variants/images/chase_cards/sets

Bevestig met "migratie gedraaid".

- [ ] **Step 2.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add supabase/migrations/20260423100000_admin.sql && git -C c:/Users/pc/Pokemoenoes commit -m "feat(db): admin_users + audit_log + last_modified_by + RLS admin-write policies"
```

---

## Task 3: Storage bucket `product-images` — Studio stap

**Files:** geen (config via Supabase Studio)

- [ ] **Step 3.1: 🙋 JOUW-CHECKPOINT — bucket aanmaken**

In Supabase Studio:
1. Sidebar → **Storage** → **+ New bucket**
2. Naam: `product-images`
3. **Public bucket**: aanvinken ✅ (publieke read)
4. **File size limit**: 5 MB
5. **Allowed MIME types**: `image/jpeg, image/png, image/webp`
6. Save

Daarna Storage → Policies → `product-images`:
- Verwijder auto-gegenereerde INSERT/UPDATE/DELETE policies als die er zijn (we uploaden via service_role vanuit server, niet direct van client)
- Laat SELECT policy "Give anon users access" staan (komt standaard met Public bucket)

Bevestig met "bucket aangemaakt".

---

## Task 4: Bootstrap pagina (eenmalig, no-SQL) — in gewoon Nederlands

**Wat doen we hier:** in plaats van SQL in Studio draaien bouw ik een self-serving `/admin/bootstrap` route die alleen werkt zolang er nul actieve admins zijn. Jij vult daar je e-mail + wachtwoord in. De server maakt in één transactie: (1) de Supabase Auth user, (2) de `admin_users` rij met role `owner`. Daarna is de route permanent nutteloos (de check fails) en redirect 'm naar `/admin/login`. Jij raakt nooit meer SQL aan voor auth-setup.

Deze route **zit binnen `/admin/`** maar middleware maakt een expliciete uitzondering zodat 'm bereikbaar is zonder ingelogd te zijn.

**Files:**
- Modify: `middleware.ts` (bootstrap uitzondering)
- Create: `app/(admin)/admin/bootstrap/page.tsx`
- Create: `app/(admin)/admin/bootstrap/action.ts`
- Create: `app/(admin)/admin/bootstrap/bootstrap-form.tsx`

- [ ] **Step 4.1: Middleware uitzondering voor bootstrap**

Modify `middleware.ts` — na de `isAdminRoute` check, voeg toe:

```ts
  // Bootstrap route is public: used once to create the first owner.
  if (pathname === "/admin/bootstrap") {
    return NextResponse.next({ request });
  }
```

Plaats dit vóór de sessie-check.

- [ ] **Step 4.2: Bootstrap server action**

Create `app/(admin)/admin/bootstrap/action.ts`:
```ts
"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/admin/audit";

const schema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(12, "Minimaal 12 tekens voor owner-account"),
});

export type BootstrapResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: string };

export async function bootstrapAction(
  _prev: BootstrapResult | null,
  formData: FormData,
): Promise<BootstrapResult> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
  }

  const admin = createSupabaseAdminClient();

  // Guard: only works while there are zero active admins
  const { count, error: countErr } = await admin
    .from("admin_users")
    .select("user_id", { count: "exact", head: true })
    .eq("is_active", true);
  if (countErr) return { ok: false, error: countErr.message };
  if ((count ?? 0) > 0) {
    return { ok: false, error: "Bootstrap niet meer mogelijk — er is al een actieve admin." };
  }

  // Create Supabase Auth user with email_confirmed
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
  });
  if (createErr || !created.user) {
    return { ok: false, error: createErr?.message ?? "Aanmaken mislukt" };
  }

  // Insert admin_users as owner
  const { error: insertErr } = await admin.from("admin_users").insert({
    user_id: created.user.id,
    role: "owner",
    is_active: true,
    created_by: created.user.id,
  });
  if (insertErr) {
    // Roll back Auth user so next attempt can re-try cleanly
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: insertErr.message };
  }

  await logAudit(admin, {
    action: "create",
    entityType: "admin_user",
    entityId: created.user.id,
    actorId: created.user.id,
    actorEmail: created.user.email ?? null,
    changes: { role: "owner", bootstrap: true },
  });

  redirect("/admin/login?bootstrapped=1");
}
```

- [ ] **Step 4.3: Bootstrap form (client)**

Create `app/(admin)/admin/bootstrap/bootstrap-form.tsx`:
```tsx
"use client";

import { useActionState } from "react";
import { bootstrapAction, type BootstrapResult } from "./action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function BootstrapForm() {
  const [state, formAction, pending] = useActionState<BootstrapResult | null, FormData>(
    bootstrapAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Wachtwoord</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} />
        <p className="text-xs text-muted-foreground">Minimaal 12 tekens. Bewaar in password manager — géén reset-flow voordat er 2 owners zijn.</p>
      </div>
      {state && !state.ok ? (
        <p role="alert" className="rounded bg-destructive/10 p-2 text-sm text-destructive">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Aanmaken…" : "Maak owner-account"}
      </Button>
    </form>
  );
}
```

- [ ] **Step 4.4: Bootstrap page (server, checks guard)**

Create `app/(admin)/admin/bootstrap/page.tsx`:
```tsx
import { redirect } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { BootstrapForm } from "./bootstrap-form";

export const metadata = { title: "Admin bootstrap" };

export default async function BootstrapPage() {
  const admin = createSupabaseAdminClient();
  const { count } = await admin
    .from("admin_users")
    .select("user_id", { count: "exact", head: true })
    .eq("is_active", true);

  if ((count ?? 0) > 0) {
    redirect("/admin/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Eerste admin aanmaken</h1>
        <p className="mb-4 text-sm text-muted-foreground">
          Deze pagina werkt alleen éénmalig. Zodra er een actieve admin bestaat is bootstrap definitief gesloten.
        </p>
        <BootstrapForm />
      </div>
    </main>
  );
}
```

- [ ] **Step 4.5: 🙋 JOUW-CHECKPOINT — eerste owner aanmaken**

```bash
cd c:/Users/pc/Pokemoenoes && npm run dev
```

1. Open **http://localhost:3000/admin/bootstrap**
2. Vul jouw admin-email + wachtwoord (≥12 tekens) in
3. Klik "Maak owner-account" → redirect naar `/admin/login?bootstrapped=1`
4. Probeer `/admin/bootstrap` nog eens → redirect instant naar `/admin/login` (guard werkt)
5. Log in met je nieuwe credentials → je komt op `/admin` dashboard

Bevestig met "bootstrap gedaan" + welke email je hebt gebruikt (veiligheidscheck).

- [ ] **Step 4.6: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add middleware.ts app/\(admin\)/admin/bootstrap/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): self-serving /admin/bootstrap — creates first owner, self-closes after"
```

---

## Task 5: Audit log helper

**Files:** Create: `lib/admin/audit.ts`

- [ ] **Step 5.1: Write helper**

```ts
import type { SupabaseClient } from "@supabase/supabase-js";

export type AuditAction =
  | "create" | "update" | "delete" | "activate" | "deactivate"
  | "login" | "logout" | "login_failed"
  | "invite_admin" | "deactivate_admin"
  | "import_csv" | "upload_image" | "reorder_images";

export type AuditEntity =
  | "product" | "variant" | "image" | "set" | "chase_card"
  | "admin_user" | "session" | "import";

type LogInput = {
  action: AuditAction;
  entityType: AuditEntity;
  entityId?: string | null;
  changes?: Record<string, unknown> | null;
  actorId?: string | null;
  actorEmail?: string | null;
};

export async function logAudit(
  supabase: SupabaseClient,
  input: LogInput,
): Promise<void> {
  const { error } = await supabase.from("admin_audit_log").insert({
    actor_id: input.actorId ?? null,
    actor_email: input.actorEmail ?? null,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    changes: input.changes ?? null,
  });
  if (error) {
    // Intentional: audit failures don't break the main action.
    // Log server-side so we can investigate later.
    console.error("[audit] insert failed", error, input);
  }
}
```

- [ ] **Step 5.2: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/admin/audit.ts && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): add logAudit helper"
```

---

## Task 6: Supabase middleware-compatible client + requireAdmin

**Files:** Create: `lib/supabase/middleware.ts`, `lib/admin/auth.ts`

- [ ] **Step 6.1: Middleware client**

Create `lib/supabase/middleware.ts`:
```ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export function createSupabaseMiddlewareClient(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  return { supabase, response };
}
```

- [ ] **Step 6.2: requireAdmin helper**

Create `lib/admin/auth.ts`:
```ts
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminSession = {
  userId: string;
  email: string;
  role: "owner" | "admin" | "staff";
};

export async function requireAdmin(): Promise<AdminSession> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: adminRow, error } = await supabase
    .from("admin_users")
    .select("role,is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !adminRow || !adminRow.is_active) {
    redirect("/login?reason=unauthorized");
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    role: adminRow.role as AdminSession["role"],
  };
}

export async function requireOwner(): Promise<AdminSession> {
  const session = await requireAdmin();
  if (session.role !== "owner") redirect("/admin?reason=forbidden");
  return session;
}
```

- [ ] **Step 6.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/supabase/middleware.ts lib/admin/auth.ts && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): add Supabase middleware client + requireAdmin/Owner helpers"
```

---

## Task 7: Next.js middleware — protect /admin/*

**Files:** Create: `middleware.ts` (root-level)

- [ ] **Step 7.1: Middleware**

Create `middleware.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseMiddlewareClient } from "@/lib/supabase/middleware";

const ADMIN_PREFIX = "/admin";
const LOGIN_PATH = "/login";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname.startsWith(ADMIN_PREFIX);
  if (!isAdminRoute) return NextResponse.next({ request });

  const { supabase, response } = createSupabaseMiddlewareClient(request);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const { data: adminRow } = await supabase
    .from("admin_users")
    .select("is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow?.is_active) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.searchParams.set("reason", "unauthorized");
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
```

- [ ] **Step 7.2: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add middleware.ts && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): middleware guards /admin/* routes"
```

---

## Task 8: Login pagina + server action met rate limit

**Files:**
- Create: `lib/admin/rate-limit-login.ts`
- Create: `app/(admin)/login/page.tsx`
- Create: `app/(admin)/login/action.ts`
- Create: `app/(admin)/login/login-form.tsx` (client)

- [ ] **Step 8.1: Login rate-limit helper**

Create `lib/admin/rate-limit-login.ts`:
```ts
import { checkAndRecordRateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const LIMIT = 10;
const WINDOW_SECONDS = 15 * 60;

export async function checkLoginRateLimit(ip: string) {
  const supabase = createSupabaseAdminClient();
  return checkAndRecordRateLimit(supabase, {
    ip,
    route: "admin_login",
    limit: LIMIT,
    windowSeconds: WINDOW_SECONDS,
  });
}
```

- [ ] **Step 8.2: Login server action**

Create `app/(admin)/login/action.ts`:
```ts
"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkLoginRateLimit } from "@/lib/admin/rate-limit-login";
import { logAudit } from "@/lib/admin/audit";

const schema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
  next: z.string().optional(),
});

export type LoginResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: string };

export async function loginAction(
  _prev: LoginResult | null,
  formData: FormData,
): Promise<LoginResult> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Ongeldig e-mail of wachtwoord." };
  }

  const h = await headers();
  const forwarded = h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "unknown";
  const ip = forwarded.split(",")[0]!.trim();

  const limit = await checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return {
      ok: false,
      error: "Te veel login-pogingen. Probeer over 15 minuten opnieuw.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  const adminClient = createSupabaseAdminClient();

  if (error || !data.user) {
    await logAudit(adminClient, {
      action: "login_failed",
      entityType: "session",
      actorEmail: parsed.data.email,
    });
    return { ok: false, error: "Ongeldig e-mail of wachtwoord." };
  }

  const { data: adminRow } = await supabase
    .from("admin_users")
    .select("is_active")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (!adminRow?.is_active) {
    await supabase.auth.signOut();
    await logAudit(adminClient, {
      action: "login_failed",
      entityType: "session",
      actorEmail: parsed.data.email,
      changes: { reason: "not_admin_or_inactive" },
    });
    return { ok: false, error: "Dit account heeft geen admin-toegang." };
  }

  await adminClient
    .from("admin_users")
    .update({ last_login_at: new Date().toISOString() })
    .eq("user_id", data.user.id);

  await logAudit(adminClient, {
    action: "login",
    entityType: "session",
    actorId: data.user.id,
    actorEmail: data.user.email ?? null,
  });

  const next = parsed.data.next?.startsWith("/admin") ? parsed.data.next : "/admin";
  redirect(next);
}
```

- [ ] **Step 8.3: Login form (client)**

Create `app/(admin)/login/login-form.tsx`:
```tsx
"use client";

import { useActionState } from "react";
import { loginAction, type LoginResult } from "./action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<LoginResult | null, FormData>(
    loginAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="space-y-1.5">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Wachtwoord</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} />
      </div>
      {state && !state.ok ? (
        <p role="alert" className="text-sm text-red-500">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Inloggen..." : "Inloggen"}
      </Button>
    </form>
  );
}
```

- [ ] **Step 8.4: Login page (server)**

Create `app/(admin)/login/page.tsx`:
```tsx
import { LoginForm } from "./login-form";

export const metadata = { title: "Admin login" };

type Props = { searchParams: Promise<{ next?: string; reason?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next, reason } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Admin inloggen</h1>
        <p className="mb-6 text-sm text-muted-foreground">Pokemoenoes beheer</p>
        {reason === "unauthorized" ? (
          <p role="alert" className="mb-4 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
            Je sessie is verlopen of het account is gedeactiveerd. Log opnieuw in.
          </p>
        ) : null}
        {reason === "forbidden" ? (
          <p role="alert" className="mb-4 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
            Geen toegang — deze pagina is alleen voor owners.
          </p>
        ) : null}
        <LoginForm next={next} />
      </div>
    </main>
  );
}
```

- [ ] **Step 8.5: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/admin/rate-limit-login.ts app/\(admin\)/login/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): login page + server action with IP rate limiting + audit log"
```

---

## Task 9: Admin layout (sidebar + topbar)

**Files:**
- Create: `components/admin/admin-sidebar.tsx`
- Create: `components/admin/admin-topbar.tsx`
- Create: `app/(admin)/admin/layout.tsx`

- [ ] **Step 9.1: Sidebar**

Create `components/admin/admin-sidebar.tsx`:
```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, Layers, Sparkles, Mail, ShoppingBag, Users, ClipboardList,
  Truck, UserCircle,
} from "lucide-react";

type Item = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; ownerOnly?: boolean; disabled?: boolean };
const SECTIONS: Array<{ label: string; items: Item[] }> = [
  {
    label: "Overzicht",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Catalogus",
    items: [
      { href: "/admin/products", label: "Producten", icon: Package },
      { href: "/admin/sets", label: "Sets", icon: Layers },
      { href: "/admin/chase-cards", label: "Chase cards", icon: Sparkles },
    ],
  },
  {
    label: "Bestellingen",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag, disabled: true },
      { href: "/admin/shipments", label: "Verzendingen", icon: Truck, disabled: true },
    ],
  },
  {
    label: "Community",
    items: [
      { href: "/admin/waitlist", label: "Waitlist", icon: Mail },
      { href: "/admin/customers", label: "Klanten", icon: UserCircle, disabled: true },
    ],
  },
  {
    label: "Beheer",
    items: [
      { href: "/admin/admins", label: "Admins", icon: Users, ownerOnly: true },
      { href: "/admin/audit-log", label: "Audit log", icon: ClipboardList },
    ],
  },
];

export function AdminSidebar({ role }: { role: "owner" | "admin" | "staff" }) {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r bg-card">
      <div className="border-b p-4">
        <p className="text-sm font-semibold">Pokemoenoes</p>
        <p className="text-xs text-muted-foreground">Admin</p>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto p-3">
        {SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items
                .filter((i) => !i.ownerOnly || role === "owner")
                .map(({ href, label, icon: Icon, disabled }) => {
                  const active = pathname === href || pathname.startsWith(href + "/");
                  if (disabled) {
                    return (
                      <li key={href}>
                        <span
                          className="flex cursor-not-allowed items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground/50"
                          title="Beschikbaar in volgende fase"
                        >
                          <Icon className="size-4" />
                          <span>{label}</span>
                          <span className="ml-auto text-[9px] uppercase tracking-wider">Binnenkort</span>
                        </span>
                      </li>
                    );
                  }
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${active ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted"}`}
                      >
                        <Icon className="size-4" />
                        <span>{label}</span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
```

- [ ] **Step 9.2: Topbar (logout)**

Create `components/admin/admin-topbar.tsx`:
```tsx
"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminTopbar({ email }: { email: string }) {
  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/login";
  }
  return (
    <header className="flex h-14 items-center justify-between border-b bg-card px-4">
      <div className="text-sm text-muted-foreground">{email}</div>
      <Button variant="ghost" size="sm" onClick={logout}>
        <LogOut className="mr-1 size-4" />
        Uitloggen
      </Button>
    </header>
  );
}
```

- [ ] **Step 9.3: Logout route**

Create `app/api/admin/logout/route.ts`:
```ts
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/admin/audit";

export async function POST() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    await logAudit(createSupabaseAdminClient(), {
      action: "logout",
      entityType: "session",
      actorId: user.id,
      actorEmail: user.email ?? null,
    });
  }
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 9.4: Admin layout**

Create `app/(admin)/admin/layout.tsx`:
```tsx
import { requireAdmin } from "@/lib/admin/auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminTopbar } from "@/components/admin/admin-topbar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar role={session.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar email={session.email} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
```

- [ ] **Step 9.5: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/admin/ app/\(admin\)/admin/layout.tsx app/api/admin/logout/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): sidebar + topbar + guarded layout + logout route"
```

---

## Task 10: Dashboard home + login visual check

**Files:**
- Create: `components/admin/kpi-card.tsx`
- Create: `components/admin/audit-list.tsx`
- Create: `app/(admin)/admin/page.tsx`

- [ ] **Step 10.1: KPI card**

Create `components/admin/kpi-card.tsx`:
```tsx
import type { ComponentType } from "react";

export function KpiCard({
  label, value, sublabel, icon: Icon, tone = "default",
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: ComponentType<{ className?: string }>;
  tone?: "default" | "warn";
}) {
  return (
    <div className={`rounded-xl border bg-card p-4 ${tone === "warn" ? "border-orange-500/30" : ""}`}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <Icon className={`size-4 ${tone === "warn" ? "text-orange-500" : "text-primary"}`} />
      </div>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      {sublabel ? <p className="mt-1 text-xs text-muted-foreground">{sublabel}</p> : null}
    </div>
  );
}
```

- [ ] **Step 10.2: Audit list**

Create `components/admin/audit-list.tsx`:
```tsx
type Entry = {
  id: number;
  created_at: string;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
};

export function AuditList({ entries }: { entries: Entry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">Nog geen activiteit.</p>;
  }
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {entries.map((e) => (
        <li key={e.id} className="flex items-center justify-between gap-4 p-3 text-sm">
          <div>
            <span className="font-medium">{e.actor_email ?? "—"}</span>{" "}
            <span className="text-muted-foreground">{e.action}</span>{" "}
            <span>{e.entity_type}{e.entity_id ? ` ${e.entity_id.slice(0, 8)}…` : ""}</span>
          </div>
          <time className="shrink-0 text-xs text-muted-foreground">
            {new Date(e.created_at).toLocaleString("nl-NL")}
          </time>
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 10.3a: Quick actions component**

Create `components/admin/quick-actions.tsx`:
```tsx
import Link from "next/link";
import { Plus, Package, Sparkles, Upload } from "lucide-react";

const ACTIONS = [
  { href: "/admin/products/new", label: "Nieuw product", icon: Plus },
  { href: "/admin/products", label: "Voorraad bijwerken", icon: Package },
  { href: "/admin/chase-cards", label: "Chase prijzen", icon: Sparkles },
  { href: "/admin/products/import", label: "CSV import", icon: Upload },
];

export function QuickActions() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {ACTIONS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="group flex items-center gap-3 rounded-xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
        >
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <Icon className="size-4" />
          </div>
          <span className="text-sm font-medium">{label}</span>
        </Link>
      ))}
    </div>
  );
}
```

- [ ] **Step 10.3b: Dashboard page met quick actions**

Create `app/(admin)/admin/page.tsx`:
```tsx
import { Package, Layers, AlertTriangle, Mail } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/admin/kpi-card";
import { AuditList } from "@/components/admin/audit-list";
import { QuickActions } from "@/components/admin/quick-actions";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();

  const [products, sets, variants, waitlist, audit] = await Promise.all([
    supabase.from("products").select("id,is_active", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("sets").select("id", { count: "exact", head: true }),
    supabase.from("product_variants").select("stock,price_cents").order("stock", { ascending: true }),
    supabase.from("launch_waitlist").select("id", { count: "exact", head: true }),
    supabase.from("admin_audit_log").select("id,created_at,actor_email,action,entity_type,entity_id").order("created_at", { ascending: false }).limit(10),
  ]);

  const variantRows = variants.data ?? [];
  const totalStockValue = variantRows.reduce((sum, v) => sum + (v.stock * v.price_cents), 0);
  const lowStockCount = variantRows.filter((v) => v.stock > 0 && v.stock <= 3).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overzicht van je catalogus</p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Quick actions</h2>
        <QuickActions />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Status</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="Actieve producten" value={products.count ?? 0} icon={Package} />
          <KpiCard label="Sets" value={sets.count ?? 0} icon={Layers} />
          <KpiCard label="Voorraadwaarde" value={`€ ${Math.round(totalStockValue / 100).toLocaleString("nl-NL")}`} sublabel="bruto incl BTW" icon={Package} />
          <KpiCard label="Low-stock (≤3)" value={lowStockCount} sublabel={lowStockCount > 0 ? "Actie vereist" : "Alles oké"} icon={AlertTriangle} tone={lowStockCount > 0 ? "warn" : "default"} />
          <KpiCard label="Waitlist" value={waitlist.count ?? 0} icon={Mail} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Recente activiteit</h2>
        <AuditList entries={audit.data ?? []} />
      </section>
    </div>
  );
}
```

- [ ] **Step 10.4: 🙋 JOUW-CHECKPOINT — login flow visueel**

```bash
cd c:/Users/pc/Pokemoenoes && npm run dev
```

Open **http://localhost:3000/admin** — je moet naar `/login?next=%2Fadmin` redirecten. Log in met je owner-credentials. Je komt op dashboard uit met:
- 5 KPI kaarten (producten, sets, voorraadwaarde, low-stock, waitlist)
- "Recente activiteit" toont minstens je eigen login
- Sidebar met nav inclusief "Admins" (alleen voor owner zichtbaar)
- Topbar met je e-mail en "Uitloggen" knop

Tests:
- Klik Uitloggen → terug naar login
- Probeer na logout direct `/admin` → redirect naar login
- Probeer 11× snel achtereen met fout wachtwoord → 11e toont "Te veel login-pogingen"

Bevestig met "login werkt".

- [ ] **Step 10.5: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/\(admin\)/admin/page.tsx components/admin/kpi-card.tsx components/admin/audit-list.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): dashboard home with KPIs + recent audit"
```

---

## Task 11: Product Zod schemas

**Files:** Create: `lib/admin/product-schema.ts`

- [ ] **Step 11.1: Schemas**

Create `lib/admin/product-schema.ts`:
```ts
import { z } from "zod";

const baseFields = {
  name: z.string().trim().min(1, "Naam verplicht"),
  slug: z.string().trim().min(1).regex(/^[a-z0-9-]+$/, "Alleen lowercase, cijfers, koppeltekens"),
  set_id: z.string().uuid().nullable(),
  language: z.enum(["nl", "en", "jp", "de"]),
  description: z.string().optional().nullable(),
  is_featured: z.boolean(),
  is_preorder: z.boolean(),
  is_active: z.boolean(),
  release_date: z.string().optional().nullable(),
};

const sealedVariant = z.object({
  id: z.string().uuid().optional(),
  price_cents: z.coerce.number().int().positive(),
  compare_at_price_cents: z.coerce.number().int().positive().nullable().optional(),
  stock: z.coerce.number().int().min(0),
});

const conditionVariant = z.object({
  id: z.string().uuid().optional(),
  variant_value: z.enum(["NM", "LP", "MP", "HP"]),
  price_cents: z.coerce.number().int().positive(),
  compare_at_price_cents: z.coerce.number().int().positive().nullable().optional(),
  stock: z.coerce.number().int().min(0),
});

const gradeVariant = z.object({
  id: z.string().uuid().optional(),
  variant_value: z.string().trim().min(1),
  grading_company: z.enum(["PSA", "CGC", "BGS"]),
  cert_number: z.string().trim().min(1).nullable().optional(),
  price_cents: z.coerce.number().int().positive(),
  stock: z.coerce.number().int().min(0),
});

export const sealedProductSchema = z.object({
  ...baseFields,
  type: z.literal("sealed"),
  variant: sealedVariant,
  chase_cards: z.array(z.object({
    id: z.string().uuid().optional(),
    card_name: z.string().trim().min(1),
    variant: z.string().trim().optional().nullable(),
    psa10_price_cents: z.coerce.number().int().positive(),
    rank: z.coerce.number().int().min(1).max(99),
  })).max(10).optional(),
});

export const rawProductSchema = z.object({
  ...baseFields,
  type: z.literal("single"),
  subtype: z.literal("raw"),
  variants: z.array(conditionVariant).min(1).max(4).refine(
    (arr) => new Set(arr.map((v) => v.variant_value)).size === arr.length,
    "Geen duplicate condities toegestaan",
  ),
});

export const gradedProductSchema = z.object({
  ...baseFields,
  type: z.literal("single"),
  subtype: z.literal("graded"),
  variants: z.array(gradeVariant).min(1),
});

export const accessorySchema = z.object({
  ...baseFields,
  type: z.literal("accessory"),
  variant: sealedVariant,
});

export const productFormSchema = z.discriminatedUnion("formType", [
  sealedProductSchema.extend({ formType: z.literal("sealed") }),
  rawProductSchema.extend({ formType: z.literal("raw") }),
  gradedProductSchema.extend({ formType: z.literal("graded") }),
  accessorySchema.extend({ formType: z.literal("accessory") }),
]);

export type ProductFormInput = z.infer<typeof productFormSchema>;
```

- [ ] **Step 11.2: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/admin/product-schema.ts && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): Zod schemas per product variant-type"
```

---

## Task 12: Product save server action

**Files:** Create: `app/(admin)/admin/products/actions.ts`

- [ ] **Step 12.1: Save action**

Create `app/(admin)/admin/products/actions.ts`:
```ts
"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";
import { productFormSchema, type ProductFormInput } from "@/lib/admin/product-schema";

export async function saveProductAction(input: unknown): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const session = await requireAdmin();
  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
  }
  const data = parsed.data as ProductFormInput & { id?: string };

  const supabase = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();

  // Upsert product
  const productRow = {
    name: data.name,
    slug: data.slug,
    type: data.type,
    set_id: data.set_id,
    language: data.language,
    description: data.description ?? null,
    is_featured: data.is_featured,
    is_preorder: data.is_preorder,
    is_active: data.is_active,
    release_date: data.release_date ?? null,
    last_modified_by: session.userId,
  };

  // Check existing for audit diff
  let existingProduct: Record<string, unknown> | null = null;
  const id = (input as { id?: string }).id;
  if (id) {
    const { data: existing } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
    existingProduct = existing ?? null;
  }

  const { data: saved, error: saveErr } = id
    ? await supabase.from("products").update(productRow).eq("id", id).select().single()
    : await supabase.from("products").insert(productRow).select().single();

  if (saveErr || !saved) {
    return { ok: false, error: saveErr?.message ?? "Onbekende fout bij opslaan" };
  }

  // Replace variants (delete + insert) for simplicity
  await supabase.from("product_variants").delete().eq("product_id", saved.id);

  const variantRows: Array<Record<string, unknown>> = [];
  if (data.formType === "sealed" || data.formType === "accessory") {
    variantRows.push({
      product_id: saved.id,
      variant_type: "none",
      variant_value: null,
      price_cents: data.variant.price_cents,
      compare_at_price_cents: data.variant.compare_at_price_cents ?? null,
      stock: data.variant.stock,
      last_modified_by: session.userId,
    });
  } else if (data.formType === "raw") {
    for (const v of data.variants) {
      variantRows.push({
        product_id: saved.id,
        variant_type: "condition",
        variant_value: v.variant_value,
        price_cents: v.price_cents,
        compare_at_price_cents: v.compare_at_price_cents ?? null,
        stock: v.stock,
        last_modified_by: session.userId,
      });
    }
  } else if (data.formType === "graded") {
    for (const v of data.variants) {
      variantRows.push({
        product_id: saved.id,
        variant_type: "grade",
        variant_value: v.variant_value,
        grading_company: v.grading_company,
        cert_number: v.cert_number ?? null,
        price_cents: v.price_cents,
        stock: v.stock,
        last_modified_by: session.userId,
      });
    }
  }
  if (variantRows.length > 0) {
    const { error: vErr } = await supabase.from("product_variants").insert(variantRows);
    if (vErr) return { ok: false, error: `Variants: ${vErr.message}` };
  }

  // Chase cards (sealed only)
  if (data.formType === "sealed" && data.chase_cards) {
    await supabase.from("chase_cards").delete().eq("product_id", saved.id);
    if (data.chase_cards.length > 0) {
      await supabase.from("chase_cards").insert(
        data.chase_cards.map((c) => ({
          product_id: saved.id,
          card_name: c.card_name,
          variant: c.variant ?? null,
          psa10_price_cents: c.psa10_price_cents,
          rank: c.rank,
          last_modified_by: session.userId,
        })),
      );
    }
  }

  await logAudit(adminClient, {
    action: id ? "update" : "create",
    entityType: "product",
    entityId: saved.id,
    actorId: session.userId,
    actorEmail: session.email,
    changes: id ? { before: existingProduct, after: saved } : null,
  });

  revalidatePath("/admin/products");
  revalidatePath(`/product/${saved.slug}`);
  return { ok: true, id: saved.id };
}

export async function deleteProductAction(id: string) {
  const session = await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  await logAudit(createSupabaseAdminClient(), {
    action: "delete",
    entityType: "product",
    entityId: id,
    actorId: session.userId,
    actorEmail: session.email,
    changes: { before: existing },
  });
  revalidatePath("/admin/products");
  return { ok: true };
}
```

- [ ] **Step 12.2: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/\(admin\)/admin/products/actions.ts && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): saveProduct + deleteProduct server actions with audit"
```

---

## Task 13: Product list page

**Files:** Create: `app/(admin)/admin/products/page.tsx`, `components/admin/products-table.tsx`

- [ ] **Step 13.1: Products table client component**

Create `components/admin/products-table.tsx`:
```tsx
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { deleteProductAction } from "@/app/(admin)/admin/products/actions";

type Row = {
  id: string;
  name: string;
  slug: string;
  type: string;
  is_active: boolean;
  is_featured: boolean;
  set_name: string | null;
  stock: number;
};

export function ProductsTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const filtered = rows.filter((r) =>
    r.name.toLowerCase().includes(q.toLowerCase()) || r.slug.includes(q.toLowerCase()),
  );

  async function onDelete(id: string, name: string) {
    if (!confirm(`"${name}" verwijderen? Dit is permanent.`)) return;
    const res = await deleteProductAction(id);
    if (res.ok) { toast.success("Verwijderd"); router.refresh(); }
    else toast.error(res.error);
  }

  return (
    <div className="space-y-3">
      <Input placeholder="Zoek producten…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">Naam</th>
              <th className="px-3 py-2 text-left">Type</th>
              <th className="px-3 py-2 text-left">Set</th>
              <th className="px-3 py-2 text-right">Stock</th>
              <th className="px-3 py-2 text-center">Actief</th>
              <th className="px-3 py-2 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2">
                  <Link href={`/admin/products/${r.id}/edit`} className="font-medium hover:text-primary">{r.name}</Link>
                  <div className="text-xs text-muted-foreground">{r.slug}</div>
                </td>
                <td className="px-3 py-2 capitalize">{r.type}</td>
                <td className="px-3 py-2">{r.set_name ?? "—"}</td>
                <td className="px-3 py-2 text-right">{r.stock}</td>
                <td className="px-3 py-2 text-center">
                  <Switch checked={r.is_active} disabled aria-readonly />
                </td>
                <td className="px-3 py-2 text-right">
                  <Button variant="ghost" size="sm" onClick={() => onDelete(r.id, r.name)}>Verwijder</Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Geen producten gevonden.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 13.2: Page**

Create `app/(admin)/admin/products/page.tsx`:
```tsx
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ProductsTable } from "@/components/admin/products-table";

export default async function AdminProductsPage() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select("id,name,slug,type,is_active,is_featured,sets:set_id(name),product_variants(stock)")
    .order("created_at", { ascending: false });
  if (error) throw error;

  type Row = { id: string; name: string; slug: string; type: string; is_active: boolean; is_featured: boolean; sets: { name: string } | null; product_variants: { stock: number }[] };
  const rows = ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    type: r.type,
    is_active: r.is_active,
    is_featured: r.is_featured,
    set_name: r.sets?.name ?? null,
    stock: r.product_variants.reduce((s, v) => s + v.stock, 0),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Producten</h1>
          <p className="text-sm text-muted-foreground">{rows.length} items</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" render={<Link href="/admin/products/import" />}>CSV import</Button>
          <Button render={<Link href="/admin/products/new" />}>Nieuw product</Button>
        </div>
      </div>
      <ProductsTable rows={rows} />
    </div>
  );
}
```

- [ ] **Step 13.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/\(admin\)/admin/products/page.tsx components/admin/products-table.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): products list with search + delete"
```

---

## Task 14: Product form — conditional variants

**Files:**
- Create: `components/admin/product-form.tsx` (main)
- Create: `components/admin/product-variants-sealed.tsx`
- Create: `components/admin/product-variants-raw.tsx`
- Create: `components/admin/product-variants-graded.tsx`
- Create: `components/admin/product-chase-cards-editor.tsx`

- [ ] **Step 14.1: Sealed variant sub-form**

Create `components/admin/product-variants-sealed.tsx`:
```tsx
"use client";

import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProductVariantsSealed() {
  const { register, formState: { errors } } = useFormContext();
  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="mb-3 font-semibold">Prijs & voorraad</h3>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label htmlFor="variant.price_cents">Prijs (cent)</Label>
          <Input id="variant.price_cents" type="number" min={1} {...register("variant.price_cents")} />
        </div>
        <div>
          <Label htmlFor="variant.compare_at_price_cents">Was-prijs (cent, optioneel)</Label>
          <Input id="variant.compare_at_price_cents" type="number" {...register("variant.compare_at_price_cents")} />
        </div>
        <div>
          <Label htmlFor="variant.stock">Voorraad</Label>
          <Input id="variant.stock" type="number" min={0} {...register("variant.stock")} />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 14.2: Raw variant sub-form**

Create `components/admin/product-variants-raw.tsx`:
```tsx
"use client";

import { useFormContext, useFieldArray } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CONDITIONS = ["NM", "LP", "MP", "HP"] as const;

export function ProductVariantsRaw() {
  const { control, register, watch } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: "variants" });
  const used = new Set<string>((watch("variants") ?? []).map((v: { variant_value: string }) => v.variant_value));
  const available = CONDITIONS.filter((c) => !used.has(c));

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">Condities</h3>
        {available.length > 0 ? (
          <Button type="button" variant="outline" size="sm" onClick={() => append({ variant_value: available[0], price_cents: 0, stock: 0 })}>
            <Plus className="mr-1 size-4" /> Conditie toevoegen
          </Button>
        ) : null}
      </div>
      <div className="space-y-2">
        {fields.map((f, idx) => (
          <div key={f.id} className="grid grid-cols-[80px_1fr_1fr_1fr_auto] items-end gap-2">
            <div>
              <Label className="text-xs">Conditie</Label>
              <select {...register(`variants.${idx}.variant_value`)} className="h-8 w-full rounded-md border bg-background px-2 text-sm">
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs">Prijs (cent)</Label>
              <Input type="number" min={1} {...register(`variants.${idx}.price_cents`)} />
            </div>
            <div>
              <Label className="text-xs">Was-prijs</Label>
              <Input type="number" {...register(`variants.${idx}.compare_at_price_cents`)} />
            </div>
            <div>
              <Label className="text-xs">Voorraad</Label>
              <Input type="number" min={0} {...register(`variants.${idx}.stock`)} />
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={() => remove(idx)}>
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        {fields.length === 0 ? <p className="text-sm text-muted-foreground">Voeg minstens één conditie toe.</p> : null}
      </div>
    </div>
  );
}
```

- [ ] **Step 14.3: Graded variant sub-form**

Create `components/admin/product-variants-graded.tsx`:
```tsx
"use client";

import { useFormContext, useFieldArray } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProductVariantsGraded() {
  const { control, register } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: "variants" });

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">Grades</h3>
        <Button type="button" variant="outline" size="sm" onClick={() => append({ grading_company: "PSA", variant_value: "", cert_number: "", price_cents: 0, stock: 1 })}>
          <Plus className="mr-1 size-4" /> Grade toevoegen
        </Button>
      </div>
      <div className="space-y-2">
        {fields.map((f, idx) => (
          <div key={f.id} className="grid grid-cols-[80px_90px_140px_1fr_80px_auto] items-end gap-2">
            <div>
              <Label className="text-xs">Bedrijf</Label>
              <select {...register(`variants.${idx}.grading_company`)} className="h-8 w-full rounded-md border bg-background px-2 text-sm">
                <option value="PSA">PSA</option>
                <option value="CGC">CGC</option>
                <option value="BGS">BGS</option>
              </select>
            </div>
            <div>
              <Label className="text-xs">Grade</Label>
              <Input placeholder="10" {...register(`variants.${idx}.variant_value`)} />
            </div>
            <div>
              <Label className="text-xs">Cert #</Label>
              <Input {...register(`variants.${idx}.cert_number`)} />
            </div>
            <div>
              <Label className="text-xs">Prijs (cent)</Label>
              <Input type="number" min={1} {...register(`variants.${idx}.price_cents`)} />
            </div>
            <div>
              <Label className="text-xs">Stock</Label>
              <Input type="number" min={0} {...register(`variants.${idx}.stock`)} />
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={() => remove(idx)}>
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 14.4: Chase cards editor**

Create `components/admin/product-chase-cards-editor.tsx`:
```tsx
"use client";

import { useFormContext, useFieldArray } from "react-hook-form";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProductChaseCardsEditor() {
  const { control, register } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: "chase_cards" });

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-1 font-semibold"><Sparkles className="size-4 text-primary" /> Chase cards</h3>
        <Button type="button" variant="outline" size="sm" onClick={() => append({ card_name: "", variant: "", psa10_price_cents: 0, rank: fields.length + 1 })}>
          <Plus className="mr-1 size-4" /> Toevoegen
        </Button>
      </div>
      <div className="space-y-2">
        {fields.map((f, idx) => (
          <div key={f.id} className="grid grid-cols-[50px_2fr_1fr_1fr_auto] items-end gap-2">
            <div>
              <Label className="text-xs">#</Label>
              <Input type="number" min={1} {...register(`chase_cards.${idx}.rank`)} />
            </div>
            <div>
              <Label className="text-xs">Kaartnaam</Label>
              <Input placeholder="Charizard ex" {...register(`chase_cards.${idx}.card_name`)} />
            </div>
            <div>
              <Label className="text-xs">Variant</Label>
              <Input placeholder="SIR" {...register(`chase_cards.${idx}.variant`)} />
            </div>
            <div>
              <Label className="text-xs">PSA10 (cent)</Label>
              <Input type="number" min={1} {...register(`chase_cards.${idx}.psa10_price_cents`)} />
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={() => remove(idx)}>
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 14.5: Product form parent**

Create `components/admin/product-form.tsx`:
```tsx
"use client";

import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ProductVariantsSealed } from "./product-variants-sealed";
import { ProductVariantsRaw } from "./product-variants-raw";
import { ProductVariantsGraded } from "./product-variants-graded";
import { ProductChaseCardsEditor } from "./product-chase-cards-editor";
import { ProductImagesUploader } from "./product-images-uploader";
import { saveProductAction } from "@/app/(admin)/admin/products/actions";

export type FormInitial = {
  id?: string;
  formType: "sealed" | "raw" | "graded" | "accessory";
  name?: string;
  slug?: string;
  set_id?: string | null;
  language?: "nl" | "en" | "jp" | "de";
  description?: string | null;
  is_featured?: boolean;
  is_preorder?: boolean;
  is_active?: boolean;
  release_date?: string | null;
  variant?: { price_cents: number; compare_at_price_cents?: number | null; stock: number };
  variants?: Array<Record<string, unknown>>;
  chase_cards?: Array<Record<string, unknown>>;
};

export function ProductForm({
  initial, sets, existingImages = [],
}: {
  initial: FormInitial;
  sets: Array<{ id: string; name: string }>;
  existingImages?: Array<{ id: string; url: string; alt: string; sort_order: number }>;
}) {
  const router = useRouter();
  const methods = useForm({
    defaultValues: {
      formType: initial.formType,
      type: initial.formType === "raw" || initial.formType === "graded" ? "single" : initial.formType,
      name: initial.name ?? "",
      slug: initial.slug ?? "",
      set_id: initial.set_id ?? null,
      language: initial.language ?? "en",
      description: initial.description ?? "",
      is_featured: initial.is_featured ?? false,
      is_preorder: initial.is_preorder ?? false,
      is_active: initial.is_active ?? true,
      release_date: initial.release_date ?? null,
      variant: initial.variant ?? { price_cents: 0, compare_at_price_cents: null, stock: 0 },
      variants: initial.variants ?? [],
      chase_cards: initial.chase_cards ?? [],
    },
  });

  async function onSubmit(values: unknown) {
    const payload = { ...values as object, id: initial.id };
    const res = await saveProductAction(payload);
    if (res.ok) {
      toast.success("Opgeslagen");
      router.push(`/admin/products/${res.id}/edit`);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  const formType = methods.watch("formType");

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-6">
        {/* Type picker */}
        <div className="rounded-xl border bg-card p-4">
          <Label className="mb-2 block">Type product</Label>
          <div className="grid grid-cols-4 gap-2">
            {(["sealed", "raw", "graded", "accessory"] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => {
                  if (t !== formType && !confirm("Variant-data gaat verloren. Doorgaan?")) return;
                  methods.setValue("formType", t);
                  methods.setValue("type", t === "raw" || t === "graded" ? "single" : t);
                  methods.setValue("variants", []);
                  methods.setValue("variant", { price_cents: 0, compare_at_price_cents: null, stock: 0 });
                }}
                className={`rounded-lg border p-3 text-sm font-medium capitalize transition-colors ${formType === t ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}
              >
                {t === "raw" ? "Raw Single" : t === "graded" ? "Graded Single" : t}
              </button>
            ))}
          </div>
        </div>

        {/* Shared fields */}
        <div className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 font-semibold">Basisgegevens</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label htmlFor="name">Naam</Label>
              <Input id="name" {...methods.register("name", { required: true })} />
            </div>
            <div>
              <Label htmlFor="slug">Slug</Label>
              <Input id="slug" {...methods.register("slug", { required: true })} />
            </div>
            <div>
              <Label htmlFor="language">Taal</Label>
              <select id="language" {...methods.register("language")} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
                <option value="en">Engels</option>
                <option value="nl">Nederlands</option>
                <option value="jp">Japans</option>
                <option value="de">Duits</option>
              </select>
            </div>
            <div>
              <Label htmlFor="set_id">Set</Label>
              <select id="set_id" {...methods.register("set_id")} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
                <option value="">— geen set —</option>
                {sets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="release_date">Release datum</Label>
              <Input id="release_date" type="date" {...methods.register("release_date")} />
            </div>
            <div className="col-span-2">
              <Label htmlFor="description">Beschrijving</Label>
              <Textarea id="description" rows={3} {...methods.register("description")} />
            </div>
            <div className="col-span-2 flex gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={methods.watch("is_active")} onCheckedChange={(v) => methods.setValue("is_active", v)} /> Actief
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={methods.watch("is_featured")} onCheckedChange={(v) => methods.setValue("is_featured", v)} /> Featured
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={methods.watch("is_preorder")} onCheckedChange={(v) => methods.setValue("is_preorder", v)} /> Pre-order
              </label>
            </div>
          </div>
        </div>

        {/* Conditional variants */}
        {formType === "sealed" || formType === "accessory" ? <ProductVariantsSealed /> : null}
        {formType === "raw" ? <ProductVariantsRaw /> : null}
        {formType === "graded" ? <ProductVariantsGraded /> : null}

        {/* Chase cards for sealed */}
        {formType === "sealed" ? <ProductChaseCardsEditor /> : null}

        {/* Images */}
        {initial.id ? (
          <ProductImagesUploader productId={initial.id} initial={existingImages} />
        ) : (
          <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Afbeeldingen kun je uploaden na eerste opslag.</div>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => router.back()}>Annuleren</Button>
          <Button type="submit" disabled={methods.formState.isSubmitting}>
            {methods.formState.isSubmitting ? "Opslaan…" : "Opslaan"}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
```

- [ ] **Step 14.6: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/admin/product-form.tsx components/admin/product-variants-sealed.tsx components/admin/product-variants-raw.tsx components/admin/product-variants-graded.tsx components/admin/product-chase-cards-editor.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): product form with type-picker + conditional variant editors + chase cards"
```

---

## Task 15: New / edit product pages

**Files:**
- Create: `app/(admin)/admin/products/new/page.tsx`
- Create: `app/(admin)/admin/products/[id]/edit/page.tsx`

- [ ] **Step 15.1: New page**

Create `app/(admin)/admin/products/new/page.tsx`:
```tsx
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProductForm } from "@/components/admin/product-form";

export default async function NewProductPage() {
  const supabase = await createSupabaseServerClient();
  const { data: sets } = await supabase.from("sets").select("id,name").order("name");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Nieuw product</h1>
      <ProductForm initial={{ formType: "sealed" }} sets={sets ?? []} />
    </div>
  );
}
```

- [ ] **Step 15.2: Edit page**

Create `app/(admin)/admin/products/[id]/edit/page.tsx`:
```tsx
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProductForm, type FormInitial } from "@/components/admin/product-form";

type Props = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: product } = await supabase
    .from("products")
    .select("*,product_variants(*),product_images(id,url,alt,sort_order),chase_cards(id,card_name,variant,psa10_price_cents,rank)")
    .eq("id", id)
    .maybeSingle();
  if (!product) notFound();

  type VariantRow = { id: string; variant_type: string; variant_value: string | null; price_cents: number; compare_at_price_cents: number | null; stock: number; grading_company: string | null; cert_number: string | null };
  type RawProduct = typeof product & { product_variants: VariantRow[]; product_images: FormInitial["variants"]; chase_cards: FormInitial["chase_cards"] };
  const raw = product as unknown as RawProduct;
  const variants = raw.product_variants;

  let formType: FormInitial["formType"];
  if (product.type === "sealed") formType = "sealed";
  else if (product.type === "accessory") formType = "accessory";
  else if (variants.some((v) => v.variant_type === "grade")) formType = "graded";
  else formType = "raw";

  const initial: FormInitial = {
    id: product.id,
    formType,
    name: product.name,
    slug: product.slug,
    set_id: product.set_id,
    language: product.language,
    description: product.description,
    is_active: product.is_active,
    is_featured: product.is_featured,
    is_preorder: product.is_preorder,
    release_date: product.release_date,
    variant: formType === "sealed" || formType === "accessory" ? {
      price_cents: variants[0]?.price_cents ?? 0,
      compare_at_price_cents: variants[0]?.compare_at_price_cents ?? null,
      stock: variants[0]?.stock ?? 0,
    } : undefined,
    variants: formType === "raw" || formType === "graded" ? variants.map((v) => ({
      id: v.id,
      variant_value: v.variant_value,
      price_cents: v.price_cents,
      compare_at_price_cents: v.compare_at_price_cents,
      stock: v.stock,
      grading_company: v.grading_company,
      cert_number: v.cert_number,
    })) : undefined,
    chase_cards: raw.chase_cards as FormInitial["chase_cards"],
  };

  const { data: sets } = await supabase.from("sets").select("id,name").order("name");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{product.name} bewerken</h1>
      <ProductForm initial={initial} sets={sets ?? []} existingImages={raw.product_images as unknown as Array<{ id: string; url: string; alt: string; sort_order: number }>} />
    </div>
  );
}
```

- [ ] **Step 15.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/\(admin\)/admin/products/new/ app/\(admin\)/admin/products/\[id\]/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): new + edit product pages"
```

---

## Task 16: Image uploader — client + API route

**Files:**
- Create: `lib/admin/storage.ts`
- Create: `app/api/admin/upload/route.ts`
- Create: `app/api/admin/images/[id]/route.ts`
- Create: `app/api/admin/images/reorder/route.ts`
- Create: `components/admin/product-images-uploader.tsx`

- [ ] **Step 16.1: Storage helpers**

Create `lib/admin/storage.ts`:
```ts
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function uploadProductImage(productId: string, file: File, alt: string): Promise<{ url: string; path: string }> {
  const supabase = createSupabaseAdminClient();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "webp";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const path = `products/${productId}/${filename}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage.from("product-images").upload(path, buffer, {
    contentType: file.type,
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export async function deleteProductImageFile(path: string): Promise<void> {
  const supabase = createSupabaseAdminClient();
  await supabase.storage.from("product-images").remove([path]);
}

/** Extract the storage path from a public URL (strips the bucket prefix) */
export function storagePathFromUrl(publicUrl: string): string | null {
  const marker = "/storage/v1/object/public/product-images/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return publicUrl.slice(idx + marker.length);
}
```

- [ ] **Step 16.2: Upload route**

Create `app/api/admin/upload/route.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { uploadProductImage } from "@/lib/admin/storage";
import { logAudit } from "@/lib/admin/audit";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  const session = await requireAdmin();
  const formData = await request.formData();
  const productId = formData.get("product_id");
  if (typeof productId !== "string") {
    return NextResponse.json({ ok: false, error: "product_id verplicht" }, { status: 400 });
  }
  const files = formData.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ ok: false, error: "Geen bestanden" }, { status: 400 });
  }

  const adminClient = createSupabaseAdminClient();
  const { data: existing } = await adminClient
    .from("product_images")
    .select("id,sort_order")
    .eq("product_id", productId)
    .order("sort_order", { ascending: false })
    .limit(1);
  let nextOrder = ((existing ?? [])[0]?.sort_order ?? -1) + 1;

  const uploaded: Array<{ id: string; url: string }> = [];
  for (const file of files) {
    if (file.size > MAX_SIZE) return NextResponse.json({ ok: false, error: `${file.name} > 5 MB` }, { status: 400 });
    if (!ALLOWED_MIMES.has(file.type)) return NextResponse.json({ ok: false, error: `${file.name} heeft ongeldig type` }, { status: 400 });
    const { url } = await uploadProductImage(productId, file, file.name);
    const { data: img, error } = await adminClient
      .from("product_images")
      .insert({
        product_id: productId,
        url,
        alt: file.name.replace(/\.[^.]+$/, ""),
        sort_order: nextOrder++,
        last_modified_by: session.userId,
      })
      .select("id")
      .single();
    if (error || !img) return NextResponse.json({ ok: false, error: error?.message }, { status: 500 });
    await logAudit(adminClient, {
      action: "upload_image",
      entityType: "image",
      entityId: img.id,
      actorId: session.userId,
      actorEmail: session.email,
    });
    uploaded.push({ id: img.id, url });
  }

  return NextResponse.json({ ok: true, images: uploaded });
}
```

- [ ] **Step 16.3: Delete image route**

Create `app/api/admin/images/[id]/route.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { deleteProductImageFile, storagePathFromUrl } from "@/lib/admin/storage";
import { logAudit } from "@/lib/admin/audit";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();
  const { id } = await params;
  const client = createSupabaseAdminClient();
  const { data: img } = await client.from("product_images").select("*").eq("id", id).maybeSingle();
  if (!img) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  const path = storagePathFromUrl(img.url);
  if (path) await deleteProductImageFile(path);
  await client.from("product_images").delete().eq("id", id);
  await logAudit(client, { action: "delete", entityType: "image", entityId: id, actorId: session.userId, actorEmail: session.email });
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 16.4: Reorder route**

Create `app/api/admin/images/reorder/route.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/admin/audit";

export async function PATCH(request: NextRequest) {
  const session = await requireAdmin();
  const body = (await request.json()) as { items: Array<{ id: string; sort_order: number }> };
  const client = createSupabaseAdminClient();
  for (const item of body.items) {
    await client.from("product_images").update({ sort_order: item.sort_order }).eq("id", item.id);
  }
  await logAudit(client, { action: "reorder_images", entityType: "image", actorId: session.userId, actorEmail: session.email });
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 16.5: Uploader component**

Create `components/admin/product-images-uploader.tsx`:
```tsx
"use client";

import Image from "next/image";
import { useState } from "react";
import imageCompression from "browser-image-compression";
import { Trash2, UploadCloud, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ImageRow = { id: string; url: string; alt: string; sort_order: number };

export function ProductImagesUploader({ productId, initial }: { productId: string; initial: ImageRow[] }) {
  const [images, setImages] = useState<ImageRow[]>(initial.sort((a, b) => a.sort_order - b.sort_order));
  const [uploading, setUploading] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.set("product_id", productId);
      for (const file of Array.from(files)) {
        const compressed = await imageCompression(file, {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
          fileType: "image/webp",
        });
        form.append("files", compressed, compressed.name.replace(/\.[^.]+$/, ".webp"));
      }
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      // Optimistic: append returned URLs with placeholder order
      setImages((prev) => [...prev, ...data.images.map((i: { id: string; url: string }, idx: number) => ({ id: i.id, url: i.url, alt: "", sort_order: prev.length + idx }))]);
      toast.success(`${data.images.length} foto(s) geüpload`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function deleteImage(id: string) {
    if (!confirm("Afbeelding verwijderen?")) return;
    const res = await fetch(`/api/admin/images/${id}`, { method: "DELETE" });
    if ((await res.json()).ok) {
      setImages((prev) => prev.filter((i) => i.id !== id));
      toast.success("Verwijderd");
    }
  }

  async function reorder(id: string, direction: -1 | 1) {
    const idx = images.findIndex((i) => i.id === id);
    const swap = idx + direction;
    if (swap < 0 || swap >= images.length) return;
    const next = [...images];
    [next[idx], next[swap]] = [next[swap], next[idx]];
    next.forEach((img, i) => (img.sort_order = i));
    setImages(next);
    await fetch("/api/admin/images/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: next.map((i) => ({ id: i.id, sort_order: i.sort_order })) }),
    });
  }

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="mb-3 font-semibold">Afbeeldingen</h3>
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-sm text-muted-foreground hover:bg-muted/50">
        <UploadCloud className="size-5" />
        <span>{uploading ? "Uploaden…" : "Sleep foto's hier of klik om te selecteren"}</span>
        <Input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleFiles(e.target.files)} disabled={uploading} />
      </label>
      {images.length > 0 ? (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {images.map((img, idx) => (
            <div key={img.id} className="group relative aspect-[3/4] overflow-hidden rounded-lg border bg-muted">
              <Image src={img.url} alt={img.alt} fill sizes="200px" className="object-cover" />
              <div className="absolute inset-0 flex items-start justify-between bg-black/50 p-1 opacity-0 transition-opacity group-hover:opacity-100">
                <div className="flex flex-col gap-1">
                  <Button type="button" size="icon" variant="secondary" disabled={idx === 0} onClick={() => reorder(img.id, -1)}>
                    <ArrowUp className="size-3" />
                  </Button>
                  <Button type="button" size="icon" variant="secondary" disabled={idx === images.length - 1} onClick={() => reorder(img.id, 1)}>
                    <ArrowDown className="size-3" />
                  </Button>
                </div>
                <Button type="button" size="icon" variant="destructive" onClick={() => deleteImage(img.id)}>
                  <Trash2 className="size-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 16.6: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/admin/storage.ts app/api/admin/upload/ app/api/admin/images/ components/admin/product-images-uploader.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): image upload pipeline — client compress + server upload + reorder + delete"
```

---

## Task 17: 🙋 Visual check — Products CRUD + image uploads

- [ ] **Step 17.1: Dev server**

```bash
cd c:/Users/pc/Pokemoenoes && npm run dev
```

- [ ] **Step 17.2: 🙋 JOUW-CHECKPOINT — test scenario**

1. **Login** als owner → /admin
2. **/admin/products** → lijst met de 14 bestaande producten, zoek werkt, status switch zichtbaar (read-only)
3. **/admin/products/new** → nieuw form: kies "Sealed", vul naam "Test Booster Box", slug auto (of handmatig), set, taal, prijs 1000 cent, stock 1, voeg 1 chase card toe. Klik Opslaan → redirect naar edit.
4. Op **edit-pagina**: upload 2 foto's via drag-drop → moeten verschijnen in thumbnail-grid na upload (zie sonner "2 foto's geüpload")
5. Reorder met pijltjes → visuele volgorde verandert
6. Wissel type naar "Raw Single" → confirmation dialog "Variant-data gaat verloren" → accepteer → form toont conditie-selector, voeg NM + LP toe, Opslaan
7. Ga naar `/product/test-booster-box` (publieke shop) → product is daar zichtbaar
8. Deactiveer via toggle "Actief" → Opslaan → publieke shop geeft 404
9. Ga terug naar /admin/products → klik "Verwijder" op je test-product → confirm → weg uit lijst

Bevestig met "products CRUD werkt".

---

## Task 18: Sets admin

**Files:**
- Create: `app/(admin)/admin/sets/page.tsx`
- Create: `app/(admin)/admin/sets/new/page.tsx`
- Create: `app/(admin)/admin/sets/[id]/edit/page.tsx`
- Create: `app/(admin)/admin/sets/actions.ts`
- Create: `components/admin/set-form.tsx`

- [ ] **Step 18.1: Actions**

Create `app/(admin)/admin/sets/actions.ts`:
```ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";

const setSchema = z.object({
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1).regex(/^[a-z0-9-]+$/),
  code: z.string().trim().nullable().optional(),
  era: z.enum(["wotc", "sword_shield", "scarlet_violet", "japanese_exclusive", "other"]),
  release_date: z.string().optional().nullable(),
});

export async function saveSetAction(input: unknown & { id?: string }) {
  const session = await requireAdmin();
  const parsed = setSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Validatie mislukt" };
  const supabase = await createSupabaseServerClient();
  const row = { ...parsed.data, last_modified_by: session.userId };
  const id = (input as { id?: string }).id;
  const { data, error } = id
    ? await supabase.from("sets").update(row).eq("id", id).select().single()
    : await supabase.from("sets").insert(row).select().single();
  if (error || !data) return { ok: false as const, error: error?.message ?? "Fout" };
  await logAudit(createSupabaseAdminClient(), {
    action: id ? "update" : "create",
    entityType: "set", entityId: data.id,
    actorId: session.userId, actorEmail: session.email,
  });
  revalidatePath("/admin/sets");
  return { ok: true as const, id: data.id };
}

export async function deleteSetAction(id: string) {
  const session = await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("sets").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(createSupabaseAdminClient(), {
    action: "delete", entityType: "set", entityId: id,
    actorId: session.userId, actorEmail: session.email,
  });
  revalidatePath("/admin/sets");
  return { ok: true as const };
}
```

- [ ] **Step 18.2: Set form + pages**

Create `components/admin/set-form.tsx`:
```tsx
"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveSetAction } from "@/app/(admin)/admin/sets/actions";

export type SetFormInitial = {
  id?: string;
  name?: string; slug?: string; code?: string | null; era?: string; release_date?: string | null;
};

export function SetForm({ initial }: { initial: SetFormInitial }) {
  const router = useRouter();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      name: initial.name ?? "", slug: initial.slug ?? "", code: initial.code ?? "",
      era: initial.era ?? "scarlet_violet", release_date: initial.release_date ?? "",
    },
  });

  async function onSubmit(values: Record<string, unknown>) {
    const res = await saveSetAction({ ...values, id: initial.id });
    if (res.ok) { toast.success("Opgeslagen"); router.push("/admin/sets"); }
    else toast.error(res.error);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Naam</Label><Input {...register("name", { required: true })} /></div>
        <div><Label>Slug</Label><Input {...register("slug", { required: true })} /></div>
        <div><Label>Code</Label><Input placeholder="OBF" {...register("code")} /></div>
        <div>
          <Label>Era</Label>
          <select {...register("era")} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
            <option value="scarlet_violet">Scarlet & Violet</option>
            <option value="sword_shield">Sword & Shield</option>
            <option value="wotc">WOTC classics</option>
            <option value="japanese_exclusive">Japans</option>
            <option value="other">Overig</option>
          </select>
        </div>
        <div><Label>Release datum</Label><Input type="date" {...register("release_date")} /></div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()}>Annuleren</Button>
        <Button type="submit">Opslaan</Button>
      </div>
    </form>
  );
}
```

Create `app/(admin)/admin/sets/page.tsx`:
```tsx
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

export default async function AdminSetsPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("sets").select("id,name,slug,code,era,release_date,products(count)").order("release_date", { ascending: false, nullsFirst: false });
  type Row = { id: string; name: string; slug: string; code: string | null; era: string; release_date: string | null; products: { count: number }[] };
  const rows = (data as unknown as Row[] | null) ?? [];
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <h1 className="text-2xl font-semibold">Sets</h1>
        <Button render={<Link href="/admin/sets/new" />}>Nieuwe set</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-3 py-2 text-left">Naam</th><th className="px-3 py-2 text-left">Code</th><th className="px-3 py-2 text-left">Era</th><th className="px-3 py-2 text-left">Release</th><th className="px-3 py-2 text-right">Producten</th></tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2"><Link href={`/admin/sets/${r.id}/edit`} className="hover:text-primary">{r.name}</Link><div className="text-xs text-muted-foreground">{r.slug}</div></td>
                <td className="px-3 py-2">{r.code ?? "—"}</td>
                <td className="px-3 py-2">{r.era}</td>
                <td className="px-3 py-2">{r.release_date ?? "—"}</td>
                <td className="px-3 py-2 text-right">{r.products[0]?.count ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

Create `app/(admin)/admin/sets/new/page.tsx`:
```tsx
import { SetForm } from "@/components/admin/set-form";

export default function NewSetPage() {
  return <div className="space-y-6"><h1 className="text-2xl font-semibold">Nieuwe set</h1><SetForm initial={{}} /></div>;
}
```

Create `app/(admin)/admin/sets/[id]/edit/page.tsx`:
```tsx
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SetForm } from "@/components/admin/set-form";

export default async function EditSetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: set } = await supabase.from("sets").select("*").eq("id", id).maybeSingle();
  if (!set) notFound();
  return <div className="space-y-6"><h1 className="text-2xl font-semibold">{set.name} bewerken</h1><SetForm initial={set} /></div>;
}
```

- [ ] **Step 18.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/\(admin\)/admin/sets/ components/admin/set-form.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): sets CRUD"
```

---

## Task 19: Chase cards admin + quick-edit

**Files:**
- Create: `app/(admin)/admin/chase-cards/page.tsx`
- Create: `app/(admin)/admin/chase-cards/actions.ts`
- Create: `components/admin/chase-cards-inline-edit.tsx`

- [ ] **Step 19.1: Actions**

Create `app/(admin)/admin/chase-cards/actions.ts`:
```ts
"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";

export async function updateChaseCardPriceAction(id: string, psa10_price_cents: number) {
  const session = await requireAdmin();
  if (!Number.isInteger(psa10_price_cents) || psa10_price_cents <= 0) {
    return { ok: false as const, error: "Ongeldige prijs" };
  }
  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase.from("chase_cards").select("psa10_price_cents").eq("id", id).maybeSingle();
  const { error } = await supabase.from("chase_cards")
    .update({ psa10_price_cents, last_modified_by: session.userId })
    .eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(createSupabaseAdminClient(), {
    action: "update", entityType: "chase_card", entityId: id,
    actorId: session.userId, actorEmail: session.email,
    changes: { before: existing, after: { psa10_price_cents } },
  });
  revalidatePath("/admin/chase-cards");
  return { ok: true as const };
}
```

- [ ] **Step 19.2: Inline-edit component**

Create `components/admin/chase-cards-inline-edit.tsx`:
```tsx
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { updateChaseCardPriceAction } from "@/app/(admin)/admin/chase-cards/actions";

export function ChasePriceInput({ id, initialCents }: { id: string; initialCents: number }) {
  const [value, setValue] = useState(initialCents.toString());
  const [saving, setSaving] = useState(false);

  async function commit() {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isInteger(parsed) || parsed <= 0) return;
    if (parsed === initialCents) return;
    setSaving(true);
    const res = await updateChaseCardPriceAction(id, parsed);
    setSaving(false);
    if (res.ok) toast.success("Bijgewerkt"); else toast.error(res.error);
  }

  return (
    <Input
      type="number"
      min={1}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      disabled={saving}
      className="h-8 w-28 text-right"
    />
  );
}
```

- [ ] **Step 19.3: List page**

Create `app/(admin)/admin/chase-cards/page.tsx`:
```tsx
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ChasePriceInput } from "@/components/admin/chase-cards-inline-edit";

export default async function AdminChaseCardsPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("chase_cards")
    .select("id,card_name,variant,rank,psa10_price_cents,updated_at,product:products(name,slug)")
    .order("rank");
  type Row = { id: string; card_name: string; variant: string | null; rank: number; psa10_price_cents: number; updated_at: string; product: { name: string; slug: string } | null };
  const rows = (data as unknown as Row[] | null) ?? [];

  const grouped = new Map<string, Row[]>();
  for (const r of rows) {
    const key = r.product?.name ?? "—";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(r);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Chase cards</h1>
      <div className="space-y-4">
        {Array.from(grouped.entries()).map(([product, items]) => (
          <div key={product} className="overflow-hidden rounded-xl border">
            <div className="bg-muted px-3 py-2 text-sm font-semibold">{product}</div>
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="w-12 px-3 py-2 text-left">#</th><th className="px-3 py-2 text-left">Kaart</th><th className="px-3 py-2 text-left">Variant</th><th className="px-3 py-2 text-right">PSA10 (cent)</th><th className="px-3 py-2 text-right">Laatst</th></tr></thead>
              <tbody className="divide-y">
                {items.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2">{c.rank}</td>
                    <td className="px-3 py-2 font-medium">{c.card_name}</td>
                    <td className="px-3 py-2 text-muted-foreground">{c.variant ?? "—"}</td>
                    <td className="px-3 py-2 text-right"><ChasePriceInput id={c.id} initialCents={c.psa10_price_cents} /></td>
                    <td className="px-3 py-2 text-right text-xs text-muted-foreground">{new Date(c.updated_at).toLocaleDateString("nl-NL")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 19.4: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/\(admin\)/admin/chase-cards/ components/admin/chase-cards-inline-edit.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): chase cards list with inline PSA10 edit"
```

---

## Task 20: CSV bulk import

**Files:**
- Create: `lib/admin/csv-parse.ts`
- Create: `app/(admin)/admin/products/import/page.tsx`
- Create: `app/(admin)/admin/products/import/actions.ts`
- Create: `components/admin/csv-import-preview.tsx`

- [ ] **Step 20.1: CSV parser/validator**

Create `lib/admin/csv-parse.ts`:
```ts
import { parse } from "csv-parse/sync";

export type CsvRow = {
  product_name: string; slug: string; type: string; set_slug: string;
  language: string; description: string; variant_type: string;
  variant_value: string; price_cents: string; compare_at_price_cents: string;
  stock: string; grading_company: string; cert_number: string;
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
  // Translate common technical errors to plain Dutch. Keep others as-is.
  if (message.includes("slug ontbreekt")) return "De kolom 'slug' is leeg. Elk product heeft een unieke slug nodig (bv. 'charizard-ex-obf').";
  if (message.startsWith("type ongeldig")) {
    const given = message.split(": ")[1];
    return `Type "${given}" is niet geldig. Gebruik 'sealed', 'single' of 'accessory'.`;
  }
  if (message === "taal ongeldig") return "Taal moet 'nl', 'en', 'jp' of 'de' zijn.";
  if (message.startsWith("set_slug bestaat niet")) {
    const given = message.split(": ")[1];
    return `Set "${given}" bestaat nog niet — voeg de set eerst toe via /admin/sets of laat het veld leeg.`;
  }
  if (message === "price_cents ongeldig") return "Prijs (price_cents) moet een positief getal zijn in centen. Voor €29,95 vul je 2995 in.";
  if (message === "stock ongeldig") return "Voorraad (stock) moet een getal ≥ 0 zijn.";
  return message + (slug ? ` (rij hoort bij slug "${slug}")` : "");
}

export function parseProductCsv(
  text: string,
  existingSetSlugs: Set<string>,
  existingProductSlugs: Set<string>,
): ParseResult {
  const rows = parse(text, { columns: true, skip_empty_lines: true, trim: true }) as CsvRow[];
  const grouped = new Map<string, PreparedProduct>();
  const errors: ParseResult["errors"] = [];

  rows.forEach((row, idx) => {
    const rowNum = idx + 2; // +1 header, +1 1-index
    if (!row.slug) {
      errors.push({ row: rowNum, field: "slug", message: humanizeError("slug ontbreekt") });
      return;
    }
    if (!["sealed", "single", "accessory"].includes(row.type)) {
      errors.push({ row: rowNum, field: "type", message: humanizeError(`type ongeldig: ${row.type}`), slug: row.slug });
      return;
    }
    if (!["nl", "en", "jp", "de"].includes(row.language)) {
      errors.push({ row: rowNum, field: "language", message: humanizeError("taal ongeldig"), slug: row.slug });
      return;
    }
    if (row.set_slug && !existingSetSlugs.has(row.set_slug)) {
      errors.push({ row: rowNum, field: "set_slug", message: humanizeError(`set_slug bestaat niet: ${row.set_slug}`), slug: row.slug });
      return;
    }
    const price = Number.parseInt(row.price_cents, 10);
    if (!Number.isInteger(price) || price <= 0) {
      errors.push({ row: rowNum, field: "price_cents", message: humanizeError("price_cents ongeldig"), slug: row.slug });
      return;
    }
    const stock = Number.parseInt(row.stock ?? "0", 10);
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push({ row: rowNum, field: "stock", message: humanizeError("stock ongeldig"), slug: row.slug });
      return;
    }
    const compareAt = row.compare_at_price_cents ? Number.parseInt(row.compare_at_price_cents, 10) : null;

    let g = grouped.get(row.slug);
    if (!g) {
      g = {
        slug: row.slug,
        action: existingProductSlugs.has(row.slug) ? "update" : "create",
        data: {
          name: row.product_name, slug: row.slug, type: row.type,
          set_slug: row.set_slug || null, language: row.language,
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
```

- [ ] **Step 20.2: Import actions**

Create `app/(admin)/admin/products/import/actions.ts`:
```ts
"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";
import { parseProductCsv, type ParseResult } from "@/lib/admin/csv-parse";

export async function parseAction(text: string): Promise<ParseResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const [setsRes, productsRes] = await Promise.all([
    supabase.from("sets").select("slug"),
    supabase.from("products").select("slug"),
  ]);
  const setSlugs = new Set((setsRes.data ?? []).map((s) => s.slug));
  const productSlugs = new Set((productsRes.data ?? []).map((p) => p.slug));
  return parseProductCsv(text, setSlugs, productSlugs);
}

export async function commitImportAction(
  toCreate: ParseResult["toCreate"],
  toUpdate: ParseResult["toUpdate"],
): Promise<{ created: number; updated: number; errors: Array<{ slug: string; message: string }> }> {
  const session = await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const client = createSupabaseAdminClient();
  let created = 0;
  let updated = 0;
  const errors: Array<{ slug: string; message: string }> = [];

  for (const item of [...toCreate, ...toUpdate]) {
    const setSlug = item.data.set_slug as string | null;
    let set_id: string | null = null;
    if (setSlug) {
      const { data: setRow } = await supabase.from("sets").select("id").eq("slug", setSlug).maybeSingle();
      set_id = setRow?.id ?? null;
    }
    const { data: product, error: pErr } = await supabase
      .from("products")
      .upsert({
        name: item.data.name,
        slug: item.data.slug,
        type: item.data.type,
        set_id,
        language: item.data.language,
        description: item.data.description,
        is_active: true,
        last_modified_by: session.userId,
      }, { onConflict: "slug" })
      .select("id")
      .single();
    if (pErr || !product) { errors.push({ slug: item.slug, message: pErr?.message ?? "insert failed" }); continue; }

    await supabase.from("product_variants").delete().eq("product_id", product.id);
    await supabase.from("product_variants").insert(item.variants.map((v) => ({ ...v, product_id: product.id, last_modified_by: session.userId })));
    if (item.action === "create") created++; else updated++;
  }

  await logAudit(client, {
    action: "import_csv",
    entityType: "import",
    actorId: session.userId, actorEmail: session.email,
    changes: { created, updated, error_count: errors.length },
  });

  return { created, updated, errors };
}
```

- [ ] **Step 20.3: Preview component (non-dev friendly)**

Create `components/admin/csv-import-preview.tsx`:
```tsx
"use client";

import { useState } from "react";
import { Download, AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseAction, commitImportAction } from "@/app/(admin)/admin/products/import/actions";
import type { ParseResult } from "@/lib/admin/csv-parse";

export function CsvImportPreview() {
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [reviewed, setReviewed] = useState(false);

  async function onFile(file: File) {
    const text = await file.text();
    setBusy(true);
    const result = await parseAction(text);
    setBusy(false);
    setParsed(result);
    setReviewed(false);
  }

  async function commit() {
    if (!parsed) return;
    setBusy(true);
    const result = await commitImportAction(parsed.toCreate, parsed.toUpdate);
    setBusy(false);
    toast.success(`${result.created} aangemaakt, ${result.updated} bijgewerkt${result.errors.length > 0 ? `, ${result.errors.length} fouten` : ""}`);
    setParsed(null);
    setReviewed(false);
  }

  function reset() {
    setParsed(null);
    setReviewed(false);
  }

  const hasErrors = (parsed?.errors.length ?? 0) > 0;
  const hasActionable = (parsed?.toCreate.length ?? 0) + (parsed?.toUpdate.length ?? 0) > 0;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm text-muted-foreground">
          Upload een CSV-bestand met producten. Per rij één variant. Meerdere rijen kunnen
          naar hetzelfde product verwijzen via dezelfde <code>slug</code>.
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" render={<a href="/admin/product-import-template.csv" download />}>
            <Download className="mr-1 size-4" />
            Download voorbeeld-CSV
          </Button>
          <Input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
            disabled={busy}
            className="max-w-sm"
          />
        </div>
      </div>

      {parsed ? (
        <>
          {/* Samenvatting — grote gekleurde cijfers */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-500" />
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Nieuw</p>
              </div>
              <p className="mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                {parsed.toCreate.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {parsed.toCreate.length === 1 ? "product wordt aangemaakt" : "producten worden aangemaakt"}
              </p>
            </div>

            <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-4">
              <div className="flex items-center gap-2">
                <RefreshCw className="size-4 text-yellow-500" />
                <p className="text-xs font-medium uppercase tracking-wider text-yellow-600 dark:text-yellow-400">Bijwerken</p>
              </div>
              <p className="mt-2 text-3xl font-bold text-yellow-600 dark:text-yellow-400">
                {parsed.toUpdate.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {parsed.toUpdate.length === 1 ? "bestaand product wordt bijgewerkt" : "bestaande producten worden bijgewerkt"}
              </p>
            </div>

            <div className={`rounded-xl border p-4 ${hasErrors ? "border-red-500/30 bg-red-500/5" : "border-muted bg-muted/30"}`}>
              <div className="flex items-center gap-2">
                <AlertCircle className={`size-4 ${hasErrors ? "text-red-500" : "text-muted-foreground"}`} />
                <p className={`text-xs font-medium uppercase tracking-wider ${hasErrors ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}>
                  Fouten
                </p>
              </div>
              <p className={`mt-2 text-3xl font-bold ${hasErrors ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}>
                {parsed.errors.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {parsed.errors.length === 0
                  ? "geen problemen"
                  : parsed.errors.length === 1
                    ? "rij kan niet worden verwerkt"
                    : "rijen kunnen niet worden verwerkt"}
              </p>
            </div>
          </div>

          {/* Fout-lijst */}
          {hasErrors ? (
            <div className="rounded-xl border border-red-500/30 bg-card p-4">
              <h3 className="mb-2 text-sm font-semibold">Problemen om op te lossen</h3>
              <ul className="space-y-2 text-sm">
                {parsed.errors.map((e, i) => (
                  <li key={i} className="flex items-start gap-2 rounded-md border bg-background p-2">
                    <span className="shrink-0 rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
                      rij {e.row}
                    </span>
                    <div className="min-w-0">
                      <p>{e.message}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Bevestig-gate */}
          <div className="rounded-xl border bg-card p-4">
            {!reviewed ? (
              <div className="flex items-start gap-3">
                <input
                  id="reviewed"
                  type="checkbox"
                  checked={reviewed}
                  onChange={(e) => setReviewed(e.target.checked)}
                  className="mt-0.5 accent-primary"
                />
                <label htmlFor="reviewed" className="text-sm">
                  Ik heb de samenvatting bekeken en begrijp welke producten aangemaakt of bijgewerkt worden.
                </label>
              </div>
            ) : null}
            <div className="mt-3 flex gap-2">
              <Button onClick={commit} disabled={busy || !hasActionable || !reviewed}>
                {busy ? "Bezig…" : `Importeer ${parsed.toCreate.length + parsed.toUpdate.length} producten`}
              </Button>
              <Button variant="ghost" onClick={reset} disabled={busy}>Annuleer</Button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 20.4: Import page + template**

Create `app/(admin)/admin/products/import/page.tsx`:
```tsx
import { CsvImportPreview } from "@/components/admin/csv-import-preview";

export default function CsvImportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">CSV import</h1>
        <p className="text-sm text-muted-foreground">Upload een CSV met producten en varianten (één rij per variant, meerdere rijen per product mogelijk via gedeelde slug).</p>
      </div>
      <CsvImportPreview />
    </div>
  );
}
```

Create `public/admin/product-import-template.csv`:
```csv
product_name,slug,type,set_slug,language,description,variant_type,variant_value,price_cents,compare_at_price_cents,stock,grading_company,cert_number
Example Charizard,example-charizard,single,obsidian-flames,en,Charizard ex SIR,condition,NM,4500,,3,,
Example Charizard,example-charizard,single,obsidian-flames,en,Charizard ex SIR,condition,LP,3800,,2,,
```

- [ ] **Step 20.5: 🙋 JOUW-CHECKPOINT — CSV import werkt**

1. Download template via knop op `/admin/products/import`
2. Open in Excel / Numbers, voeg 2 nieuwe producten toe, sla op als CSV (UTF-8)
3. Upload op import pagina
4. Preview toont X producten, Y fouten
5. Klik "Importeer X producten" → toast "X producten geïmporteerd"
6. Ga naar /admin/products → nieuwe producten zichtbaar
7. Ga naar /shop → ook publiek zichtbaar

Bevestig met "CSV import werkt".

- [ ] **Step 20.6: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add lib/admin/csv-parse.ts app/\(admin\)/admin/products/import/ components/admin/csv-import-preview.tsx public/admin/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): CSV bulk import with dry-run preview"
```

---

## Task 21: Waitlist admin + CSV export

**Files:**
- Create: `app/(admin)/admin/waitlist/page.tsx`
- Create: `app/api/admin/waitlist/export/route.ts`

- [ ] **Step 21.1: Export route**

Create `app/api/admin/waitlist/export/route.ts`:
```ts
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("launch_waitlist").select("email,consent_given_at,created_at").order("created_at", { ascending: false });
  const header = "email,consent_given_at,created_at\n";
  const body = (data ?? []).map((r) => `${r.email},${r.consent_given_at},${r.created_at}`).join("\n");
  return new NextResponse(header + body, {
    headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="waitlist-${Date.now()}.csv"` },
  });
}
```

- [ ] **Step 21.2: Waitlist page**

Create `app/(admin)/admin/waitlist/page.tsx`:
```tsx
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

export default async function AdminWaitlistPage() {
  const supabase = await createSupabaseServerClient();
  const { data, count } = await supabase.from("launch_waitlist").select("id,email,created_at,consent_given_at", { count: "exact" }).order("created_at", { ascending: false });
  const rows = data ?? [];
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Waitlist</h1>
          <p className="text-sm text-muted-foreground">{count ?? 0} inschrijvingen</p>
        </div>
        <Button render={<Link href="/api/admin/waitlist/export" />}>Exporteer CSV</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-3 py-2 text-left">E-mail</th><th className="px-3 py-2 text-left">Aangemeld</th><th className="px-3 py-2 text-left">Consent</th></tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2">{r.email}</td>
                <td className="px-3 py-2">{new Date(r.created_at).toLocaleString("nl-NL")}</td>
                <td className="px-3 py-2">{new Date(r.consent_given_at).toLocaleString("nl-NL")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 21.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/\(admin\)/admin/waitlist/ app/api/admin/waitlist/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): waitlist list + CSV export"
```

---

## Task 22: 🙋 Visual check — foto uploads opnieuw

(Al getest in Task 17; hier bevestig je specifiek dat geüploade foto's ook op de **publieke** productpagina verschijnen i.p.v. de SVG placeholder.)

- [ ] **Step 22.1: Test**

Op `/admin/products/[id]/edit` van een bestaand sealed product (bv. 151 Booster Box), upload 1 echte foto (of testfoto van je bureaublad). Ga naar `/product/151-booster-box-en` → de foto moet daar nu staan i.p.v. de abstracte SVG placeholder.

Bevestig met "foto uploads verifiëren op publieke shop".

---

## Task 23: Admins management (owner-only)

**Files:**
- Create: `app/(admin)/admin/admins/page.tsx`
- Create: `app/(admin)/admin/admins/actions.ts`
- Create: `components/admin/invite-admin-dialog.tsx`

- [ ] **Step 23.1: Actions**

Create `app/(admin)/admin/admins/actions.ts`:
```ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireOwner } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";

const inviteSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(["owner", "admin", "staff"]),
});

export async function inviteAdminAction(input: unknown) {
  const session = await requireOwner();
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Ongeldige input" };

  const adminClient = createSupabaseAdminClient();
  const { data: invited, error } = await adminClient.auth.admin.inviteUserByEmail(parsed.data.email);
  if (error || !invited.user) return { ok: false as const, error: error?.message ?? "Invite mislukt" };

  await adminClient.from("admin_users").upsert({
    user_id: invited.user.id,
    role: parsed.data.role,
    is_active: true,
    created_by: session.userId,
  });

  await logAudit(adminClient, {
    action: "invite_admin", entityType: "admin_user", entityId: invited.user.id,
    actorId: session.userId, actorEmail: session.email,
    changes: { email: parsed.data.email, role: parsed.data.role },
  });
  revalidatePath("/admin/admins");
  return { ok: true as const };
}

export async function deactivateAdminAction(userId: string) {
  const session = await requireOwner();
  const adminClient = createSupabaseAdminClient();
  const { error } = await adminClient.from("admin_users").update({ is_active: false }).eq("user_id", userId);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(adminClient, {
    action: "deactivate_admin", entityType: "admin_user", entityId: userId,
    actorId: session.userId, actorEmail: session.email,
  });
  revalidatePath("/admin/admins");
  return { ok: true as const };
}
```

- [ ] **Step 23.2: Invite dialog**

Create `components/admin/invite-admin-dialog.tsx`:
```tsx
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteAdminAction } from "@/app/(admin)/admin/admins/actions";

export function InviteAdminDialog() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "staff" | "owner">("admin");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await inviteAdminAction({ email, role });
    setBusy(false);
    if (res.ok) { toast.success("Invite verstuurd"); setOpen(false); setEmail(""); }
    else toast.error(res.error);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button>Admin toevoegen</Button>} />
      <DialogContent>
        <DialogHeader><DialogTitle>Nieuwe admin uitnodigen</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div><Label>E-mail</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div>
            <Label>Rol</Label>
            <select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
              <option value="owner">Owner</option>
            </select>
          </div>
          <Button type="submit" disabled={busy}>{busy ? "Versturen…" : "Invite versturen"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 23.3: List page**

Create `app/(admin)/admin/admins/page.tsx`:
```tsx
import { requireOwner } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";
import { InviteAdminDialog } from "@/components/admin/invite-admin-dialog";
import { deactivateAdminAction } from "./actions";

export default async function AdminsPage() {
  await requireOwner();
  const client = createSupabaseAdminClient();
  const { data: admins } = await client.from("admin_users").select("user_id,role,is_active,created_at,last_login_at").order("created_at");
  const ids = (admins ?? []).map((a) => a.user_id);
  const { data: { users } } = await client.auth.admin.listUsers({ perPage: 200 });
  const emailMap = new Map(users.filter((u) => ids.includes(u.id)).map((u) => [u.id, u.email]));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <h1 className="text-2xl font-semibold">Admins</h1>
        <InviteAdminDialog />
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-3 py-2 text-left">E-mail</th><th className="px-3 py-2 text-left">Rol</th><th className="px-3 py-2 text-left">Status</th><th className="px-3 py-2 text-left">Aangemaakt</th><th className="px-3 py-2 text-left">Laatste login</th><th className="px-3 py-2 text-right">Acties</th></tr>
          </thead>
          <tbody className="divide-y">
            {(admins ?? []).map((a) => (
              <tr key={a.user_id}>
                <td className="px-3 py-2">{emailMap.get(a.user_id) ?? "—"}</td>
                <td className="px-3 py-2 capitalize">{a.role}</td>
                <td className="px-3 py-2">{a.is_active ? "Actief" : "Inactief"}</td>
                <td className="px-3 py-2">{new Date(a.created_at).toLocaleDateString("nl-NL")}</td>
                <td className="px-3 py-2">{a.last_login_at ? new Date(a.last_login_at).toLocaleString("nl-NL") : "—"}</td>
                <td className="px-3 py-2 text-right">
                  {a.is_active ? (
                    <form action={async () => { "use server"; await deactivateAdminAction(a.user_id); }}>
                      <Button type="submit" variant="ghost" size="sm">Deactiveer</Button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 23.4: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/\(admin\)/admin/admins/ components/admin/invite-admin-dialog.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): admins management — invite + deactivate (owner-only)"
```

---

## Task 24: Audit log view + Orders placeholder

**Files:**
- Create: `app/(admin)/admin/audit-log/page.tsx`
- Create: `app/(admin)/admin/orders/page.tsx`

- [ ] **Step 24.1: Audit log page — minimale versie**

Bewust bare-bones: gewoon de laatste 200 entries in een simpele lijst, geen filters. Uitgebreidere UI (filter op actor, entity, date range) komt later als multi-admin setup het relevant maakt. De audit-infrastructuur (helper, tabel, rows schrijven) werkt wel volledig vanaf dag één — we besparen alleen UI-tijd.

Create `app/(admin)/admin/audit-log/page.tsx`:
```tsx
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuditList } from "@/components/admin/audit-list";

export default async function AuditLogPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("admin_audit_log")
    .select("id,created_at,actor_email,action,entity_type,entity_id")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Audit log</h1>
        <p className="text-sm text-muted-foreground">
          Laatste 200 admin-acties. Filters (op gebruiker, soort actie, periode)
          komen in een latere fase zodra we ze écht nodig hebben.
        </p>
      </div>
      <AuditList entries={data ?? []} />
    </div>
  );
}
```

- [ ] **Step 24.2: Orders placeholder**

Create `app/(admin)/admin/orders/page.tsx`:
```tsx
import { ShoppingBag } from "lucide-react";

export default function OrdersPlaceholder() {
  return (
    <div className="rounded-xl border bg-card p-10 text-center">
      <ShoppingBag className="mx-auto mb-3 size-8 text-muted-foreground" />
      <h1 className="text-xl font-semibold">Bestellingen</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        Orders verschijnen hier zodra de Mollie integratie live is. Die fase staat gepland ná de admin-tools.
      </p>
    </div>
  );
}
```

- [ ] **Step 24.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add app/\(admin\)/admin/audit-log/ app/\(admin\)/admin/orders/ && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): audit log view + orders placeholder"
```

---

## Task 25: Realtime voorraad-sync

**Files:**
- Create: `components/admin/products-realtime.tsx` (wraps table + subscribes)
- Modify: `app/(admin)/admin/products/page.tsx` to use wrapper

- [ ] **Step 25.1: Realtime wrapper**

Create `components/admin/products-realtime.tsx`:
```tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { ProductsTable } from "./products-table";

type Row = React.ComponentProps<typeof ProductsTable>["rows"][number];

export function ProductsRealtime({ rows }: { rows: Row[] }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
    const channel = supabase
      .channel("admin-products-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "product_variants" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "product_images" }, () => router.refresh())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [router]);

  return <ProductsTable rows={rows} />;
}
```

- [ ] **Step 25.2: Wire into products page**

Modify `app/(admin)/admin/products/page.tsx` — change:
```tsx
import { ProductsTable } from "@/components/admin/products-table";
// ...
<ProductsTable rows={rows} />
```
to:
```tsx
import { ProductsRealtime } from "@/components/admin/products-realtime";
// ...
<ProductsRealtime rows={rows} />
```

- [ ] **Step 25.3: Commit**

```bash
git -C c:/Users/pc/Pokemoenoes add components/admin/products-realtime.tsx app/\(admin\)/admin/products/page.tsx && git -C c:/Users/pc/Pokemoenoes commit -m "feat(admin): realtime sync on /admin/products (products + variants + images)"
```

---

## Task 26: Smoke test + bug bash

- [ ] **Step 26.1: Full flow test**

In de browser — **2 tabs**:
1. Tab A: `/admin/products` ingelogd als owner
2. Tab B: `/admin/products/[id]/edit` op een product
3. In Tab B: wijzig voorraad van een variant, Opslaan
4. Tab A should auto-refresh binnen 2 sec en nieuwe stock tonen

- [ ] **Step 26.2: Permission checks**

- Logout → probeer `/admin/products` → redirect naar `/login?next=/admin/products` ✅
- Log in als test-admin (non-owner) als je die hebt → probeer `/admin/admins` → redirect naar `/admin?reason=forbidden` ✅

---

## Task 27: Pre-push — lint + tests + build

- [ ] **Step 27.1: Lint**

```bash
cd c:/Users/pc/Pokemoenoes && npm run lint 2>&1 | tail -15
```
Expected: 0 errors, warnings beperkt.

- [ ] **Step 27.2: Tests**

```bash
cd c:/Users/pc/Pokemoenoes && npm test 2>&1 | tail -8
```
Expected: all pass.

- [ ] **Step 27.3: Production build**

```bash
cd c:/Users/pc/Pokemoenoes && npm run build 2>&1 | tail -30
```
Expected: Compiled successfully, routes include `/admin`, `/admin/products`, `/admin/sets`, `/admin/chase-cards`, `/admin/waitlist`, `/admin/orders`, `/admin/admins`, `/admin/audit-log`, `/api/admin/*`.

- [ ] **Step 27.4: 🙋 JOUW-CHECKPOINT — push-akkoord**

Ik rapporteer: "tests N/N, lint 0 errors, build OK". Jij zegt:
- **"push"** → ik draai `git push origin main`
- **Tweak** → wat is nog niet goed

- [ ] **Step 27.5: Push**

```bash
git -C c:/Users/pc/Pokemoenoes push origin main
```

---

## Done criteria samengevat

- [ ] Migratie 20260423100000_admin.sql gedraaid in Studio
- [ ] Storage bucket `product-images` public met MIME + size limits
- [ ] Owner-user in `admin_users` via SQL bootstrap
- [ ] `/admin/login` met rate limit 10/15min per IP
- [ ] `/admin` dashboard met 5 KPI kaarten + recente audit
- [ ] Products CRUD volledig werkend (sealed, raw, graded, accessory)
- [ ] Foto upload met client-side compressie (browser-image-compression), bucket publiek leesbaar, shop toont foto's
- [ ] Chase cards inline-edit (PSA10 prijs, Enter/blur commit)
- [ ] Sets CRUD
- [ ] CSV bulk import met dry-run preview + rapport
- [ ] Waitlist admin + CSV export
- [ ] Admins management — owner kan invite + deactivate
- [ ] Audit log view met filter
- [ ] Realtime sync tussen 2 tabs op /admin/products
- [ ] Middleware weert anon + inactive admin
- [ ] Lint groen, 18+ tests groen, build groen
- [ ] Geen nested `<a>` / geen asChild warnings in dev log
