# Internship Compass — Backend Setup Guide (Supabase)

> **Current status:** No Supabase project has been created or connected yet. By default, Internship Compass runs in **Demo mode** and stores data only in your browser (`localStorage`). Everything in the app works without a backend until you decide to connect one.

---

## What is already prepared in this repository

- **`src/lib/supabaseClient.ts`** — Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from environment variables. If either is missing, it keeps `supabase` as `null` and leaves the app in Demo mode.
- **`src/lib/backendStatus.ts`** — Reports `"Backend connected"` when keys are configured, or `"Demo mode — backend not connected yet. Data is saved only in this browser."` when they are missing.
- **`src/lib/authService.ts`** — Uses real Supabase Auth (`signUp`, `signInWithPassword`, `signOut`, `getSession`) when configured, and falls back smoothly to local demo sign-in when in Demo mode.
- **`supabase/schema.sql`** — Creates the 11 PostgreSQL tables (`profiles`, `organisations`, `opportunities`, `saved_opportunities`, `applications`, `document_checklists`, `saved_searches`, `notifications`, `sources`, `review_queue`, `change_history`) and enables Row-Level Security (RLS) on every table.
- **`supabase/seed.sql`** — Seeds the 32 Ethiopian organisations to follow and the 6 real scholarship listings without inventing any deadlines, funding amounts, or unverified URLs.

---

## How to connect a free Supabase project (when you are ready)

1. **Create a free Supabase project**
   - Sign in at [supabase.com](https://supabase.com/) and create a new project on the free tier.
   - Choose a nearby region and a strong database password (keep that password private).

2. **Run the database schema**
   - Open your project in the Supabase Dashboard and go to **SQL Editor**.
   - Paste the full contents of **`supabase/schema.sql`** and click **Run**.
   - Confirm there are no errors. This creates all 11 tables and enables Row-Level Security.

3. **Seed the initial data**
   - In the **SQL Editor**, open a new query.
   - Paste the full contents of **`supabase/seed.sql`** and click **Run**.
   - Check **Table Editor** to confirm `organisations` has 32 rows and `opportunities` has 6 rows.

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

## Next backend phases (planned after connecting)

1. **Real database sync for Tracker, Saved Opportunities, Profile & Saved Searches** — Read and write the signed-in student's saved state directly to Supabase tables with local fallback when logged out.
2. **Admin publishing & role promotion** — Grant `'admin'` role via SQL (`update public.profiles set role = 'admin' where email = 'you@example.com';`) and sync Admin changes directly to `opportunities` and `change_history`.
3. **Scheduled discovery worker & email reminders** — Run a server-side scheduled Edge Function / cron job using `sources` monitoring frequencies (`low — daily` for organisations, higher frequency for scholarship portals) and send opt-in deadline emails.


## Data wiring (connected)

- Reads from Supabase: when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set, the app fetches organisations and opportunities from Supabase on load (anon key, public read policies) and uses them across Home, Explore/Search, Scholarships, Internships, detail pages, feeds, comparison, calendar and Admin counts. Database rows hold core fields and are merged with the local rich details (eligibility, documents, application steps, change history) matched by title. Admin shows Backend connected plus the real fetched counts, for example Data source: Supabase (32 organisations, 6 opportunities).
- Syncs for signed-in users: profile/preferences (including followed organisation names) to profiles, saved opportunities to saved_opportunities, tracker status/reminder days/history to applications, document checklist ticks to document_checklists, saved searches to saved_searches, and notifications plus read state to notifications. Row Level Security own-row policies apply; opportunity references use the database UUIDs. On sign-in the user's rows are loaded and shown. Synced is only shown when a write actually succeeds; if a write fails the local copy is kept with a Saved on this device. Could not sync yet. message.
- Stays local: signed-out/demo use keeps working in localStorage (saves, follows, tracker, checklists, saved searches, notifications, preferences) and browsing needs no account. Signed-out data is not auto-uploaded on sign-in and is not deleted on sign-in/sign-out. If Supabase is unreachable or keys are missing, the app falls back to local demo data, Admin shows Demo mode and Data source: local demo data.
- Still left: email alerts, the discovery worker, and file uploads. Never put the service_role key in the frontend or in Git; the anon key is safe only because Row Level Security is on.
