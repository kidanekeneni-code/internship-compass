# Internship Compass — Backend Setup Guide (Supabase)

**Current status:** Supabase project connected (free plan). Organisations and opportunities are read from Supabase and signed-in user data syncs to Supabase. Signed-out/demo fallback stays local in your browser. The app is not deployed yet.

---

## What is already prepared in this repository

- **`src/lib/supabaseClient.ts`** — Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from environment variables. If either is missing, it keeps `supabase` as `null` and leaves the app in Demo mode.
- **`src/lib/backendStatus.ts`** — Reports `"Backend connected"` when keys are configured, or `"Demo mode — backend not connected yet. Data is saved only in this browser."` when they are missing.
- **`src/lib/authService.ts`** — Uses real Supabase Auth (`signUp`, `signInWithPassword`, `signOut`, `getSession`) when configured, and falls back smoothly to local demo sign-in when in Demo mode.
- **`supabase/schema.sql`** — Creates the 11 PostgreSQL tables (`profiles`, `organisations`, `opportunities`, `saved_opportunities`, `applications`, `document_checklists`, `saved_searches`, `notifications`, `sources`, `review_queue`, `change_history`) and enables Row-Level Security (RLS) on every table.
- **`supabase/storage.sql`** — Creates the **private** `document-vault` Storage bucket (`public = false`, 10 MB limit, PDF/PNG/JPEG/WEBP/DOC/DOCX/TXT only), adds storage metadata columns (`storage_path`, `file_size`, `mime_type`) to `public.documents`, and enforces own-user RLS on both `public.documents` and `storage.objects` (`(storage.foldername(name))[1] = auth.uid()::text`).
- **`supabase/seed.sql`** — Seeds the 33 Ethiopian organisations to follow and the 9 real opportunities (3 open remote internships from AXUM SEC Technology PLC + 6 scholarships) without inventing any deadlines, funding amounts, pay, or unverified URLs.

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

4. **Copy your public project URL and `anon` key**
   - In the Supabase Dashboard, go to **Project Settings → API** (or **Data API** / **API Keys**).
   - Copy:
     - **Project URL** (looks like `https://abcdefghijklmno.supabase.co`)
     - **`anon` `public` key** (NOT the `service_role` key)

5. **Add the keys locally (never commit `.env.local` to Git)**
   - Create a file named `.env.local` in the project root (or set environment variables in your hosting environment) with:
     ```env
     VITE_SUPABASE_URL="https://your-project-id.supabase.co"
     VITE_SUPABASE_ANON_KEY="your-anon-public-key"
     ```
   - Restart the dev server (`npm run dev`).

6. **Verify the connection**
   - Open **Admin Verification (Demo)** or **Sources** in the footer, or open the **Sign in** page.
   - The status banner will change from `"Demo mode — backend not connected yet. Data is saved only in this browser."` to **`"Backend connected"`**.

---

## Security reminders

- **Never put the Supabase `service_role` secret key in the frontend or commit it to Git.** Anyone with `service_role` can bypass Row-Level Security and read or delete every user's data.
- **Keep `.env.local` out of Git.** Only `.env.example` (which contains placeholders) belongs in the repository.
- **The `anon` key is safe in the browser ONLY because Row-Level Security (RLS) is enabled on every table in `supabase/schema.sql`.** Signed-in students can only access their own `profiles`, `saved_opportunities`, `applications`, `document_checklists`, `saved_searches`, and `notifications`. Admin tables (`sources`, `review_queue`, and writing to `opportunities` / `organisations`) require a user whose `profiles.role` is `'admin'`.

---

## Next backend phases

