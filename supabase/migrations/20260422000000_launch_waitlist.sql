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
