-- Section 6 (registration fees / payment) and Section 7 (Mahjong session, an
-- optional women-only value-addition activity) for the JJF registration form.

alter table public.jjf_pickleball_registrations
  -- Section 6 — tournament fee payment
  add column if not exists payment_method text
    check (payment_method in ('upi', 'cash')),
  add column if not exists payment_screenshot_path text,
  -- Section 7 — Mahjong session
  add column if not exists mahjong_interested boolean not null default false,
  add column if not exists mahjong_payment_method text
    check (mahjong_payment_method in ('upi', 'cash')),
  add column if not exists mahjong_payment_screenshot_path text,
  add column if not exists mahjong_cash_confirmed boolean not null default false,
  add column if not exists mahjong_declaration boolean not null default false;

create index if not exists jjf_pickleball_registrations_mahjong_idx
  on public.jjf_pickleball_registrations (mahjong_interested)
  where mahjong_interested;

-- ---------------------------------------------------------------------------
-- Private bucket for UPI payment screenshots.
-- Private, not public: these are payment records. Registrants upload straight
-- from the browser with the publishable key; only signed-in admins can read
-- them back, through short-lived signed URLs generated server-side.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'jjf-payments',
  'jjf-payments',
  false,
  5242880, -- 5 MB
  array['image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types,
      public = excluded.public;

drop policy if exists "anon can upload jjf payment screenshots" on storage.objects;
create policy "anon can upload jjf payment screenshots"
  on storage.objects
  for insert
  to anon
  with check (bucket_id = 'jjf-payments');

drop policy if exists "authenticated can read jjf payment screenshots" on storage.objects;
create policy "authenticated can read jjf payment screenshots"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'jjf-payments');

drop policy if exists "authenticated can delete jjf payment screenshots" on storage.objects;
create policy "authenticated can delete jjf payment screenshots"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'jjf-payments');
