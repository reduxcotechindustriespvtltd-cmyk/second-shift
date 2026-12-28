-- Kotak Cricket Tournament 2027 (16 January 2027, Andheri Sports Complex) team
-- registrations, submitted from /kotak-cricket-2027 and managed from the admin
-- dashboard.
--
-- A registration is a team plus its squad, so it is split across two tables:
-- the squad has to be queryable row-by-row for the organisers' duplicate
-- employee-ID check, which a JSON blob could not enforce.

create table if not exists public.kotak_cricket_registrations (
  id uuid primary key default gen_random_uuid(),
  team_name text not null,
  captain_name text not null,
  captain_phone text not null,
  -- Denormalised so the admin list can show squad sizes without a join.
  squad_size smallint not null check (squad_size between 7 and 11),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.kotak_cricket_players (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null
    references public.kotak_cricket_registrations (id) on delete cascade,
  -- Slot on the form (1-11), kept so the squad renders back in entry order.
  player_no smallint not null check (player_no between 1 and 11),
  full_name text not null,
  -- Stored in the display shape the bank uses, e.g. 'KMBL 339802'.
  employee_id text not null check (employee_id ~ '^KMBL [0-9]{4,10}$'),
  -- Slots 1 and 2 are the two compulsory female players.
  female_slot boolean not null default false,
  created_at timestamptz not null default now(),
  unique (registration_id, player_no)
);

-- "Employee IDs cannot be repeated" — enforced across every team, not just
-- within one, so the same person cannot be fielded twice.
create unique index if not exists kotak_cricket_players_employee_id_key
  on public.kotak_cricket_players (employee_id);

create index if not exists kotak_cricket_players_registration_idx
  on public.kotak_cricket_players (registration_id, player_no);

create index if not exists kotak_cricket_registrations_created_at_idx
  on public.kotak_cricket_registrations (created_at desc);

create index if not exists kotak_cricket_registrations_status_idx
  on public.kotak_cricket_registrations (status);

alter table public.kotak_cricket_registrations enable row level security;
alter table public.kotak_cricket_players enable row level security;

-- Public visitors never touch these tables directly: they register through the
-- security-definer function below, which is the only way to land a team and its
-- squad in one transaction. So no `anon` policy is granted here at all.

create policy "authenticated can select kotak cricket registrations"
  on public.kotak_cricket_registrations
  for select to authenticated using (true);

create policy "authenticated can update kotak cricket registrations"
  on public.kotak_cricket_registrations
  for update to authenticated using (true) with check (true);

create policy "authenticated can delete kotak cricket registrations"
  on public.kotak_cricket_registrations
  for delete to authenticated using (true);

create policy "authenticated can select kotak cricket players"
  on public.kotak_cricket_players
  for select to authenticated using (true);

create policy "authenticated can update kotak cricket players"
  on public.kotak_cricket_players
  for update to authenticated using (true) with check (true);

create policy "authenticated can delete kotak cricket players"
  on public.kotak_cricket_players
  for delete to authenticated using (true);

-- Registers a team and its squad atomically. A duplicate employee ID — the one
-- rule that cannot be checked from the browser, since visitors can never read
-- the table back — aborts the whole insert rather than leaving a half-saved
-- team behind.
--
-- Errors are raised as machine-readable codes; the API route turns them into
-- the wording the registrant sees.
create or replace function public.register_kotak_cricket_team(
  p_team_name text,
  p_captain_name text,
  p_captain_phone text,
  p_players jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_team_id uuid;
  v_player jsonb;
  v_no smallint := 0;
  v_name text;
  v_employee_id text;
  v_squad_size int;
begin
  if coalesce(btrim(p_team_name), '') = '' then
    raise exception 'TEAM_NAME_REQUIRED';
  end if;

  if coalesce(btrim(p_captain_name), '') = '' then
    raise exception 'CAPTAIN_NAME_REQUIRED';
  end if;

  if coalesce(btrim(p_captain_phone), '') !~ '^[6-9][0-9]{9}$' then
    raise exception 'CAPTAIN_PHONE_INVALID';
  end if;

  if p_players is null or jsonb_typeof(p_players) <> 'array' then
    raise exception 'SQUAD_SIZE_INVALID';
  end if;

  v_squad_size := jsonb_array_length(p_players);

  if v_squad_size < 7 or v_squad_size > 11 then
    raise exception 'SQUAD_SIZE_INVALID';
  end if;

  insert into kotak_cricket_registrations
    (team_name, captain_name, captain_phone, squad_size)
  values
    (btrim(p_team_name), btrim(p_captain_name), btrim(p_captain_phone), v_squad_size)
  returning id into v_team_id;

  for v_player in select value from jsonb_array_elements(p_players) loop
    v_no := v_no + 1;
    v_name := btrim(coalesce(v_player ->> 'fullName', ''));
    v_employee_id := upper(btrim(coalesce(v_player ->> 'employeeId', '')));

    if v_name = '' or v_employee_id !~ '^KMBL [0-9]{4,10}$' then
      raise exception 'PLAYER_INCOMPLETE:%', v_no;
    end if;

    begin
      insert into kotak_cricket_players
        (registration_id, player_no, full_name, employee_id, female_slot)
      values
        (v_team_id, v_no, v_name, v_employee_id, v_no <= 2);
    exception when unique_violation then
      raise exception 'EMPLOYEE_ID_TAKEN:%', v_employee_id;
    end;
  end loop;

  return v_team_id;
end;
$$;

revoke all on function public.register_kotak_cricket_team(text, text, text, jsonb) from public;
grant execute on function public.register_kotak_cricket_team(text, text, text, jsonb) to anon;
grant execute on function public.register_kotak_cricket_team(text, text, text, jsonb) to authenticated;