1. Real database sync is done (see Data wiring below).
2. **Admin writes & role promotion (done — Part 5)** — When signed in as an account whose `public.profiles.role = 'admin'`, the Admin workspace (`Opportunities`, `Sources`, and `Review Queue`) writes directly to Supabase (`opportunities`, `change_history`, `sources`, `review_queue`) under RLS `public.is_admin()`. Every admin mutation checks both errors and affected rows and refreshes from Supabase after opportunity edits.
3. **Promoting an admin manually (project owner only)** — New sign-ups always default to `role = 'student'` and cannot self-promote under RLS (`profiles_insert_own` / `profiles_update_own_or_admin`). To grant admin access to your own account, run this in the Supabase Dashboard **SQL Editor**:
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'your-admin-email@example.com';
   ```
   Then sign out and sign back in (or reload) in the app so the session picks up `profiles.role = 'admin'`.
4. **Automated email dispatch (ready, inactive)** — `supabase/functions/send-alerts/index.ts` is prepared for scheduled email reminders and safely no-ops until `RESEND_API_KEY` and `ALERT_FROM_EMAIL` are set.
5. **Read-only discovery worker (ready)** — `.github/workflows/discovery.yml` runs `scripts/discovery.mjs` to check official public URLs and upload `discovery-report.json` / `discovery-report.md` artifacts without auto-publishing.


## Data wiring (connected)

- Reads from Supabase: when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set, the app fetches organisations and opportunities from Supabase on load (anon key, public read policies) and uses them across Home, Explore/Search, Scholarships, Internships, detail pages, feeds, comparison, calendar and Admin counts. Database rows hold core fields and are merged with the local rich details (eligibility, documents, application steps, change history) matched by title. Admin shows Backend connected plus the real fetched counts, for example Data source: Supabase (33 organisations, 9 opportunities).
- Syncs for signed-in users: profile/preferences (including followed organisation names) to profiles, saved opportunities to saved_opportunities, tracker status/reminder days/history to applications, document checklist ticks to document_checklists, saved searches to saved_searches, and notifications plus read state to notifications. Row Level Security own-row policies apply; opportunity references use the database UUIDs. On sign-in the user's rows are loaded and shown. Synced is only shown when a write actually succeeds; if a write fails the local copy is kept with a Saved on this device. Could not sync yet. message.
- Stays local: signed-out/demo use keeps working in localStorage (saves, follows, tracker, checklists, saved searches, notifications, preferences) and browsing needs no account. Signed-out data is not auto-uploaded on sign-in and is not deleted on sign-in/sign-out. If Supabase is unreachable or keys are missing, the app falls back to local demo data, Admin shows Demo mode and Data source: local demo data.
- **Document Vault file uploads (connected):** Signed-in users can upload files (PDF, PNG, JPEG, WEBP, DOC, DOCX, TXT up to 10 MB) to the **private** `document-vault` Storage bucket under `<userId>/<timestamp>-<filename>`, tracked in `public.documents` with own-user RLS. Files are never public and are opened or downloaded only via short-lived 60-second signed URLs (`createSignedUrl`). Signed-out users stay in an honest local-only checklist mode (`localStorage`) with no server uploads.
- **Admin writes (connected for `profiles.role = 'admin'`):**
  - **Opportunities:** Admins can edit deadline and status (with calendar date validation and explicit inline confirmation before clearing a deadline to `NULL`), recheck listings, and create verified opportunities (`public.opportunities` + `public.change_history`), then refresh from Supabase so the UI reflects persisted database state.
  - **Review Queue (`public.review_queue`):** Admins can approve or reject queued candidates. Approving an incomplete/unverified row sets `status = 'approved'` as **approved-for-manual-entry** and does **not** auto-create a live opportunity unless all 7 critical verified fields are present.
  - **Sources Registry (`public.sources`):** Admins can create, update, deactivate (`health = 'inactive'`), and record checks on official sources.
  - Signed-out users and signed-in `'student'` accounts see an honest **Demo/local mode** notice; any Supabase admin write attempted by a non-admin is rejected by RLS (`0` rows / permission denied) and surfaced as a failure. Never put the `service_role` key in the frontend or in Git; the `anon` key is safe only because Row Level Security is enabled on every table.
