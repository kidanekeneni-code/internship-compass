-- Internship Compass — Private Document Vault Storage & Documents Table RLS
-- Run AFTER supabase/schema.sql in the Supabase SQL Editor.
-- Safe to re-run (idempotent).
--
-- Security design:
--   - Bucket "document-vault" is PRIVATE (public = false). Never set public = true.
--   - Max file size: 10 MB (10,485,760 bytes).
--   - Allowed MIME types: PDF, PNG, JPEG, WEBP, DOC, DOCX, TXT.
--   - Storage objects are confined to <auth.uid()>/<timestamp>-<filename>.
--   - Both storage.objects and public.documents enforce strict own-user RLS.

-- 1. Create or update the private "document-vault" bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'document-vault',
  'document-vault',
  false,
  10485760,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
on conflict (id) do update
set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 2. Ensure public.documents table exists and has required storage metadata columns
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  status text not null default 'Ready' check (status in ('Ready', 'In progress', 'Not started')),
  storage_path text,
  file_size bigint,
  mime_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.documents
  add column if not exists name text,
  add column if not exists status text not null default 'Ready',
  add column if not exists storage_path text,
  add column if not exists file_size bigint,
  add column if not exists mime_type text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- 3. Enable Row-Level Security on public.documents with own-user policies
alter table public.documents enable row level security;

drop policy if exists "documents_own_all" on public.documents;
drop policy if exists "documents_own_select" on public.documents;
drop policy if exists "documents_own_insert" on public.documents;
drop policy if exists "documents_own_update" on public.documents;
drop policy if exists "documents_own_delete" on public.documents;

create policy "documents_own_select"
  on public.documents for select
  to authenticated
  using (auth.uid() = user_id);

create policy "documents_own_insert"
  on public.documents for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "documents_own_update"
  on public.documents for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "documents_own_delete"
  on public.documents for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4. storage.objects own-user RLS policies for bucket "document-vault"
--    First folder segment must equal auth.uid()::text (e.g. "<uid>/1700000000-cv.pdf")
drop policy if exists "document_vault_select_own" on storage.objects;
create policy "document_vault_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'document-vault'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "document_vault_insert_own" on storage.objects;
create policy "document_vault_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'document-vault'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "document_vault_update_own" on storage.objects;
create policy "document_vault_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'document-vault'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'document-vault'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "document_vault_delete_own" on storage.objects;
create policy "document_vault_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'document-vault'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
