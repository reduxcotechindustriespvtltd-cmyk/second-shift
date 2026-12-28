-- Employee IDs are written without a space: KMBL339802, not "KMBL 339802".
-- The event was also renamed to the One SME League 2027, but the table and
-- function names keep the original slug so nothing downstream has to move.

-- Drop the format check before rewriting the rows, then put it back in its
-- new shape.
alter table public.kotak_cricket_players
  drop constraint if exists kotak_cricket_players_employee_id_check;

update public.kotak_cricket_players
  set employee_id = replace(employee_id, ' ', '')
  where employee_id like '% %';

alter table public.kotak_cricket_players
  add constraint kotak_cricket_players_employee_id_check
  check (employee_id ~ '^KMBL[0-9]{4,10}$');

-- Same function as before; only the employee-ID shape changes. Any stray space
-- is now stripped rather than rejected, so a pasted "KMBL 339802" still lands
-- in the one canonical form the unique index compares on.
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
