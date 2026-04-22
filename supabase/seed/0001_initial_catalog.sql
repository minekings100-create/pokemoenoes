-- Idempotent seed — re-runnable (upsert on slug)
-- Run in Supabase SQL editor after migrations.

-- ==================== SETS ====================
insert into public.sets (name, slug, code, era, release_date) values
  ('151', '151', '151', 'scarlet_violet', '2023-09-22'),
  ('Obsidian Flames', 'obsidian-flames', 'OBF', 'scarlet_violet', '2023-08-11'),
  ('Paradox Rift', 'paradox-rift', 'PAR', 'scarlet_violet', '2023-11-03'),
  ('Temporal Forces', 'temporal-forces', 'TEF', 'scarlet_violet', '2024-03-22'),
  ('Crown Zenith', 'crown-zenith', 'CRZ', 'sword_shield', '2023-01-20'),
  ('Evolving Skies', 'evolving-skies', 'EVS', 'sword_shield', '2021-08-27'),
  ('Base Set', 'base-set', null, 'wotc', '1999-01-09'),
  ('VSTAR Universe', 'vstar-universe', 'VSU', 'japanese_exclusive', '2022-12-02')
on conflict (slug) do update set
  name = excluded.name,
  code = excluded.code,
  era = excluded.era,
  release_date = excluded.release_date;

-- ==================== PRODUCTS + VARIANTS + IMAGES ====================
do $$
declare
  pid uuid;
  sid uuid;
