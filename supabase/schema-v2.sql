-- ===========================================
-- Sasyavan schema v2 — role-based + approvals
-- Run this in Supabase SQL Editor (paste whole file, Run)
-- SAFE: uses IF EXISTS / IF NOT EXISTS where appropriate
-- WARNING: drops old farmers table (test data only)
-- ===========================================

-- 1. CLEAN OLD STATE
drop table if exists sahay_messages cascade;
drop table if exists mart_listings cascade;
drop table if exists khata_entries cascade;
drop table if exists farmers cascade;
drop table if exists farmer_details cascade;
drop table if exists mentor_details cascade;
drop table if exists worker_details cascade;
drop table if exists approval_requests cascade;
drop table if exists profiles cascade;

-- 2. PROFILES (unified across all roles)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text check (role in ('admin','mentor','farmer','worker')) not null,
  status text check (status in ('pending','active','rejected','suspended')) not null default 'pending',
  sv_code text unique,
  full_name text not null,
  phone text not null,
  state text,
  district text,
  village text,
  created_by uuid references profiles(id),
  approved_by uuid references profiles(id),
  approved_at timestamptz,
  reject_reason text,
  created_at timestamptz default now()
);

create index profiles_role_idx on profiles(role, status);
create index profiles_sv_code_idx on profiles(sv_code);
create index profiles_phone_idx on profiles(phone);
create index profiles_created_by_idx on profiles(created_by);

-- 3. MENTOR DETAILS
create table mentor_details (
  profile_id uuid primary key references profiles(id) on delete cascade,
  qualification text,
  expertise text[],
  experience_years int,
  panchayat text,
  aadhaar_last4 text,
  aadhaar_hash text,
  bio text
);

-- 4. FARMER DETAILS
create table farmer_details (
  profile_id uuid primary key references profiles(id) on delete cascade,
  mentor_id uuid references profiles(id),
  land_size_acres numeric,
  farming_mode text check (farming_mode in ('traditional','organic','modern')),
  main_crops text[],
  aadhaar_last4 text,
  aadhaar_hash text
);

-- 5. WORKER DETAILS (Shramik)
create table worker_details (
  profile_id uuid primary key references profiles(id) on delete cascade,
  mentor_id uuid references profiles(id),
  skills text[],
  experience_years int,
  is_mukadam boolean default false,
  crew_size int default 0,
  aadhaar_last4 text,
  aadhaar_hash text
);

-- 6. APPROVAL REQUESTS
create table approval_requests (
  id uuid primary key default gen_random_uuid(),
  target_profile_id uuid references profiles(id) on delete cascade not null,
  requested_by uuid references profiles(id),
  request_type text check (request_type in ('mentor_application','farmer_registration','worker_registration')) not null,
  status text check (status in ('pending','approved','rejected','escalated')) default 'pending',
  admin_notes text,
  decided_by uuid references profiles(id),
  decided_at timestamptz,
  created_at timestamptz default now()
);

create index approval_requests_status_idx on approval_requests(status, created_at);

-- 7. Re-create Khata, Mart, Sahay with new fk to profiles
create table khata_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id) on delete cascade,
  entry_type text check (entry_type in ('income','expense')) not null,
  category text not null,
  amount numeric not null check (amount > 0),
  note text,
  entry_date date not null default current_date,
  created_at timestamptz default now()
);
create index khata_entries_profile_date_idx on khata_entries(profile_id, entry_date);

create table mart_listings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id) on delete cascade,
  crop text not null,
  quantity_kg numeric not null check (quantity_kg > 0),
  price_per_kg numeric not null check (price_per_kg > 0),
  harvest_date date not null,
  status text check (status in ('available','reserved','sold','expired')) default 'available',
  buyer_name text,
  buyer_phone text,
  created_at timestamptz default now()
);
create index mart_listings_status_idx on mart_listings(status, created_at desc);
create index mart_listings_profile_idx on mart_listings(profile_id);

create table sahay_messages (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id) on delete cascade,
  role text check (role in ('user','assistant')) not null,
  content text not null,
  created_at timestamptz default now()
);
create index sahay_messages_profile_idx on sahay_messages(profile_id, created_at);

-- 8. RLS
alter table profiles enable row level security;
alter table mentor_details enable row level security;
alter table farmer_details enable row level security;
alter table worker_details enable row level security;
alter table approval_requests enable row level security;
alter table khata_entries enable row level security;
alter table mart_listings enable row level security;
alter table sahay_messages enable row level security;

-- Profiles policies
create policy profiles_read_own on profiles for select
  using (auth.uid() = id);

create policy profiles_read_by_admin on profiles for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'));

create policy profiles_read_own_farmers_by_mentor on profiles for select
  using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'mentor' and p.status = 'active')
    and (created_by = auth.uid() or id = auth.uid())
  );

create policy profiles_insert_self on profiles for insert
  with check (auth.uid() = id);

create policy profiles_update_own on profiles for update
  using (auth.uid() = id);

create policy profiles_update_by_admin on profiles for update
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'));

-- Mentor details policies
create policy mentor_details_read_own on mentor_details for select
  using (profile_id = auth.uid());
create policy mentor_details_admin_all on mentor_details for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'));
create policy mentor_details_insert_own on mentor_details for insert
  with check (profile_id = auth.uid());

-- Farmer details policies
create policy farmer_details_read_own on farmer_details for select
  using (profile_id = auth.uid());
create policy farmer_details_read_by_mentor on farmer_details for select
  using (mentor_id = auth.uid());
create policy farmer_details_admin_all on farmer_details for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'));
create policy farmer_details_update_by_mentor on farmer_details for update
  using (mentor_id = auth.uid());

-- Worker details same pattern
create policy worker_details_read_own on worker_details for select
  using (profile_id = auth.uid());
create policy worker_details_read_by_mentor on worker_details for select
  using (mentor_id = auth.uid());
create policy worker_details_admin_all on worker_details for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'));
create policy worker_details_public_for_farmers on worker_details for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'farmer' and p.status = 'active'));

-- Approval requests policies
create policy approval_requests_admin on approval_requests for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'));
create policy approval_requests_read_own on approval_requests for select
  using (target_profile_id = auth.uid() or requested_by = auth.uid());
create policy approval_requests_insert_self on approval_requests for insert
  with check (target_profile_id = auth.uid() or requested_by = auth.uid());

-- Khata / Mart / Sahay — same as before, scoped to profile_id
create policy khata_own on khata_entries for all
  using (profile_id = auth.uid());
create policy mart_listings_own_write on mart_listings for insert
  with check (profile_id = auth.uid());
create policy mart_listings_own_update on mart_listings for update
  using (profile_id = auth.uid());
create policy mart_listings_public_read on mart_listings for select
  using (status in ('available','reserved'));
create policy sahay_own on sahay_messages for all
  using (profile_id = auth.uid());

-- 9. ESCALATION FUNCTION — call via cron or on-demand
create or replace function escalate_stale_requests() returns void as $$
begin
  update approval_requests
  set status = 'escalated'
  where status = 'pending'
    and created_at < now() - interval '24 hours';
end;
$$ language plpgsql security definer;

-- Done.
