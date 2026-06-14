-- SeltyGo CMR dashboard — Realtime + security hardening.
-- Run AFTER schema.sql and storage.sql, in Supabase → SQL Editor. Safe to re-run.
--
-- What this does:
--   1. Enables Realtime on cmr_documents so the dashboard updates live when n8n
--      writes a validated row (powers the "Audit en cours" animation).
--   2. Re-asserts the least-privilege RLS posture for the public (anon) key that
--      ships inside the browser bundle.

-- ---------------------------------------------------------------------------
-- 1) REALTIME — add the table to the supabase_realtime publication (idempotent)
-- ---------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.cmr_documents;
exception
  when duplicate_object then null;   -- already published, nothing to do
  when undefined_object then        -- publication missing (self-hosted): create it
    create publication supabase_realtime for table public.cmr_documents;
end $$;

-- Realtime needs full row data on UPDATE/DELETE to match against the upload.
alter table public.cmr_documents replica identity full;

-- ---------------------------------------------------------------------------
-- 2) RLS — the anon key may ONLY read documents and upload scans. Nothing else.
-- ---------------------------------------------------------------------------
alter table public.cmr_documents enable row level security;

-- Read access for the dashboard. NOTE: `using (true)` makes every row readable
-- by anyone holding the publishable key (it is public, embedded in the bundle).
-- That is fine for this demo. For real client data, scope reads instead, e.g.
-- add an `org_id` column and use:  using (org_id = auth.jwt() ->> 'org_id')
drop policy if exists "anon read cmr_documents" on public.cmr_documents;
create policy "anon read cmr_documents"
  on public.cmr_documents for select
  using (true);

-- Defensive: the anon key must NEVER write the validation store directly —
-- only n8n (service-role) does. Drop any write policies that may have crept in.
drop policy if exists "anon insert cmr_documents" on public.cmr_documents;
drop policy if exists "anon update cmr_documents" on public.cmr_documents;
drop policy if exists "anon delete cmr_documents" on public.cmr_documents;

-- ---------------------------------------------------------------------------
-- 3) STORAGE — anon may upload scans + public read, but not overwrite/delete.
-- ---------------------------------------------------------------------------
-- Insert is required for the browser upload step. There is intentionally NO
-- update/delete policy, so uploaded scans are immutable to the anon key.
drop policy if exists "anon upload cmr-docs" on storage.objects;
create policy "anon upload cmr-docs"
  on storage.objects for insert to anon
  with check (bucket_id = 'cmr-docs');

drop policy if exists "public read cmr-docs" on storage.objects;
create policy "public read cmr-docs"
  on storage.objects for select
  using (bucket_id = 'cmr-docs');

-- Make sure no stray anon mutation policies remain on storage.
drop policy if exists "anon update cmr-docs" on storage.objects;
drop policy if exists "anon delete cmr-docs" on storage.objects;
