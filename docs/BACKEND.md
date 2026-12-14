# Internship Compass — Backend Setup Guide (Supabase)

**Current status (verified 14 Dec 2026):** Supabase free-tier project connected (`33` organisations, `9` opportunities). Public reads, signed-in student sync, private `document-vault` file uploads, in-app alert generation, report-only discovery, and admin writes (`profiles.role = 'admin'`) are wired and verified. **NOT deployed yet ($0).** External email sending is **not active** (missing email provider API key + verified sender domain/from address).

---

## What is already prepared in this repository

- **`src/lib/supabaseClient.ts`** — Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from environment variables. If either is missing, it keeps `supabase` as `null` and leaves the app in Demo mode.
- **`src/lib/backendStatus.ts`** — Reports `"Backend connected"` when keys are configured, or `"Demo mode — backend not connected yet. Data is saved only in this browser."` when they are missing.
- **`src/lib/authService.ts`** — Uses real Supabase Auth (`signUp`, `signInWithPassword`, `signOut`, `getSession`) when configured, and falls back smoothly to local demo sign-in when in Demo mode.
- **`supabase/schema.sql`** — Creates the 11 core PostgreSQL tables (`profiles`, `organisations`, `opportunities`, `saved_opportunities`, `applications`, `document_checklists`, `saved_searches`, `notifications`, `sources`, `review_queue`, `change_history`) and enables Row-Level Security (RLS) on every table.
- **`supabase/notifications_alerts.sql`** — Idempotent migration adding alert type, `dedupe_key` + unique `(user_id, dedupe_key)` index, `opportunity_id`, `saved_search_id`, and `emailed_at` to `public.notifications`.
- **`supabase/storage.sql`** — Creates the **private** `document-vault` Storage bucket (`public = false`, 10 MB limit, PDF/PNG/JPEG/WEBP/DOC/DOCX/TXT only), adds storage metadata columns (`storage_path`, `file_size`, `mime_type`) to `public.documents`, and enforces own-user RLS on both `public.documents` and `storage.objects` (`(storage.foldername(name))[1] = auth.uid()::text`).
- **`supabase/seed.sql`** — Seeds the 33 Ethiopian organisations to follow and the 9 real opportunities (3 open remote internships from AXUM SEC Technology PLC with `deadline = null` + 6 scholarships) without inventing any deadlines, funding amounts, pay, or unverified URLs.

---

## How to connect a free Supabase project (reference)

