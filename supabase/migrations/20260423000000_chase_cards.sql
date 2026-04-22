-- ============================================================================
-- Fase 1.5 — Chase Cards
-- Per sealed booster product: 3-5 top-value cards that can be pulled,
-- shown as "Wat kun je pullen?" sectie met PSA10 richtprijzen.
-- Idempotent (drop-if-exists + create-if-not-exists).
-- ============================================================================

create table if not exists public.chase_cards (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  card_name text not null,
  variant text,
  psa10_price_cents integer not null check (psa10_price_cents > 0),
  image_url text,
  rank smallint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists chase_cards_product_rank_idx
  on public.chase_cards (product_id, rank);

drop trigger if exists chase_cards_set_updated_at on public.chase_cards;
create trigger chase_cards_set_updated_at
  before update on public.chase_cards
  for each row execute function public.set_updated_at();

alter table public.chase_cards enable row level security;

drop policy if exists "chase_cards_public_read_active" on public.chase_cards;
create policy "chase_cards_public_read_active" on public.chase_cards
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active = true
    )
  );

-- No INSERT/UPDATE/DELETE policies: only service_role writes.
