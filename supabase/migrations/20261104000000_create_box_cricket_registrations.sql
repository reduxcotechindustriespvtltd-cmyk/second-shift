-- Box Cricket Open 2026 team registrations, submitted from
-- /box-cricket-2k26-registrations and managed from the admin dashboard.
create table if not exists public.box_cricket_registrations (
  id uuid primary key default gen_random_uuid(),
  team_name text not null,
  captain_name text not null,
  captain_phone text not null,
  email text not null,
  alternate_name text,
  alternate_phone text,
  squad_size int not null,
  players jsonb not null default '[]'::jsonb,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists box_cricket_registrations_created_at_idx
  on public.box_cricket_registrations (created_at desc);

create index if not exists box_cricket_registrations_status_idx
  on public.box_cricket_registrations (status);

alter table public.box_cricket_registrations enable row level security;

-- Public visitors can register a team, but can never read registrations back.
create policy "anon can insert box cricket registrations"
  on public.box_cricket_registrations
  for insert
  to anon
  with check (true);

-- Only signed-in admin users (via Supabase Auth) can read/manage registrations.
create policy "authenticated can select box cricket registrations"
  on public.box_cricket_registrations
  for select
  to authenticated
  using (true);

create policy "authenticated can update box cricket registrations"
  on public.box_cricket_registrations
  for update
  to authenticated
  using (true)
  with check (true);

create policy "authenticated can delete box cricket registrations"
  on public.box_cricket_registrations
  for delete
  to authenticated
  using (true);
