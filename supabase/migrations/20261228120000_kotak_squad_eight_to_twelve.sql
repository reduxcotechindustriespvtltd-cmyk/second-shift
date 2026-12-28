-- Squads are 8 + 4: minimum 8 players, maximum 12 (was 7 and 11).

-- Slot numbers now run to 12. Every existing row is within the new range, so
-- this one can be validated normally.
alter table public.kotak_cricket_players
  drop constraint if exists kotak_cricket_players_player_no_check;

alter table public.kotak_cricket_players
  add constraint kotak_cricket_players_player_no_check
  check (player_no between 1 and 12);

-- Teams registered under the old 7-player minimum would fail the new range, so
-- this is added NOT VALID: it governs every future write without retroactively
-- invalidating squads that were legal when they were entered.
alter table public.kotak_cricket_registrations
  drop constraint if exists kotak_cricket_registrations_squad_size_check;

alter table public.kotak_cricket_registrations
  add constraint kotak_cricket_registrations_squad_size_check
  check (squad_size between 8 and 12) not valid;

-- Same function; only the accepted squad size changes.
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

  if v_squad_size < 8 or v_squad_size > 12 then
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
    v_employee_id := upper(replace(coalesce(v_player ->> 'employeeId', ''), ' ', ''));

    if v_name = '' or v_employee_id !~ '^KMBL[0-9]{4,10}$' then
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
