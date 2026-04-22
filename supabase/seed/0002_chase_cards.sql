-- ============================================================================
-- Chase cards seed — top-value cards per sealed booster product.
--
-- Prijzen approx per 2026-04, bron: Cardmarket / PriceCharting (PSA10 EU).
-- Update later via admin UI (Fase 3) — dan reflecteert `updated_at` per rij
-- wanneer een prijs laatst bijgewerkt is.
--
-- image_url bewust null gelaten: echte kaart-scans komen via admin upload
-- in Fase 3. UI toont tot die tijd een text-fallback per chase card.
--
-- Idempotent via `where not exists` op (product_id, card_name, variant).
-- ============================================================================

do $$
declare
  pid uuid;
begin
  -- ============ 151 Booster Box (SV) ============
  select id into pid from public.products where slug = '151-booster-box-en';
  insert into public.chase_cards (product_id, card_name, variant, psa10_price_cents, rank)
  select pid, t.name, t.variant, t.price, t.rank from (values
    ('Charizard ex'::text, 'SIR'::text,    35000, 1::smallint),
    ('Mew ex',             'SIR',          18000, 2),
    ('Venusaur ex',        'SIR',          13000, 3),
    ('Blastoise ex',       'SIR',          11000, 4),
    ('Alakazam ex',        'SIR',           7000, 5)
  ) as t(name, variant, price, rank)
  where pid is not null
    and not exists (
      select 1 from public.chase_cards c
      where c.product_id = pid and c.card_name = t.name
        and coalesce(c.variant, '') = coalesce(t.variant, '')
    );

  -- ============ Obsidian Flames ETB (SV) ============
  select id into pid from public.products where slug = 'obsidian-flames-etb-en';
  insert into public.chase_cards (product_id, card_name, variant, psa10_price_cents, rank)
  select pid, t.name, t.variant, t.price, t.rank from (values
    ('Charizard ex'::text, 'SIR'::text,    20000, 1::smallint),
    ('Pidgeot ex',         'SIR',          11000, 2),
    ('Tyranitar ex',       'SIR',           8500, 3),
    ('Absol ex',           null,            6000, 4),
    ('Onix',               'teal mask',     4500, 5)
  ) as t(name, variant, price, rank)
  where pid is not null
    and not exists (
      select 1 from public.chase_cards c
      where c.product_id = pid and c.card_name = t.name
        and coalesce(c.variant, '') = coalesce(t.variant, '')
    );

  -- ============ Paradox Rift Booster Bundle (SV) ============
  select id into pid from public.products where slug = 'paradox-rift-bundle-en';
  insert into public.chase_cards (product_id, card_name, variant, psa10_price_cents, rank)
  select pid, t.name, t.variant, t.price, t.rank from (values
    ('Roaring Moon ex'::text, 'SAR'::text, 18000, 1::smallint),
    ('Iron Valiant ex',       'SAR',       12000, 2),
    ('Gardevoir ex',          'SAR',        9500, 3),
    ('Miraidon ex',           'SAR',        7500, 4),
    ('Chien-Pao ex',          'SAR',        6500, 5)
  ) as t(name, variant, price, rank)
  where pid is not null
    and not exists (
      select 1 from public.chase_cards c
      where c.product_id = pid and c.card_name = t.name
        and coalesce(c.variant, '') = coalesce(t.variant, '')
    );

  -- ============ Crown Zenith ETB (SWSH) ============
  select id into pid from public.products where slug = 'crown-zenith-etb-en';
  insert into public.chase_cards (product_id, card_name, variant, psa10_price_cents, rank)
  select pid, t.name, t.variant, t.price, t.rank from (values
    ('Giratina VSTAR'::text, 'Gold'::text,          18000, 1::smallint),
    ('Pikachu',              'Galarian Gallery',    13000, 2),
    ('Lugia',                'Galarian Gallery',    11000, 3),
    ('Rayquaza VMAX',        'Gold',                 9500, 4)
  ) as t(name, variant, price, rank)
  where pid is not null
    and not exists (
      select 1 from public.chase_cards c
      where c.product_id = pid and c.card_name = t.name
        and coalesce(c.variant, '') = coalesce(t.variant, '')
    );

  -- ============ Evolving Skies Booster Pack (SWSH) ============
  select id into pid from public.products where slug = 'evolving-skies-pack-en';
  insert into public.chase_cards (product_id, card_name, variant, psa10_price_cents, rank)
  select pid, t.name, t.variant, t.price, t.rank from (values
    ('Umbreon VMAX'::text,  'Alt Art'::text, 70000, 1::smallint),
    ('Rayquaza VMAX',       'Alt Art',       28000, 2),
    ('Sylveon VMAX',        'Alt Art',       24000, 3),
    ('Dragonite V',          'Alt Art',       9000, 4)
  ) as t(name, variant, price, rank)
  where pid is not null
    and not exists (
      select 1 from public.chase_cards c
      where c.product_id = pid and c.card_name = t.name
        and coalesce(c.variant, '') = coalesce(t.variant, '')
    );

  -- ============ VSTAR Universe Booster Box (JP) ============
  select id into pid from public.products where slug = 'vstar-universe-box-jp';
  insert into public.chase_cards (product_id, card_name, variant, psa10_price_cents, rank)
  select pid, t.name, t.variant, t.price, t.rank from (values
    ('Charizard VSTAR'::text, 'UR'::text,  17000, 1::smallint),
    ('Espeon VMAX',           'SAR',       14000, 2),
    ('Mewtwo VSTAR',          'UR',        13000, 3),
    ('Lucario VSTAR',         'SAR',        7500, 4)
  ) as t(name, variant, price, rank)
  where pid is not null
    and not exists (
      select 1 from public.chase_cards c
      where c.product_id = pid and c.card_name = t.name
        and coalesce(c.variant, '') = coalesce(t.variant, '')
    );

end $$;
