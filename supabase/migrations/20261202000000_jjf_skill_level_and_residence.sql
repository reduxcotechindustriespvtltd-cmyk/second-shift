-- Reworked JJF registration questions:
--   * age brackets are now 14-35 / 35+ (were below_30 / above_30)
--   * playing category (singles/doubles) replaced by skill level
--   * doubles partner details dropped
--   * new question: area of residence
--
-- Existing rows keep their old values. The age check is widened to accept both
-- the new and the legacy values rather than rewriting history, and the form
-- only ever offers the new ones. Drop the legacy values from the check (and the
-- now-unused columns) once those rows no longer matter.

alter table public.jjf_pickleball_registrations
  add column if not exists skill_level text
    check (skill_level in ('beginner', 'intermediate', 'pro')),
  add column if not exists residence_area text
    check (residence_area in (
      'malviya_nagar', 'shyam_nagar', 'vidyadhar_nagar', 'raja_park'
    ));

-- Playing category and partner details are no longer collected.
alter table public.jjf_pickleball_registrations
  alter column playing_category drop not null;

-- Widen the age check to cover the new brackets alongside the legacy ones.
alter table public.jjf_pickleball_registrations
  drop constraint if exists jjf_pickleball_registrations_age_category_check;

alter table public.jjf_pickleball_registrations
  add constraint jjf_pickleball_registrations_age_category_check
  check (age_category in (
    'age_14_35', 'age_35_plus',  -- current
    'below_30', 'above_30'       -- legacy, kept so old rows stay valid
  ));

create index if not exists jjf_pickleball_registrations_skill_level_idx
  on public.jjf_pickleball_registrations (skill_level);

create index if not exists jjf_pickleball_registrations_residence_idx
  on public.jjf_pickleball_registrations (residence_area);
