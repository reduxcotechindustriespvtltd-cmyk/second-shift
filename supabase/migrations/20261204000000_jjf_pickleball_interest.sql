-- Mahjong-only registrations: the form now asks up front whether someone wants
-- to play in the pickleball tournament, and hides every tournament question
-- (age bracket, skill level, declaration, entry fee) when they say no.
--
-- Rows written before this change were all tournament entries, so the new
-- column defaults to true and backfills correctly on its own.
alter table public.jjf_pickleball_registrations
  add column if not exists pickleball_interested boolean not null default true;

-- Age and skill are tournament-only answers now, so they can be absent.
alter table public.jjf_pickleball_registrations
  alter column age_category drop not null;

create index if not exists jjf_pickleball_registrations_pickleball_idx
  on public.jjf_pickleball_registrations (pickleball_interested);

-- A registration has to be for something: the tournament, Mahjong, or both.
alter table public.jjf_pickleball_registrations
  drop constraint if exists jjf_pickleball_registrations_activity_check;

alter table public.jjf_pickleball_registrations
  add constraint jjf_pickleball_registrations_activity_check
  check (pickleball_interested or mahjong_interested);
