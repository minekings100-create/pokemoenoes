# Fase 0 — Project Setup & Coming Soon Pagina — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deploy een Next.js 15 + Supabase "Pokemoenoes" coming-soon pagina op Vercel met werkende waitlist-opname (AVG-consent, rate-limited), dark/light thema, OG meta + afbeelding.

**Architecture:** Next.js 15 App Router met server components voor de pagina, één POST route (`/api/waitlist`) die via een service-role Supabase client in twee tabellen schrijft: `launch_waitlist` (e-mails) en `rate_limit_events` (IP-gebaseerde throttling). Theming via `next-themes` met CSS-variables. Minimale testsuite (Vitest) voor Zod-schema en rate-limiter, rest via handmatige smoke tests.

**Tech Stack:** Next.js 15, TypeScript strict, Tailwind v4, shadcn/ui, Supabase (Postgres + `@supabase/ssr`), Zod, React Hook Form, Framer Motion, next-themes, Vitest, Vercel.

**Spec:** [`docs/superpowers/specs/2026-04-22-fase-0-project-setup-design.md`](../specs/2026-04-22-fase-0-project-setup-design.md)

**Hoe ik checkpoints aangeef:**
- 🧪 **AUTO-CHECKPOINT** — ik draai het commando zelf, verifieer de output, ga door bij groen.
- 🙋 **JOUW-CHECKPOINT** — je moet iets zien/klikken/plakken voordat ik verder ga.

---

## Task 0: Prerequisites aanwezig

**Files:** none

- [ ] **Step 0.1: Node versie bevestigen**

