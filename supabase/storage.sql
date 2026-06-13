-- Real-CMR support: store the uploaded scan and link it to its row.
-- Run once in Supabase → SQL Editor.

-- 1) Column to hold the public URL of the original uploaded document.
alter table public.cmr_documents
  add column if not exists document_url text;

-- 2) Public storage bucket that holds the uploaded CMR scans.
insert into storage.buckets (id, name, public)
values ('cmr-docs', 'cmr-docs', true)
on conflict (id) do nothing;

-- 3) Let the dashboard's publishable (anon) key upload scans; allow public read.
drop policy if exists "anon upload cmr-docs" on storage.objects;
create policy "anon upload cmr-docs"
  on storage.objects for insert to anon
  with check (bucket_id = 'cmr-docs');

drop policy if exists "public read cmr-docs" on storage.objects;
create policy "public read cmr-docs"
  on storage.objects for select
  using (bucket_id = 'cmr-docs');
