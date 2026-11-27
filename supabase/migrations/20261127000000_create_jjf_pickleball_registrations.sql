-- Jaipur Jewels Foundation Pickleball Tournament (26-27 December 2026) player
-- registrations, submitted from /jaipur-jewels-foundation and managed from the
-- admin dashboard.
create table if not exists public.jjf_pickleball_registrations (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text,
  team_name text not null,
  age_category text not null
    check (age_category in ('above_30', 'below_30')),
  playing_category text not null
    check (playing_category in (
      'mens_singles',
      'mens_doubles',
      'womens_singles',
      'womens_doubles',
      'mixed_doubles'
    )),
  partner_name text,
  partner_phone text,
  partner_email text,
  declaration boolean not null default false,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists jjf_pickleball_registrations_created_at_idx
  on public.jjf_pickleball_registrations (created_at desc);

create index if not exists jjf_pickleball_registrations_status_idx
  on public.jjf_pickleball_registrations (status);

alter table public.jjf_pickleball_registrations enable row level security;

-- Public visitors can register, but can never read registrations back.
create policy "anon can insert jjf pickleball registrations"
  on public.jjf_pickleball_registrations
  for insert
  to anon
  with check (true);

-- Only signed-in admin users (via Supabase Auth) can read/manage registrations.
create policy "authenticated can select jjf pickleball registrations"
  on public.jjf_pickleball_registrations
  for select
  to authenticated
  using (true);

create policy "authenticated can update jjf pickleball registrations"
  on public.jjf_pickleball_registrations
  for update
  to authenticated
  using (true)
  with check (true);

create policy "authenticated can delete jjf pickleball registrations"
  on public.jjf_pickleball_registrations
  for delete
  to authenticated
  using (true);