1. **Create a free Supabase project**
   - Sign in at [supabase.com](https://supabase.com/) and create a new project on the free tier.
   - Choose a nearby region and a strong database password (keep that password private).

2. **Run the database schema**
   - Open your project in the Supabase Dashboard and go to **SQL Editor**.
   - Paste the full contents of **`supabase/schema.sql`** and click **Run**.
   - Confirm there are no errors. This creates all 11 tables and enables Row-Level Security.

3. **Set up private Document Vault storage**
   - In the **SQL Editor**, open a new query.
   - Paste the full contents of **`supabase/storage.sql`** and click **Run** (safe to re-run — idempotent).
   - Confirm in **Storage** that the bucket **`document-vault`** exists and is marked **Private** (never public), with a 10 MB limit and allowed MIME types (PDF, PNG, JPEG, WEBP, DOC, DOCX, TXT).

4. **Seed / refresh the initial data**
   - In the **SQL Editor**, open a new query.
   - Paste the full contents of **`supabase/seed.sql`** and click **Run** (safe to re-run — uses `ON CONFLICT DO NOTHING` to add new rows like AXUM SEC Technology PLC and the 3 open internships).
   - Check **Table Editor** to confirm `organisations` has 33 rows and `opportunities` has 9 rows (3 open internships + 6 scholarships). If updating an existing database, also update `last_verified_at = '2026-12-14T00:00:00Z'` on the 4 verified scholarship rows.

5. **Copy your public project URL and `anon` key**
   - In the Supabase Dashboard, go to **Project Settings → API** (or **Data API** / **API Keys**).
   - Copy:
     - **Project URL** (looks like `https://abcdefghijklmno.supabase.co`)
     - **`anon` `public` key** (NOT the `service_role` key)

6. **Add the keys locally (never commit `.env.local` to Git)**
   - Create a file named `.env.local` in the project root (or set environment variables in your hosting environment) with:
     ```env
     VITE_SUPABASE_URL="https://your-project-id.supabase.co"
     VITE_SUPABASE_ANON_KEY="your-anon-public-key"
     ```
   - Restart the dev server (`npm run dev`).

7. **Verify the connection**
   - Open **Admin Verification** or **Sources** in the footer, or open the **Sign in** page.
   - The status banner will change from `"Demo mode — backend not connected yet. Data is saved only in this browser."` to **`"Backend connected"`**.

---

## Security reminders

- **Never put the Supabase `service_role` secret key in the frontend or commit it to Git.** Anyone with `service_role` can bypass Row-Level Security and read or delete every user's data.
- **Keep `.env.local` out of Git.** Only `.env.example` (which contains placeholders) belongs in the repository.
- **The `anon` key is safe in the browser ONLY because Row-Level Security (RLS) is enabled on every table in `supabase/schema.sql`.** Signed-in students can only access their own `profiles`, `saved_opportunities`, `applications`, `document_checklists`, `saved_searches`, and `notifications`. Admin tables (`sources`, `review_queue`, and writing to `opportunities` / `organisations`) require a user whose `profiles.role` is `'admin'`.

---

## Promoting an admin manually (project owner only)

New sign-ups always default to `role = 'student'` and cannot self-promote under RLS (`profiles_insert_own` / `profiles_update_own_or_admin`). To grant admin access to your own account, run this in the Supabase Dashboard **SQL Editor**:

```sql
update public.profiles
set role = 'admin'
where email = 'your-admin-email@example.com';
```

Then sign out and sign back in (or reload) in the app so the session picks up `profiles.role = 'admin'`.

---

## Verified live state & data wiring (14 Dec 2026)

- **Catalog reads (`public.organisations`, `public.opportunities`):** Supabase holds **33 organisations** and **9 opportunities** (3 open remote AXUM SEC Technology PLC internships with `deadline = null` + 6 scholarships). Database rows are fetched on load with the `anon` key and merged with rich local details matched by title; `Admin` shows real fetched counts (`Data source: Supabase (33 organisations, 9 opportunities)`).
- **Signed-in student sync:** Profile/preferences (including followed organisation names) sync to `profiles`, saved opportunities to `saved_opportunities`, tracker status/reminder days/history to `applications`, document checklist ticks to `document_checklists`, saved searches to `saved_searches`, notification preferences to `profiles.preferences.notificationPreferences`, and in-app notifications + read state to `notifications` under own-row RLS. `Synced` is only shown when a write actually succeeds.
- **Signed-out / Demo local fallback:** Signed-out/demo use keeps working in `localStorage` (saves, follows, tracker, checklists, saved searches, notifications, preferences, local document checklists) and browsing needs no account. Signed-out data is not auto-uploaded on sign-in and is not deleted on sign-in/sign-out. If Supabase is unreachable or keys are missing, the app falls back to local demo data.
- **Private Document Vault uploads (`document-vault`):** Signed-in users can upload files (PDF, PNG, JPEG, WEBP, DOC, DOCX, TXT up to 10 MB) to the **private** `document-vault` Storage bucket (`public = false`) under `<userId>/<timestamp>-<filename>`, tracked in `public.documents` with own-user RLS (`(storage.foldername(name))[1] = auth.uid()::text`). Files are opened/downloaded only via short-lived 60-second signed URLs (`createSignedUrl`). Upload, list, download, and delete were tested live on 14 Dec 2026 with a temporary test user (deleted afterwards). Signed-out mode stays local-only in `localStorage`.
- **In-app alerts & inactive email sending (`send-alerts`):** In-app deadline reminders (`7`, `3`, and `1` days before real deadlines) and saved-search alerts are stored in `public.notifications` with `dedupe_key` deduplication, honouring pause and per-type preferences. External **email sending is NOT active** — missing a configured email provider API key (e.g. `RESEND_API_KEY`) and verified sender domain/from address (`ALERT_FROM_EMAIL`); `supabase/functions/send-alerts/index.ts` is ready and safely no-ops returning `'email provider not configured'` (see [docs/EMAIL_ALERTS.md](EMAIL_ALERTS.md)).
- **Discovery workflow (report-only):** `.github/workflows/discovery.yml` + `scripts/discovery.mjs` check public official source URLs daily and via manual `workflow_dispatch`, outputting report-only `discovery-report.json` / `discovery-report.md` artifacts and a Job Summary without auto-publishing. First manual run succeeded on 14 Dec 2026 (**12 sources checked, 11 reachable, 1 unreachable**; see [docs/DISCOVERY.md](DISCOVERY.md)).
- **Admin writes (connected for `profiles.role = 'admin'`):**
  - **Opportunities:** Edit deadline and status (with date validation, explicit confirmation before clearing deadline to `NULL`, and `public.change_history`), recheck listings, and create verified listings, then refresh from Supabase so the UI reflects persisted database state (deadline edit + restore verified on DAAD PhD JKUAT, `21 Dec 2026 midnight CET`).
  - **Review Queue (`public.review_queue`):** Approve or reject queued candidates; incomplete/unverified rows approve only as **approved-for-manual-entry** and never auto-create live listings.
  - **Sources Registry (`public.sources`):** Create, update, deactivate (`health = 'inactive'`), and record manual checks.
  - **Non-admin / signed-out behaviour:** Every admin mutation checks errors and affected rows; signed-in student writes fail cleanly via RLS (`0` rows / permission denied), and signed-out or non-admin accounts display an honest Demo/local notice.
- **Additional end-to-end checks passed (14 Dec 2026):** CV Builder pre-fill, opportunity eligibility checklist, notification preferences persistence, and signed-out local fallback. Never put `service_role` in the frontend or Git.