begin
  -- ============ SEALED ============

  -- 151 Booster Box EN
  select id into sid from public.sets where slug = '151';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('151 Booster Box (EN)', '151-booster-box-en', 'sealed', sid, 'en',
          '36 booster packs uit de 151-set. Gen 1 Pokémon met moderne artwork.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  select pid, 'none', 22500, 3
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/151-booster-box-en.svg', '151 Booster Box', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Obsidian Flames ETB EN
  select id into sid from public.sets where slug = 'obsidian-flames';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Obsidian Flames Elite Trainer Box (EN)', 'obsidian-flames-etb-en', 'sealed', sid, 'en',
          '9 booster packs + sleeves + energiekaarten + dobbelstenen in een Charizard-doos.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  select pid, 'none', 5995, 8
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/obsidian-flames-etb-en.svg', 'Obsidian Flames ETB', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Paradox Rift Booster Bundle EN (on sale)
  select id into sid from public.sets where slug = 'paradox-rift';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Paradox Rift Booster Bundle (EN)', 'paradox-rift-bundle-en', 'sealed', sid, 'en',
          '6 booster packs uit Paradox Rift — Iron Valiant, Roaring Moon en meer.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, compare_at_price_cents, stock)
  select pid, 'none', 2995, 3495, 12
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/paradox-rift-bundle-en.svg', 'Paradox Rift Bundle', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Crown Zenith ETB EN
  select id into sid from public.sets where slug = 'crown-zenith';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Crown Zenith Elite Trainer Box (EN)', 'crown-zenith-etb-en', 'sealed', sid, 'en',
          'Laatste set van de Sword & Shield era — bevat de populaire Galarian Gallery.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  select pid, 'none', 5495, 5
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/crown-zenith-etb-en.svg', 'Crown Zenith ETB', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Evolving Skies single pack EN (low stock)
  select id into sid from public.sets where slug = 'evolving-skies';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Evolving Skies Booster Pack (EN)', 'evolving-skies-pack-en', 'sealed', sid, 'en',
          'Populaire set met Rayquaza VMAX Alt Art en Umbreon VMAX.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  select pid, 'none', 2995, 1
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/evolving-skies-pack-en.svg', 'Evolving Skies Pack', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- VSTAR Universe JP
  select id into sid from public.sets where slug = 'vstar-universe';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('VSTAR Universe Booster Box (JP)', 'vstar-universe-box-jp', 'sealed', sid, 'jp',
          'High Class Pack met Charizard VSTAR, Mewtwo VSTAR en prachtige secret rares. Japans.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, price_cents, stock)
  select pid, 'none', 11995, 2
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/vstar-universe-box-jp.svg', 'VSTAR Universe Box', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- ============ RAW SINGLES (NM/LP/MP/HP) ============

  -- Charizard ex OBF
  select id into sid from public.sets where slug = 'obsidian-flames';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Charizard ex — Obsidian Flames', 'charizard-ex-obsidian-flames', 'single', sid, 'en',
          'Tera type Charizard ex uit Obsidian Flames. Populair in moderne decks en displays.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock)
  select pid, t.vt, t.vv, t.pc, t.st from (values
    ('condition'::text, 'NM'::text, 4500, 4),
    ('condition', 'LP', 3800, 2),
    ('condition', 'MP', 3200, 1),
    ('condition', 'HP', 2400, 1)
  ) as t(vt, vv, pc, st)
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/charizard-ex-obsidian-flames.svg', 'Charizard ex OBF', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Mew ex 151
  select id into sid from public.sets where slug = '151';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Mew ex — 151', 'mew-ex-151', 'single', sid, 'en',
          'Special Illustration Rare Mew ex uit de 151-set.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock)
  select pid, t.vt, t.vv, t.pc, t.st from (values
    ('condition'::text, 'NM'::text, 8500, 2),
    ('condition', 'LP', 7200, 1),
    ('condition', 'MP', 6000, 0)
  ) as t(vt, vv, pc, st)
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/mew-ex-151.svg', 'Mew ex 151', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Pikachu V CRZ
  select id into sid from public.sets where slug = 'crown-zenith';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Pikachu V — Crown Zenith', 'pikachu-v-crown-zenith', 'single', sid, 'en',
          'Pikachu V uit Crown Zenith Galarian Gallery. Hoog trademark op Pikachu.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock)
  select pid, t.vt, t.vv, t.pc, t.st from (values
    ('condition'::text, 'NM'::text, 1800, 3),
    ('condition', 'LP', 1500, 2),
    ('condition', 'MP', 1200, 1),
    ('condition', 'HP', 900, 2)
  ) as t(vt, vv, pc, st)
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/pikachu-v-crown-zenith.svg', 'Pikachu V CRZ', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Rayquaza VMAX Alt Art EVS
  select id into sid from public.sets where slug = 'evolving-skies';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Rayquaza VMAX Alt Art — Evolving Skies', 'rayquaza-vmax-evolving-skies', 'single', sid, 'en',
          'De iconische Alt Art Rayquaza VMAX. Chasekaart van de set.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock)
  select pid, t.vt, t.vv, t.pc, t.st from (values
    ('condition'::text, 'NM'::text, 38000, 1),
    ('condition', 'LP', 32000, 1)
  ) as t(vt, vv, pc, st)
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/rayquaza-vmax-evolving-skies.svg', 'Rayquaza VMAX Alt Art', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Charizard Base Set WOTC
  select id into sid from public.sets where slug = 'base-set';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Charizard — Base Set (WOTC)', 'charizard-base-set-wotc', 'single', sid, 'en',
          'De Charizard uit 1999. Unlimited print. Een stukje TCG-geschiedenis.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock)
  select pid, t.vt, t.vv, t.pc, t.st from (values
    ('condition'::text, 'LP'::text, 45000, 1),
    ('condition', 'MP', 28000, 1),
    ('condition', 'HP', 18000, 2)
  ) as t(vt, vv, pc, st)
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/charizard-base-set-wotc.svg', 'Charizard Base Set', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- ============ GRADED ============

  -- Charizard ex PSA (2 grades)
  select id into sid from public.sets where slug = 'obsidian-flames';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Charizard ex — Obsidian Flames (Graded)', 'charizard-ex-obf-graded', 'single', sid, 'en',
          'Charizard ex uit Obsidian Flames, professioneel gegradeerd. Gem mint staat.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock, grading_company, cert_number)
  select pid, t.vt, t.vv, t.pc, t.st, t.gc, t.cn from (values
    ('grade'::text, 'PSA 10'::text, 18500, 1, 'PSA'::text, '75329188'::text),
    ('grade', 'PSA 9', 9500, 1, 'PSA', '75329192')
  ) as t(vt, vv, pc, st, gc, cn)
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/charizard-ex-psa10.svg', 'Charizard ex graded', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Mew ex CGC 9.5
  select id into sid from public.sets where slug = '151';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Mew ex — 151 (Graded)', 'mew-ex-151-graded', 'single', sid, 'en',
          'Mew ex SIR uit de 151-set, gegradeerd door CGC.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock, grading_company, cert_number)
  select pid, 'grade', 'CGC 9.5', 14500, 1, 'CGC', '4401286003'
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/mew-ex-cgc95.svg', 'Mew ex CGC 9.5', 0
  where not exists (select 1 from public.product_images where product_id = pid);

  -- Charizard Base Set PSA 9 (premium)
  select id into sid from public.sets where slug = 'base-set';
  insert into public.products (name, slug, type, set_id, language, description)
  values ('Charizard — Base Set PSA 9', 'charizard-base-psa9', 'single', sid, 'en',
          'Base Set Charizard 4/102 in PSA 9 staat. Een grail-kaart.')
  on conflict (slug) do update set name = excluded.name returning id into pid;
  insert into public.product_variants (product_id, variant_type, variant_value, price_cents, stock, grading_company, cert_number)
  select pid, 'grade', 'PSA 9', 275000, 1, 'PSA', '54002011'
  where not exists (select 1 from public.product_variants where product_id = pid);
  insert into public.product_images (product_id, url, alt, sort_order)
  select pid, '/placeholders/charizard-base-psa9.svg', 'Charizard Base PSA 9', 0
  where not exists (select 1 from public.product_images where product_id = pid);

end $$;