🙋 JOUW-CHECKPOINT — plak in chat de output van:
```bash
node -v
```
Verwacht: `v22.x.x` of hoger. Als < 22: installeer via [nodejs.org](https://nodejs.org/) en herstart terminal.

- [ ] **Step 0.2: Supabase-keys klaar**

🙋 JOUW-CHECKPOINT — bevestig dat je hebt:
- `Project URL` (bijv. `https://abcdefghij.supabase.co`) — **mag in chat**
- `anon public` key — **mag in chat**
- `service_role secret` — **NIET in chat delen**; je zet 'm zelf in `.env.local` en later in Vercel
- Regio bevestigen: `eu-central-1` (Frankfurt)

- [ ] **Step 0.3: GitHub repo aanwezig**

🙋 JOUW-CHECKPOINT — deel in chat de SSH- of HTTPS-URL van het lege `pokemoenoes` repo (bijv. `git@github.com:jouwhandle/pokemoenoes.git`).

---

## Task 1: Next.js project initialiseren

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, etc. (allemaal door `create-next-app`)
- Create: `.gitignore` (door create-next-app, daarna aangevuld)

- [ ] **Step 1.1: Scaffold Next.js in bestaande map**

Run in project root:
```bash
npx create-next-app@latest . --ts --app --eslint --no-tailwind --no-src-dir --import-alias "@/*" --use-npm --turbopack
```

Flags:
- `.` = huidige map (vraagt bevestiging omdat `docs/`, `CLAUDE.md` bestaan → antwoord Y)
- `--no-tailwind` — we installeren Tailwind v4 handmatig voor volledige controle
- `--no-src-dir` — conform `CLAUDE.md` conventie
- `--turbopack` — snelle dev server

🧪 AUTO-CHECKPOINT — na run moet `package.json` bestaan met `"next": "15.x"`.

- [ ] **Step 1.2: TypeScript strict mode forceren**

Open `tsconfig.json`, zorg dat in `compilerOptions`:
```json
"strict": true,
"noUncheckedIndexedAccess": true,
"noImplicitOverride": true
```

- [ ] **Step 1.3: Dev server draait**

Run:
```bash
npm run dev
```
🧪 AUTO-CHECKPOINT — open `http://localhost:3000`, default Next.js welcome zichtbaar. Stop daarna met Ctrl+C.

- [ ] **Step 1.4: .gitignore uitbreiden**

Append aan `.gitignore`:
```
# env
.env
.env.local
.env.*.local

# supabase
supabase/.branches
supabase/.temp
```

- [ ] **Step 1.5: Commit**

```bash
git add package.json package-lock.json tsconfig.json next.config.ts next-env.d.ts eslint.config.mjs .gitignore app public README.md
git commit -m "chore: scaffold Next.js 15 + TS strict project"
```

---

## Task 2: Tailwind v4 + Geist font (basis)

**Files:**
- Create: `postcss.config.mjs`
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`

Geen kleur-tokens in deze task — die komen van shadcn in Task 3, daarna tunen we ze naar het merk in Task 4.

- [ ] **Step 2.1: Tailwind v4 + PostCSS + Geist installeren**

```bash
npm install tailwindcss @tailwindcss/postcss postcss geist
```

- [ ] **Step 2.2: PostCSS config**

Create `postcss.config.mjs`:
```js
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

- [ ] **Step 2.3: Minimal globals.css**

Vervang volledige inhoud van `app/globals.css`:
```css
@import "tailwindcss";
```

- [ ] **Step 2.4: Layout met Geist font**

Vervang `app/layout.tsx`:
```tsx
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pokemoenoes — Binnenkort verkrijgbaar",
  description:
    "De Nederlandse plek voor sealed boosters en losse kaarten — raw én graded. Binnenkort verkrijgbaar.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl" suppressHydrationWarning>
      <body className={GeistSans.className}>{children}</body>
    </html>
  );
}
```

- [ ] **Step 2.5: Tijdelijke test-pagina**

Vervang `app/page.tsx`:
```tsx
export default function Page() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <h1 className="text-4xl font-bold">Pokemoenoes</h1>
    </main>
  );
}
```

- [ ] **Step 2.6: Visueel verifiëren**

```bash
npm run dev
```

🙋 JOUW-CHECKPOINT — open `http://localhost:3000`: "Pokemoenoes" groot in het midden, Geist-font. Bevestig met "ja". Stop server daarna.

- [ ] **Step 2.7: Commit**

```bash
git add .
git commit -m "chore: add Tailwind v4 + Geist font"
```

---

## Task 3: shadcn/ui installeren + merkkleuren

**Files:**
- Create: `components.json`
- Create: `lib/utils.ts`
- Create: `components/ui/button.tsx`, `input.tsx`, `label.tsx`, `checkbox.tsx`, `sonner.tsx`
- Modify: `app/globals.css` (brand token overrides)

- [ ] **Step 3.1: shadcn init**

```bash
npx shadcn@latest init
```
Antwoorden:
- Style: `New York`
- Base color: `Zinc`
- CSS variables: `Yes`

Shadcn schrijft nu zijn eigen tokens (`--background`, `--foreground`, `--primary`, etc.) naar `app/globals.css`.

🧪 AUTO-CHECKPOINT — `components.json` en `lib/utils.ts` bestaan. `globals.css` bevat nu `:root { ... }` en `.dark { ... }` blokken met shadcn-tokens (`--background`, `--primary`, etc.).

- [ ] **Step 3.2: Componenten toevoegen**

```bash
npx shadcn@latest add button input label checkbox sonner
```

🧪 AUTO-CHECKPOINT — `components/ui/` bevat `button.tsx`, `input.tsx`, `label.tsx`, `checkbox.tsx`, `sonner.tsx`.

- [ ] **Step 3.3: Merkkleuren overschrijven in `globals.css`**

In `app/globals.css`, vervang de bestaande `:root { ... }` en `.dark { ... }` `--primary` + `--primary-foreground` + `--ring` regels zodat het merk Pikachu-geel is. Laat alle andere tokens die shadcn schreef ONGEMOEID. Voeg onderaan ook twee custom brand-tokens toe voor de glow-blob.

Binnen `:root` blok, vervang deze twee regels:
```css
  --primary: <wat er staat>;
  --primary-foreground: <wat er staat>;
  --ring: <wat er staat>;
```
door:
```css
  --primary: oklch(0.78 0.18 85);         /* #F5B800 — dieper geel voor licht */
  --primary-foreground: oklch(0.15 0 0);  /* near-black */
  --ring: oklch(0.78 0.18 85);
```

Binnen `.dark` blok, vervang dezelfde drie regels door:
```css
  --primary: oklch(0.88 0.18 95);         /* #FFD60A — Pikachu-geel, helderder */
  --primary-foreground: oklch(0.12 0 0);  /* deep near-black */
  --ring: oklch(0.88 0.18 95);
```

Voeg aan het ALLEREINDE van `globals.css` toe (na alle bestaande blokken):
```css
/* Custom brand tokens — gebruikt door floating accent en OG image */
:root {
  --brand-yellow: #F5B800;
  --brand-purple: #7C3AED;
}
.dark {
  --brand-yellow: #FFD60A;
  --brand-purple: #A855F7;
}
```

- [ ] **Step 3.4: Visueel verifiëren**

```bash
npm run dev
```

Update `app/page.tsx` tijdelijk naar:
```tsx
import { Button } from "@/components/ui/button";

export default function Page() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background text-foreground">
      <h1 className="text-4xl font-bold">Pokemoenoes</h1>
      <Button>Pikachu-knop</Button>
    </main>
  );
}
```

🙋 JOUW-CHECKPOINT — open `http://localhost:3000`: knop is **geel met donkere tekst**. (Dark mode test komt in Task 4 zodra next-themes gewired is.) Bevestig met "ja". Stop server daarna.

- [ ] **Step 3.5: Commit**

```bash
git add .
git commit -m "feat: add shadcn/ui components + Pikachu-yellow brand primary"
```

---

## Task 4: next-themes + Theme toggle

**Files:**
- Create: `components/theme-provider.tsx`
- Create: `components/theme-toggle.tsx`
- Modify: `app/layout.tsx`
- Modify: `app/page.tsx` (tijdelijk voor test)

- [ ] **Step 4.1: next-themes installeren**

```bash
npm install next-themes
```

- [ ] **Step 4.2: ThemeProvider component**

Create `components/theme-provider.tsx`:
```tsx
"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

- [ ] **Step 4.3: ThemeToggle component**

```bash
npm install lucide-react
```

Create `components/theme-toggle.tsx`:
```tsx
"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const current = mounted ? resolvedTheme : undefined;
  const next = current === "dark" ? "light" : "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={
        current === "dark" ? "Schakel naar lichtmodus" : "Schakel naar donkermodus"
      }
      onClick={() => setTheme(next)}
      className="relative"
    >
      <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
    </Button>
  );
}
```

- [ ] **Step 4.4: Wire ThemeProvider in layout**

Vervang `app/layout.tsx`:
```tsx
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pokemoenoes — Binnenkort verkrijgbaar",
  description:
    "De Nederlandse plek voor sealed boosters en losse kaarten — raw én graded. Binnenkort verkrijgbaar.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl" suppressHydrationWarning>
      <body className={GeistSans.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          {children}
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 4.5: Tijdelijke test-pagina met toggle**

Vervang `app/page.tsx`:
```tsx
import { ThemeToggle } from "@/components/theme-toggle";

export default function Page() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background text-foreground">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>
      <h1 className="text-4xl font-bold text-primary">Pokemoenoes</h1>
    </main>
  );
}
```

- [ ] **Step 4.6: Visueel verifiëren**

```bash
npm run dev
```

🙋 JOUW-CHECKPOINT — op `http://localhost:3000`:
- Klik op de zon/maan knop rechtsboven. Wisselt het tussen donker en licht?
- Herlaad de pagina. Blijft je gekozen thema staan?
- Is de gele "Pokemoenoes" tekst leesbaar in beide modi?

Bevestig met "ja" of meld bugs. Stop server daarna.

- [ ] **Step 4.7: Commit**

```bash
git add .
git commit -m "feat: add next-themes provider + theme toggle"
```

---

## Task 5: Environment variables template

**Files:**
- Create: `.env.local.example`
- Create: `.env.local` (niet committed)

- [ ] **Step 5.1: `.env.local.example` (committed template)**

Create:
```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- [ ] **Step 5.2: `.env.local` (lokale waarden)**

🙋 JOUW-CHECKPOINT — kopieer `.env.local.example` naar `.env.local` en vul:
- `NEXT_PUBLIC_SUPABASE_URL`: deel in chat, ik plak
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: deel in chat, ik plak
- `SUPABASE_SERVICE_ROLE_KEY`: **jij vult zelf in de file**, niet in chat
- `NEXT_PUBLIC_APP_URL`: laat op `http://localhost:3000` voor nu

Bevestig in chat wanneer de file gevuld is.

- [ ] **Step 5.3: Verify .env.local is gitignored**

```bash
git status
```
🧪 AUTO-CHECKPOINT — `.env.local` mag NIET in de lijst verschijnen. `.env.local.example` wel (untracked).

- [ ] **Step 5.4: Commit**

```bash
git add .env.local.example
git commit -m "chore: add env template"
```

---

## Task 6: Supabase migratie toepassen

**Files:**
- Create: `supabase/migrations/20260422000000_launch_waitlist.sql`

- [ ] **Step 6.1: Migratie file schrijven**

Create `supabase/migrations/20260422000000_launch_waitlist.sql`:
```sql
-- Launch waitlist: verzamelt e-mails voor launch-melding
create table if not exists public.launch_waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  consent_given_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint launch_waitlist_email_format
    check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

create index if not exists launch_waitlist_created_at_idx
  on public.launch_waitlist (created_at desc);

alter table public.launch_waitlist enable row level security;
-- Geen policies: alleen service-role (server) mag lezen/schrijven.

-- Rate limit events: gebruikt door API routes voor IP-gebaseerde throttling
create table if not exists public.rate_limit_events (
  id bigserial primary key,
  ip text not null,
  route text not null,
  created_at timestamptz not null default now()
);

create index if not exists rate_limit_events_ip_route_created_idx
  on public.rate_limit_events (ip, route, created_at desc);

alter table public.rate_limit_events enable row level security;
-- Geen policies: alleen service-role.
```

- [ ] **Step 6.2: Migratie uitvoeren in Supabase Studio**

🙋 JOUW-CHECKPOINT:
1. Open je Supabase project dashboard
2. Linker menu → **SQL Editor**
3. Klik **"+ New query"**
4. Plak de volledige inhoud van `supabase/migrations/20260422000000_launch_waitlist.sql`
5. Klik **"Run"** (rechtsonder)
6. Verwacht: "Success. No rows returned."
7. Ga naar **Table Editor** in de linker menu: zie je `launch_waitlist` en `rate_limit_events` staan?

Bevestig in chat met "migratie gedraaid".

- [ ] **Step 6.3: Commit**

```bash
git add supabase/migrations/20260422000000_launch_waitlist.sql
git commit -m "feat(db): add launch_waitlist + rate_limit_events tables"
```

---

## Task 7: Supabase clients

**Files:**
- Create: `lib/supabase/server.ts`
- Create: `lib/supabase/admin.ts`

- [ ] **Step 7.1: Supabase packages installeren**

```bash
npm install @supabase/supabase-js @supabase/ssr
```

- [ ] **Step 7.2: Server client (cookie-aware, voor toekomstige auth)**

Create `lib/supabase/server.ts`:
```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // setAll kan falen in server components — OK, middleware regelt refresh
          }
        },
      },
    },
  );
}
```

- [ ] **Step 7.3: Admin client (service-role, server-only)**

Create `lib/supabase/admin.ts`:
```ts
import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client that bypasses RLS.
 * SERVER ONLY — never import from client components.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing Supabase admin env vars: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
```

- [ ] **Step 7.4: Commit**

```bash
git add lib/supabase/
git commit -m "feat: add Supabase server + admin clients"
```

---

## Task 8: Vitest + Zod schema voor waitlist

**Files:**
- Create: `vitest.config.ts`
- Modify: `package.json` (add `test` script)
- Create: `lib/validation/waitlist.ts`
- Create: `lib/validation/waitlist.test.ts`

- [ ] **Step 8.1: Vitest installeren**

```bash
npm install -D vitest @vitejs/plugin-react
```

- [ ] **Step 8.2: Vitest config**

Create `vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

- [ ] **Step 8.3: Test script toevoegen**

In `package.json`, binnen `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 8.4: Failing test schrijven**

Create `lib/validation/waitlist.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { waitlistSchema } from "./waitlist";

describe("waitlistSchema", () => {
  it("accepts a valid email with consent", () => {
    const result = waitlistSchema.safeParse({
      email: "test@example.com",
      consent: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects when consent is false", () => {
    const result = waitlistSchema.safeParse({
      email: "test@example.com",
      consent: false,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email format", () => {
    const result = waitlistSchema.safeParse({
      email: "niet-geldig",
      consent: true,
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing fields", () => {
    const result = waitlistSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
```

- [ ] **Step 8.5: Test draait en faalt**

```bash
npm test
```
🧪 AUTO-CHECKPOINT — tests falen met "Cannot find module './waitlist'".

- [ ] **Step 8.6: Zod installeren + schema implementeren**

```bash
npm install zod
```

Create `lib/validation/waitlist.ts`:
```ts
import { z } from "zod";

export const waitlistSchema = z.object({
  email: z.string().trim().email("Ongeldig e-mailadres").max(254),
  consent: z.boolean().refine((v) => v === true, {
    message: "Consent is verplicht",
  }),
});

export type WaitlistInput = z.infer<typeof waitlistSchema>;
```
> Gebruikt `.refine()` i.p.v. `z.literal(true, { errorMap })` — werkt zowel in Zod v3 als v4 en houdt `consent: boolean` in de TypeScript-types (makkelijker voor form defaults).

- [ ] **Step 8.7: Tests draaien en slagen**

```bash
npm test
```
🧪 AUTO-CHECKPOINT — alle 4 tests passeren.

- [ ] **Step 8.8: Commit**

```bash
git add vitest.config.ts package.json package-lock.json lib/validation/
git commit -m "feat: add waitlist Zod schema + tests"
```

---

## Task 9: Rate limiter met tests

**Files:**
- Create: `lib/rate-limit.ts`
- Create: `lib/rate-limit.test.ts`

- [ ] **Step 9.1: Failing tests schrijven**

Create `lib/rate-limit.test.ts`:
```ts
import { describe, it, expect, vi } from "vitest";
import { checkAndRecordRateLimit } from "./rate-limit";

function makeMockClient(existingCount: number) {
  return {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnThis(),
        gte: vi.fn().mockResolvedValue({
          count: existingCount,
          error: null,
        }),
      }),
      insert: vi.fn().mockResolvedValue({ error: null }),
    }),
  };
}

describe("checkAndRecordRateLimit", () => {
  it("allows the first request", async () => {
    const client = makeMockClient(0);
    const result = await checkAndRecordRateLimit(client as never, {
      ip: "1.2.3.4",
      route: "waitlist",
      limit: 5,
      windowSeconds: 60,
    });
    expect(result.allowed).toBe(true);
  });

  it("blocks when limit is reached", async () => {
    const client = makeMockClient(5);
    const result = await checkAndRecordRateLimit(client as never, {
      ip: "1.2.3.4",
      route: "waitlist",
      limit: 5,
      windowSeconds: 60,
    });
    expect(result.allowed).toBe(false);
  });

  it("allows when under limit", async () => {
    const client = makeMockClient(4);
    const result = await checkAndRecordRateLimit(client as never, {
      ip: "1.2.3.4",
      route: "waitlist",
      limit: 5,
      windowSeconds: 60,
    });
    expect(result.allowed).toBe(true);
  });
});
```

- [ ] **Step 9.2: Rate limiter implementeren**

Create `lib/rate-limit.ts`:
```ts
import type { SupabaseClient } from "@supabase/supabase-js";

type RateLimitOptions = {
  ip: string;
  route: string;
  limit: number;
  windowSeconds: number;
};

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds?: number;
};

export async function checkAndRecordRateLimit(
  client: SupabaseClient,
  { ip, route, limit, windowSeconds }: RateLimitOptions,
): Promise<RateLimitResult> {
  const windowStart = new Date(Date.now() - windowSeconds * 1000).toISOString();

  const { count, error: countError } = await client
    .from("rate_limit_events")
    .select("*", { count: "exact", head: true })
    .eq("ip", ip)
    .eq("route", route)
    .gte("created_at", windowStart);

  if (countError) {
    // Fail open on DB error — log but allow request.
    console.error("Rate limit count failed", countError);
    return { allowed: true };
  }

  if ((count ?? 0) >= limit) {
    return { allowed: false, retryAfterSeconds: windowSeconds };
  }

  const { error: insertError } = await client
    .from("rate_limit_events")
    .insert({ ip, route });

  if (insertError) {
    console.error("Rate limit insert failed", insertError);
    // Fail open.
  }

  return { allowed: true };
}
```

- [ ] **Step 9.3: Test draait en past de 3 scenarios**

```bash
npm test
```
🧪 AUTO-CHECKPOINT — alle tests in `rate-limit.test.ts` en `waitlist.test.ts` passeren (7 totaal).

- [ ] **Step 9.4: Commit**

```bash
git add lib/rate-limit.ts lib/rate-limit.test.ts
git commit -m "feat: add DB-backed rate limiter + tests"
```

---

## Task 10: API route POST /api/waitlist

**Files:**
- Create: `app/api/waitlist/route.ts`

- [ ] **Step 10.1: Route handler**

Create `app/api/waitlist/route.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkAndRecordRateLimit } from "@/lib/rate-limit";
import { waitlistSchema } from "@/lib/validation/waitlist";

export const runtime = "nodejs";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Ongeldige request body" },
      { status: 400 },
    );
  }

  const parsed = waitlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Validatie mislukt",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const supabase = createSupabaseAdminClient();
  const ip = getClientIp(request);

  const limit = await checkAndRecordRateLimit(supabase, {
    ip,
    route: "waitlist",
    limit: 5,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Te veel pogingen. Probeer over een minuut opnieuw." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds ?? 60),
        },
      },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const consentGivenAt = new Date().toISOString();

  const { error } = await supabase.from("launch_waitlist").insert({
    email,
    consent_given_at: consentGivenAt,
  });

  // 23505 = unique_violation → stil als success behandelen (anti-enumeration)
  if (error && error.code !== "23505") {
    console.error("launch_waitlist insert failed", error);
    return NextResponse.json(
      { ok: false, error: "Er ging iets mis. Probeer het later opnieuw." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
```

- [ ] **Step 10.2: Handmatige smoke test — happy path**

```bash
npm run dev
```

In een apart terminal venster:
```bash
curl -i -X POST http://localhost:3000/api/waitlist \
  -H "Content-Type: application/json" \
  -d '{"email":"test1@pokemoenoes.nl","consent":true}'
```

🧪 AUTO-CHECKPOINT — response status `200`, body `{"ok":true}`.

- [ ] **Step 10.3: Handmatige smoke test — validation**

```bash
curl -i -X POST http://localhost:3000/api/waitlist \
  -H "Content-Type: application/json" \
  -d '{"email":"niet-geldig","consent":true}'
```
🧪 AUTO-CHECKPOINT — status `400`, body bevat `Validatie mislukt`.

- [ ] **Step 10.4: Handmatige smoke test — duplicate**

```bash
curl -i -X POST http://localhost:3000/api/waitlist \
  -H "Content-Type: application/json" \
  -d '{"email":"test1@pokemoenoes.nl","consent":true}'
```
🧪 AUTO-CHECKPOINT — status `200` (success, geen extra rij).

- [ ] **Step 10.5: Handmatige smoke test — rate limit**

Run 6 keer snel achter elkaar:
```bash
for i in 1 2 3 4 5 6; do curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3000/api/waitlist -H "Content-Type: application/json" -d "{\"email\":\"rate$i@test.nl\",\"consent\":true}"; done
```
🧪 AUTO-CHECKPOINT — eerste 5 geven `200`, de 6e geeft `429`.

- [ ] **Step 10.6: Verificatie in Supabase Studio**

🙋 JOUW-CHECKPOINT — in Supabase Studio → Table Editor → `launch_waitlist`: zie je `test1@pokemoenoes.nl` + 5 `rate*@test.nl` rijen (maar géén duplicaten)? Bevestig met "ja".

- [ ] **Step 10.7: Cleanup test data**

In Supabase SQL editor, plak:
```sql
delete from public.launch_waitlist where email like '%@pokemoenoes.nl' or email like '%@test.nl';
delete from public.rate_limit_events;
```
Run.

🙋 JOUW-CHECKPOINT — tabellen zijn leeg.

- [ ] **Step 10.8: Commit**

```bash
git add app/api/waitlist/
git commit -m "feat: add POST /api/waitlist with validation, dedup, rate limit"
```

Stop dev server.

---

## Task 11: Waitlist formulier (client component)

**Files:**
- Create: `components/waitlist-form.tsx`

- [ ] **Step 11.1: React Hook Form packages**

```bash
npm install react-hook-form @hookform/resolvers
```

- [ ] **Step 11.2: Form component**

Create `components/waitlist-form.tsx`:
```tsx
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { waitlistSchema, type WaitlistInput } from "@/lib/validation/waitlist";

export function WaitlistForm() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<WaitlistInput>({
    resolver: zodResolver(waitlistSchema),
    defaultValues: { email: "", consent: false },
  });

  const consent = watch("consent");

  async function onSubmit(data: WaitlistInput) {
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.status === 429) {
        toast.error("Even geduld — te veel pogingen. Probeer over een minuut opnieuw.");
        return;
      }
      if (!res.ok) {
        toast.error("Er ging iets mis. Probeer het later opnieuw.");
        return;
      }
      setSubmitted(true);
    } catch {
      toast.error("Kon geen verbinding maken. Controleer je internet.");
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-border bg-background/50 p-6 text-center backdrop-blur">
        <p className="text-lg font-medium text-foreground">
          Bedankt! Je staat op de lijst.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Zodra we live gaan krijg je een bericht.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="w-full max-w-md space-y-4"
      noValidate
    >
      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-foreground">
          E-mail
        </Label>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="jouw@email.nl"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email && (
          <p role="alert" className="text-sm text-red-500">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="flex items-start gap-2.5">
        <Checkbox
          id="consent"
          checked={consent === true}
          onCheckedChange={(checked) =>
            setValue("consent", checked === true, { shouldValidate: true })
          }
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.consent)}
        />
        <Label htmlFor="consent" className="text-sm leading-5 text-muted-foreground">
          Ik ga akkoord met opslag van mijn e-mail voor een launch-melding.
        </Label>
      </div>
      {errors.consent && (
        <p role="alert" className="text-sm text-red-500">
          {errors.consent.message}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Bezig..." : "Zet me op de lijst"}
      </Button>
    </form>
  );
}
```

- [ ] **Step 11.3: Commit**

```bash
git add components/waitlist-form.tsx package.json package-lock.json
git commit -m "feat: add waitlist form with RHF + Zod"
```

---

## Task 12: Brand mark + Floating Pokéball

**Files:**
- Create: `components/brand-mark.tsx`
- Create: `components/floating-pokeball.tsx`

- [ ] **Step 12.1: Framer Motion installeren**

```bash
npm install framer-motion
```

- [ ] **Step 12.2: Brand mark (SVG wordmark)**

Create `components/brand-mark.tsx`:
```tsx
export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={className}>
      <span className="text-2xl font-semibold tracking-tight text-foreground">
        Pokemoenoes
      </span>
    </div>
  );
}
```

> Noot: pure wordmark voor Fase 0. Een SVG-logo komt pas als je er een laat ontwerpen — tot die tijd is dit bewust sober.

- [ ] **Step 12.3: Floating Pokéball component**

Create `components/floating-pokeball.tsx`:
```tsx
"use client";

import { motion, useReducedMotion } from "framer-motion";

export function FloatingPokeball() {
  const reduce = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute -z-10 hidden size-64 rounded-full opacity-60 blur-3xl md:block"
      style={{
        background:
          "radial-gradient(circle at 30% 30%, var(--brand-yellow) 0%, var(--brand-purple) 60%, transparent 80%)",
        top: "20%",
        left: "50%",
        translateX: "-50%",
      }}
      animate={
        reduce
          ? undefined
          : {
              y: [0, -20, 0],
              rotate: [0, 6, 0],
            }
      }
      transition={{
        duration: 8,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}
```

> Sober effect voor Fase 0: een zwevende glow-blob in merkkleuren. Echte Pokéball-SVG of Lottie komt in Fase 1.

- [ ] **Step 12.4: Commit**

```bash
git add components/brand-mark.tsx components/floating-pokeball.tsx package.json package-lock.json
git commit -m "feat: add brand mark + floating accent element"
```

---

## Task 13: Coming soon pagina samenstellen

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 13.1: Pagina samenstellen**

Vervang `app/page.tsx`:
```tsx
import { BrandMark } from "@/components/brand-mark";
import { FloatingPokeball } from "@/components/floating-pokeball";
import { ThemeToggle } from "@/components/theme-toggle";
import { WaitlistForm } from "@/components/waitlist-form";

export default function Page() {
  const year = new Date().getFullYear();

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden">
      <FloatingPokeball />

      <header className="flex items-center justify-between px-6 py-5 md:px-10">
        <BrandMark />
        <ThemeToggle />
      </header>

      <section className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center md:px-10">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
          <span className="size-1.5 rounded-full bg-primary" />
          Binnenkort verkrijgbaar
        </div>

        <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight text-foreground md:text-6xl">
          De Nederlandse thuisbasis voor{" "}
          <span className="text-primary">Pokémon TCG</span>.
        </h1>

        <p className="mt-5 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
          Sealed boosters, packs en tins. Losse kaarten — raw én graded.
          Laat je e-mail achter en we laten je als eerste weten zodra de shop
          opengaat.
        </p>

        <div className="mt-10 w-full max-w-md">
          <WaitlistForm />
        </div>
      </section>

      <footer className="px-6 py-6 text-center text-xs text-muted-foreground md:px-10">
        © {year} Pokemoenoes
      </footer>
    </main>
  );
}
```

- [ ] **Step 13.2: Visueel verifiëren**

```bash
npm run dev
```

🙋 JOUW-CHECKPOINT — open `http://localhost:3000` en loop door dit lijstje:
1. Brand mark rechtsboven + theme toggle zichtbaar ✅
2. "Binnenkort verkrijgbaar" pill-badge zichtbaar ✅
3. Hero heading met geel accent op "Pokémon TCG" ✅
4. Subtekst leesbaar ✅
5. Form werkt: vul geldig e-mail + vink consent → "Zet me op de lijst" → success boodschap ✅
6. Check Supabase Table Editor: jouw e-mail staat erin ✅
7. Klik theme toggle → alles wisselt, form blijft leesbaar, accentkleuren consistent ✅
8. Herlaad pagina in donkermodus → blijft donker ✅
9. Zwevende glow-blob zichtbaar en beweegt subtiel op desktop; verborgen op mobiel (test via devtools responsive view < 768px) ✅
10. Geen console errors in DevTools ✅

Bevestig met "alles werkt" of meld specifieke bugs. Stop server daarna.

- [ ] **Step 13.3: Cleanup test data**

Supabase SQL editor:
```sql
delete from public.launch_waitlist;
delete from public.rate_limit_events;
```

- [ ] **Step 13.4: Commit**

```bash
git add app/page.tsx
git commit -m "feat: compose coming soon page"
```

---

## Task 14: OG meta + afbeelding

**Files:**
- Create: `app/opengraph-image.tsx`
- Create: `app/twitter-image.tsx`
- Modify: `app/layout.tsx`

- [ ] **Step 14.1: OG image generator**

Create `app/opengraph-image.tsx`:
```tsx
import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Pokemoenoes — Binnenkort verkrijgbaar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0A0A0F",
          color: "#F5F5F7",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "80px",
          fontFamily: "system-ui",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "-200px",
            right: "-200px",
            width: "700px",
            height: "700px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, #FFD60A 0%, #A855F7 60%, transparent 80%)",
            opacity: 0.4,
            filter: "blur(60px)",
          }}
        />
        <div style={{ display: "flex", fontSize: 32, fontWeight: 600 }}>
          Pokemoenoes
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: 20,
              color: "#A1A1AA",
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: "#FFD60A",
              }}
            />
            Binnenkort verkrijgbaar
          </div>
          <div
            style={{
              fontSize: 72,
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
            }}
          >
            De Nederlandse thuisbasis
            <br />
            voor{" "}
            <span style={{ color: "#FFD60A" }}>Pokémon TCG</span>.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
```

- [ ] **Step 14.2: Twitter image re-export**

Create `app/twitter-image.tsx`:
```tsx
export { default, runtime, alt, size, contentType } from "./opengraph-image";
```

- [ ] **Step 14.3: Metadata uitbreiden**

Vervang de `metadata` export in `app/layout.tsx`:
```tsx
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: "Pokemoenoes — Binnenkort verkrijgbaar",
  description:
    "De Nederlandse thuisbasis voor Pokémon TCG. Sealed boosters en losse kaarten — raw én graded.",
  openGraph: {
    type: "website",
    locale: "nl_NL",
    url: "/",
    siteName: "Pokemoenoes",
    title: "Pokemoenoes — Binnenkort verkrijgbaar",
    description:
      "De Nederlandse thuisbasis voor Pokémon TCG. Sealed boosters en losse kaarten — raw én graded.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pokemoenoes — Binnenkort verkrijgbaar",
    description:
      "De Nederlandse thuisbasis voor Pokémon TCG. Sealed boosters en losse kaarten — raw én graded.",
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
};
```

- [ ] **Step 14.4: Lokaal verifiëren**

```bash
npm run dev
```
Open `http://localhost:3000/opengraph-image`: de gegenereerde PNG moet zichtbaar zijn (1200x630, donkere bg, wordmark + tagline + gele/paarse glow).

🙋 JOUW-CHECKPOINT — ziet de OG image er goed uit?

- [ ] **Step 14.5: Commit**

```bash
git add app/opengraph-image.tsx app/twitter-image.tsx app/layout.tsx
git commit -m "feat: add OG image + metadata"
```

Stop dev server.

---

## Task 15: Production build + lint schoon

**Files:** none

- [ ] **Step 15.1: Lint**

```bash
npm run lint
```
🧪 AUTO-CHECKPOINT — 0 errors. Warnings: ik fix ze direct inline als ze optreden.

- [ ] **Step 15.2: Typecheck via build**

```bash
npm run build
```
🧪 AUTO-CHECKPOINT — build slaagt, geen type-errors. Opbrengst toont `/` en `/api/waitlist` in routes-overzicht.

- [ ] **Step 15.3: Production server lokaal testen**

```bash
npm start
```
Open `http://localhost:3000`. Submit form werkt nog steeds.

- [ ] **Step 15.4: Lighthouse run (optioneel)**

Chrome DevTools → Lighthouse tab → "Performance" + "Accessibility" → Analyze page load (desktop mode).

🧪 AUTO-CHECKPOINT — Performance ≥ 90, Accessibility ≥ 95. Als lager: ik rapporteer welke metric + hoe fixen.

- [ ] **Step 15.5: Cleanup test data**

Supabase SQL editor:
```sql
delete from public.launch_waitlist;
delete from public.rate_limit_events;
```

Stop server.

---

## Task 16: Push naar GitHub

**Files:** none

- [ ] **Step 16.1: Remote toevoegen**

🙋 JOUW-CHECKPOINT — plak je GitHub repo URL in chat. Ik run:
```bash
git remote add origin <JOUW_REPO_URL>
git branch -M main
```

- [ ] **Step 16.2: Controleer git log**

```bash
git log --oneline
```
🧪 AUTO-CHECKPOINT — ~14 commits zichtbaar, chronologisch.

- [ ] **Step 16.3: Push**

```bash
git push -u origin main
```

🙋 JOUW-CHECKPOINT — check op GitHub: zie je de code in het repo? Bevestig met "gepusht".

---

## Task 17: Vercel deploy

**Files:** none

- [ ] **Step 17.1: Import project in Vercel**

🙋 JOUW-CHECKPOINT — doe dit zelf in Vercel dashboard:
1. Ga naar [vercel.com/new](https://vercel.com/new)
2. Selecteer je `pokemoenoes` GitHub repo → **Import**
3. Framework Preset: Next.js (auto-detect)
4. Root Directory: `./` (default)
5. **Environment Variables** — voeg toe **voordat je deployt**:
   - `NEXT_PUBLIC_SUPABASE_URL` = [jouw URL]
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = [jouw anon key]
   - `SUPABASE_SERVICE_ROLE_KEY` = [jouw service role key] — **encrypted**
   - `NEXT_PUBLIC_APP_URL` = laat leeg voor nu
6. Klik **Deploy**

Eerste build duurt 2-3 min. Bevestig in chat wanneer deploy succesvol is + deel de Vercel URL (bijv. `pokemoenoes-abc123.vercel.app`).

- [ ] **Step 17.2: NEXT_PUBLIC_APP_URL instellen + redeploy**

🙋 JOUW-CHECKPOINT:
1. Vercel dashboard → Project → Settings → Environment Variables
2. Voeg toe / edit: `NEXT_PUBLIC_APP_URL` = `https://<jouw-vercel-url>` (mét https, zonder trailing slash)
3. Ga naar Deployments → klik de 3 puntjes op de laatste deploy → **Redeploy** → kies "Use existing Build Cache: No"

Bevestig wanneer redeploy klaar is.

---

## Task 18: Live smoke test

**Files:** none

🙋 JOUW-CHECKPOINT — doe deze checks op de live Vercel URL:

- [ ] **Step 18.1: Happy path**
  1. Open de URL in een incognito venster
  2. Vul een geldig e-mailadres in (bijv. je eigen)
  3. Vink consent aan
  4. Klik "Zet me op de lijst"
  5. Succesboodschap verschijnt ✅

- [ ] **Step 18.2: Supabase check**
  - Supabase Studio → Table Editor → `launch_waitlist` → je e-mail staat erin ✅

- [ ] **Step 18.3: Duplicate**
  - Herlaad, zelfde e-mail nogmaals submitten → success maar geen extra rij in Supabase ✅

- [ ] **Step 18.4: Rate limit**
  - Vul 6 verschillende e-mails snel achter elkaar in (of gebruik curl vanaf je machine)
  - 6e moet vriendelijke "Te veel pogingen" melding tonen ✅

- [ ] **Step 18.5: Theme toggle**
  - Klik rechtsboven → wisselt licht/donker, herlaadt blijft gekozen thema ✅

- [ ] **Step 18.6: OG image preview**
  - Open [opengraph.xyz](https://www.opengraph.xyz/)
  - Plak je Vercel URL → Preview
  - Zie je de OG image + titel + beschrijving correct? ✅

- [ ] **Step 18.7: Mobiel**
  - Open URL op je telefoon OF in Chrome DevTools responsive mode
  - Layout klopt, form werkt, glow-blob verborgen ✅

- [ ] **Step 18.8: Cleanup test data**

Supabase SQL editor:
```sql
delete from public.launch_waitlist;
delete from public.rate_limit_events;
```

Als alle 8 checks groen zijn: **Fase 0 is klaar.** ✅

Meld in chat welke checks groen zijn en welke (indien) falen.

---

## Rollback plan

Als een deploy breekt:
1. Vercel dashboard → Deployments → vorige groene deployment → **Promote to Production**
2. Reproduceer lokaal met `npm run build && npm start`
3. Meld in chat: ik diagnosticeer voor ik iets aanpas.

---

## Done criteria (uit spec, voor reference)

- [x] Vercel-URL toont coming-soon pagina, licht/donker toggle werkt
- [x] Submit met geldig e-mail → success boodschap, rij in `launch_waitlist`
- [x] Dubbele submit met zelfde e-mail → success, geen extra rij
- [x] 6e submit in < 1 min vanaf zelfde IP → 429 / vriendelijke foutmelding
- [x] OG-preview klopt op opengraph.xyz
- [x] Lighthouse perf ≥ 90, a11y ≥ 95
- [x] `prefers-reduced-motion` respecteert statische weergave
