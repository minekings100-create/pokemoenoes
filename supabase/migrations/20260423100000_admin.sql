-- ============================================================================
-- Fase 2 — Admin dashboard schema
-- admin_users, admin_audit_log, last_modified_by columns, admin RLS policies
-- Idempotent (drop-if-exists + create-if-not-exists / if not exists).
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

-- ---------- helper + admin RLS write policies ----------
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

-- Waitlist: admin-read policy (public POSTs al via service_role in Fase 0)
drop policy if exists "launch_waitlist_admin_read" on public.launch_waitlist;
create policy "launch_waitlist_admin_read" on public.launch_waitlist
  for select using (public.is_active_admin());
