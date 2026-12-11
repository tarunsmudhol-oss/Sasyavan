-- Sasyavan schema v3: photos + extended farmer details
-- Run this in Supabase SQL editor on top of schema-v2.sql

-- 1. Add columns to farmer_details
alter table farmer_details
  add column if not exists photo_url text,
  add column if not exists field_photo_url text,
  add column if not exists govt_doc_url text,
  add column if not exists govt_doc_type text,  -- 'aadhaar' | 'voter_id' | 'ration' | 'other'
  add column if not exists govt_doc_last4 text,
  add column if not exists age int,
  add column if not exists gender text,         -- 'male' | 'female' | 'other' | 'prefer_not'
  add column if not exists address_line text;

-- 2. Same for workers (optional parity)
alter table worker_details
  add column if not exists photo_url text,
  add column if not exists govt_doc_url text,
  add column if not exists govt_doc_type text,
  add column if not exists govt_doc_last4 text,
  add column if not exists age int,
  add column if not exists gender text;

-- 3. Create private storage bucket for farmer photos + docs
insert into storage.buckets (id, name, public)
values ('farmer-docs', 'farmer-docs', false)
on conflict (id) do nothing;

-- 4. Storage policies — MVP level (authenticated users can upload & read)
--    Tighten later: scope SELECT to admin OR the farmer OR their mentor
drop policy if exists "auth can upload farmer-docs" on storage.objects;
create policy "auth can upload farmer-docs"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'farmer-docs');

drop policy if exists "auth can read farmer-docs" on storage.objects;
create policy "auth can read farmer-docs"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'farmer-docs');

drop policy if exists "auth can update farmer-docs" on storage.objects;
create policy "auth can update farmer-docs"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'farmer-docs');
