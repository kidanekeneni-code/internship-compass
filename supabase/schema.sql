-- Internship Compass — Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Safe to re-run (idempotent). Run this BEFORE supabase/seed.sql in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. User Profiles (linked 1:1 to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'student' check (role in ('student', 'admin')),
  university text,
  department text,
  study_level text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Automatically create a default student profile row on new auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, university)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'university', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Security-definer helper for RLS admin checks without recursive profiles queries
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- 2. Ethiopian Organisations to Follow
create table if not exists public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sector text not null,
  location text not null,
  official_url text,
  created_at timestamptz not null default now()
);

-- 3. Verified Opportunities (Scholarships & Internships)
create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  organisation_id uuid references public.organisations(id) on delete set null,
  type text not null check (type in ('internship', 'scholarship')),
  status text not null check (status in ('open', 'closed', 'verification_pending')),
  deadline timestamptz,
  funding text,
  eligibility text,
  official_url text,
  source_url text,
  published_at timestamptz,
  discovered_at timestamptz not null default now(),
  last_verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 4. Saved Opportunities (per-user bookmarks)
create table if not exists public.saved_opportunities (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);

-- 5. Application Tracker Entries (per-user)
create table if not exists public.applications (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  status text not null default 'Saved' check (
    status in ('Saved', 'Preparing', 'Applied', 'Interview', 'Accepted', 'Rejected')
  ),
  reminder_days integer check (reminder_days is null or reminder_days in (1, 3, 7)),
  history jsonb not null default '[]'::jsonb,
  primary key (user_id, opportunity_id)
);

-- 6. Document Checklists (per-user per-opportunity)
create table if not exists public.document_checklists (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  documents jsonb not null default '{}'::jsonb,
  primary key (user_id, opportunity_id)
);

-- 7. Saved Searches (per-user)
create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  query text not null default '',
  filters jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 8. In-App Notifications (per-user)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. Official Source Registry (Phase 6)
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  organisation text not null,
  reliability text not null check (reliability in ('A', 'B', 'C', 'D')),
  official_url text,
  frequency text not null,
  last_checked_at timestamptz,
  health text not null default 'not_checked'
);

-- 10. Extraction Review Queue (Phase 7)
create table if not exists public.review_queue (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources(id) on delete cascade,
  extracted jsonb not null default '{}'::jsonb,
  confidence text not null,
  status text not null default 'ready_for_review' check (
    status in ('ready_for_review', 'approved', 'rejected')
  )
);

-- 11. Opportunity Change History / Audit Trail (Phase 8)
create table if not exists public.change_history (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  change text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Enable Row-Level Security on EVERY table
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.organisations enable row level security;
alter table public.opportunities enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.applications enable row level security;
alter table public.document_checklists enable row level security;
alter table public.saved_searches enable row level security;
alter table public.notifications enable row level security;
alter table public.sources enable row level security;
alter table public.review_queue enable row level security;
alter table public.change_history enable row level security;

-- ============================================================================
-- RLS Policies
-- ============================================================================

-- profiles: users manage only their own row; cannot self-promote to admin
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'student');

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    (auth.uid() = id and role = 'student')
    or public.is_admin()
  );

drop policy if exists "profiles_delete_own_or_admin" on public.profiles;
create policy "profiles_delete_own_or_admin"
  on public.profiles for delete
  using (auth.uid() = id or public.is_admin());

-- organisations: public read; admin write
drop policy if exists "organisations_public_read" on public.organisations;
create policy "organisations_public_read"
  on public.organisations for select
  using (true);

drop policy if exists "organisations_admin_write" on public.organisations;
create policy "organisations_admin_write"
  on public.organisations for all
  using (public.is_admin())
  with check (public.is_admin());

-- opportunities: anyone can read open/closed/verification_pending listings; admins manage all
-- (verification_pending is included so unconfirmed annual cycles appear with their badge)
drop policy if exists "opportunities_public_read" on public.opportunities;
create policy "opportunities_public_read"
  on public.opportunities for select
  using (status in ('open', 'closed', 'verification_pending'));

drop policy if exists "opportunities_admin_all" on public.opportunities;
create policy "opportunities_admin_all"
  on public.opportunities for all
  using (public.is_admin())
  with check (public.is_admin());

-- saved_opportunities: strictly own rows
drop policy if exists "saved_opportunities_own_all" on public.saved_opportunities;
create policy "saved_opportunities_own_all"
  on public.saved_opportunities for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- applications: strictly own rows
drop policy if exists "applications_own_all" on public.applications;
create policy "applications_own_all"
  on public.applications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- document_checklists: strictly own rows
drop policy if exists "document_checklists_own_all" on public.document_checklists;
create policy "document_checklists_own_all"
  on public.document_checklists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- saved_searches: strictly own rows
drop policy if exists "saved_searches_own_all" on public.saved_searches;
create policy "saved_searches_own_all"
  on public.saved_searches for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- notifications: strictly own rows
drop policy if exists "notifications_own_all" on public.notifications;
create policy "notifications_own_all"
  on public.notifications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- sources: admins only
drop policy if exists "sources_admin_all" on public.sources;
create policy "sources_admin_all"
  on public.sources for all
  using (public.is_admin())
  with check (public.is_admin());

-- review_queue: admins only
drop policy if exists "review_queue_admin_all" on public.review_queue;
create policy "review_queue_admin_all"
  on public.review_queue for all
  using (public.is_admin())
  with check (public.is_admin());

-- change_history: publicly readable for visible opportunities (shown on detail pages); admin write
drop policy if exists "change_history_public_read" on public.change_history;
create policy "change_history_public_read"
  on public.change_history for select
  using (
    exists (
      select 1
      from public.opportunities o
      where o.id = change_history.opportunity_id
        and o.status in ('open', 'closed', 'verification_pending')
    )
    or public.is_admin()
  );

drop policy if exists "change_history_admin_write" on public.change_history;
create policy "change_history_admin_write"
  on public.change_history for all
  using (public.is_admin())
  with check (public.is_admin());
