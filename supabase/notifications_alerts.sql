-- Internship Compass — Notifications Alert Columns & Deduplication Migration
-- Run AFTER supabase/schema.sql in the Supabase SQL Editor.
-- Safe to re-run (idempotent).
--
-- Purpose:
--   - Adds type, dedupe_key, opportunity_id, saved_search_id, and emailed_at to public.notifications
--   - Enforces a unique (user_id, dedupe_key) index so re-running alert checks never creates repeats
--   - Keeps existing strict own-user RLS policies on public.notifications

alter table public.notifications
  add column if not exists type text not null default 'saved_search',
  add column if not exists dedupe_key text,
  add column if not exists opportunity_id uuid references public.opportunities(id) on delete set null,
  add column if not exists saved_search_id uuid references public.saved_searches(id) on delete set null,
  add column if not exists emailed_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'notifications_type_check'
      and conrelid = 'public.notifications'::regclass
  ) then
    alter table public.notifications
      add constraint notifications_type_check
      check (type in ('deadline_reminder', 'saved_search'));
  end if;
end $$;

create unique index if not exists notifications_user_dedupe_idx
  on public.notifications (user_id, dedupe_key)
  where dedupe_key is not null;

-- Index for pending email dispatch checks (only used once an email provider is configured)
create index if not exists notifications_pending_email_idx
  on public.notifications (user_id, created_at)
  where emailed_at is null;
