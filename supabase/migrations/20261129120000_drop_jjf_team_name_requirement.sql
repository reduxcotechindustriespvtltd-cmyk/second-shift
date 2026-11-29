-- Team Name was removed from the JJF registration form, so new registrations
-- no longer supply one. Relax the constraint rather than dropping the column:
-- existing rows keep the team names they were submitted with, and the change
-- is reversible. Drop the column once that history is no longer wanted.
alter table public.jjf_pickleball_registrations
  alter column team_name drop not null;
