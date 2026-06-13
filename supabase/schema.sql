-- SeltyGo / Logi-Core — CMR validation store
-- Run this in the Supabase SQL editor (Dashboard → SQL → New query → Run).
-- This single table is the contract between the n8n pipeline (writes) and the
-- dashboard (reads).

create table if not exists public.cmr_documents (
  id            uuid primary key default gen_random_uuid(),
  cmr_id        text unique not null,
  carrier       text,
  status        text not null default 'pending',   -- pending | processing | blocked | validated | review
  priority      text,                               -- error | tertiary | outline | primary (optional UI hint)
  arrival_time  text,                               -- display string e.g. '08:14:22 CET'
  place         text,
  file_name     text,
  stamp         text default 'VALIDÉE',             -- VALIDÉE | BLOQUÉE
  sender         jsonb,                             -- { name, lines: [] }
  consignee      jsonb,                             -- { name, lines: [] }
  goods          jsonb,                             -- { marks, packages, nature, weightKg }
  anomalies      jsonb default '[]'::jsonb,         -- [ { title, body } ]
  comparison_rows jsonb default '[]'::jsonb,        -- [ { field, expected, extracted, mismatch } ]
  notes          text,
  created_at     timestamptz default now()
);

-- Read-only access for the dashboard's publishable (anon) key.
alter table public.cmr_documents enable row level security;

drop policy if exists "anon read cmr_documents" on public.cmr_documents;
create policy "anon read cmr_documents"
  on public.cmr_documents for select
  using (true);

-- ---------------------------------------------------------------------------
-- Seed data (mirrors the demo). Safe to re-run.
-- ---------------------------------------------------------------------------
insert into public.cmr_documents
  (cmr_id, carrier, status, priority, arrival_time, place, file_name, stamp, sender, consignee, goods, anomalies, comparison_rows, notes)
values
  (
    'CMR-DZ-9823', 'Transports El Djazaïr', 'blocked', 'error', '08:14:22 CET', 'Alger (DZ)',
    'CMR-DZ-9823.pdf', 'BLOQUÉE',
    '{"name":"SARL Mecanor Industrie","lines":["Zone Industrielle","Dély Brahim, Alger, Algérie"]}',
    '{"name":"Soditrans France SAS","lines":["112 Allée des Érables","93420 Villepinte, France"]}',
    '{"marks":"PLT-882","packages":"6 caisses","nature":"Équipements industriels","weightKg":"14 200"}',
    '[{"title":"CRITICAL MISMATCH","body":"Weight: 12.5 T expected vs 14.2 T found"}]',
    '[{"field":"Shipper","expected":"SARL Mecanor Industrie","extracted":"SARL Mecanor Industrie"},{"field":"Packages","expected":"6 caisses","extracted":"6 caisses"},{"field":"Weight","expected":"12 500 kg","extracted":"14 200 kg","mismatch":true},{"field":"Date","expected":"2026-06-10","extracted":"2026-06-10"}]',
    'Écart de poids confirmé avec le répartiteur. Réserve transporteur manquante.'
  ),
  (
    'CMR-FR-4412', 'Soditrans France', 'pending', 'tertiary', '08:16:05 CET', 'Villepinte (FR)',
    'CMR-FR-4412.pdf', 'VALIDÉE',
    '{"name":"Soditrans France SAS","lines":["112 Allée des Érables","93420 Villepinte, France"]}',
    '{"name":"Logistik GmbH","lines":["Hauptstrasse 42","10115 Berlin, Germany"]}',
    '{"marks":"PLT-114","packages":"12 palettes","nature":"Pièces automobiles","weightKg":"9 800"}',
    '[]',
    '[{"field":"Shipper","expected":"Soditrans France SAS","extracted":"Soditrans France SAS"},{"field":"Packages","expected":"12 palettes","extracted":"12 palettes"},{"field":"Weight","expected":"9 800 kg","extracted":"9 800 kg"},{"field":"Date","expected":"2026-06-12","extracted":"2026-06-12"}]',
    ''
  ),
  ('CMR-ES-1092', 'Logistics Express', 'blocked',    'error',    '08:18:40 CET', 'Madrid (ES)',  null, 'BLOQUÉE', null, null, null, '[]', '[]', null),
  ('CMR-IT-5561', 'Milano Freight',    'pending',    'tertiary', '08:21:10 CET', 'Milan (IT)',   null, 'VALIDÉE', null, null, null, '[]', '[]', null),
  ('CMR-9984-C3', 'Oceanic Transit Co.','processing','outline',  '08:19:41 CET', 'Marseille (FR)',null,'VALIDÉE', null, null, null, '[]', '[]', null),
  ('CMR-9985-D4', 'Swift Haulage',     'validated',  'primary',  '08:22:10 CET', 'Lyon (FR)',    null, 'VALIDÉE', null, null, null, '[]', '[]', null),
  ('CMR-9986-E5', 'Global Freightways','pending',    'tertiary', '08:25:33 CET', 'Tunis (TN)',   null, 'VALIDÉE', null, null, null, '[]', '[]', null),
  ('CMR-9987-F6', 'Apex Logistics',    'pending',    'outline',  '08:30:12 CET', 'Oran (DZ)',    null, 'VALIDÉE', null, null, null, '[]', '[]', null)
on conflict (cmr_id) do nothing;
