# Internship Compass

**Find your direction. Discover your next opportunity.**

Internship Compass is a student opportunity intelligence platform for Ethiopian university students. Discover real, verified internships and global scholarships, check eligibility, track applications, and apply through official links.

Built with React, TypeScript and Tailwind in Google AI Studio with Gemini.

## Who it is for

Ethiopian university students first, with opportunities from Ethiopia and around the world.

## Phase 1 features (working foundation)

- Home page with search, categories, latest discoveries, career exploration and trust/transparency information
- Explore / Search with filters (location, type, remote/hybrid/on-site, funding, experience, level, field, deadline, verification), sorting, removable filter chips and an empty state
- Opportunity detail pages with deadline, eligibility, funding, required documents, numbered application steps and official source links
- Scholarships and Internships filtered views
- Student dashboard, application tracker (Saved / Preparing / Applied / Interview / Accepted / Rejected), profile onboarding (skippable), and a demo local admin (create / edit / verify / publish / close)
- Sign-in/register with Supabase Auth when connected (local demo fallback in localStorage when keys are missing)
 - Browse without an account

Phase 2 adds the home hero and campus photos.
Phase 3 adds project docs (roadmap, design system, verified listings).
Phase 4-5-9 adds preference profiles, matching, feeds, scholarship comparison and skill gap analyser.
Phase 6-7-8 adds discovery sources, extraction review queue, freshness and change history, plus sharper HD photos.
Phase 10-11-12-13 adds application assistant, notifications and alerts, learning hub, CV builder, calendar and document vault.

## Real listings included (verified only — no invented deadlines or funding; re-checked 2026-12-14)

- AXUM SEC Technology PLC — Graphic Designer & Multimedia Creator (Remote internship, OPEN / Accepting Applications; deadline not listed — check official page; pay not stated — competitive / disclosed on request)
- AXUM SEC Technology PLC — Technical Content Writer / Cybersecurity Researcher (Remote internship, OPEN / Accepting Applications; deadline not listed — check official page; pay not stated — competitive / disclosed on request)
- AXUM SEC Technology PLC — Social Media Manager (Remote internship, OPEN / Accepting Applications; deadline not listed — check official page; pay not stated — competitive / disclosed on request)
- DAAD PhD Soil and Water Engineering, JKUAT Kenya — fully funded, deadline 21 December 2026 midnight CET (OPEN)
- Sciences Po Mastercard Foundation Scholars Program, Ethiopia Pathway, Master's 2027 — scholarship-request deadline 14 December 2026 (computed dynamically from current date)
- Chevening Scholarship 2027/28 — shown as CLOSED / historical (deadline was 6 October 2026)
- DAAD MSc Environmental Health, Jimma University, Sept 2027 intake — shown as CLOSED / historical (deadline was 12 November 2026)
- Mastercard Foundation Scholars Program, Addis Ababa University — no confirmed deadline, check official website (Verification pending)
- Mastercard Foundation Scholars Program, general partner universities — deadline varies by university (Verification pending)
- 33 Ethiopian organisations to follow, filterable by sector (Banking, Fintech, Technology, International/NGO, Manufacturing, Telecom, Aviation, Development), including AXUM SEC Technology PLC alongside Safaricom Ethiopia, Ethio Telecom, iCog Labs, Gebeya, Kifiya, Commercial Bank of Ethiopia, Ethiopian Airlines, GIZ Ethiopia, and 24 additional Ethiopian banks, fintechs, tech hubs, NGOs/UN agencies, and manufacturers

If a detail is not known, the app shows "Check official site" and marks verification pending.

## How to run locally

```bash
npm install
npm run dev
```

## Backend (connected)

- Supabase project connected (free plan). Organisations and opportunities are read from Supabase; signed-in user data syncs to Supabase. Signed-out/demo fallback stays local in `localStorage`.
- **Setup guide:** [docs/BACKEND.md](docs/BACKEND.md)
- **Email alert readiness guide:** [docs/EMAIL_ALERTS.md](docs/EMAIL_ALERTS.md)
- **Discovery workflow guide:** [docs/DISCOVERY.md](docs/DISCOVERY.md)
- **Database schema & RLS policies:** [supabase/schema.sql](supabase/schema.sql)
- **Notifications deduplication & alert columns:** [supabase/notifications_alerts.sql](supabase/notifications_alerts.sql)
- **Private Document Vault storage & `documents` RLS:** [supabase/storage.sql](supabase/storage.sql)
- **Seed data (33 organisations + 9 opportunities: 3 open internships + 6 scholarships):** [supabase/seed.sql](supabase/seed.sql)
- Sign-in/sign-up uses Supabase Auth when keys are set in `.env.local` (see `.env.example` placeholders); Admin and Auth show "Backend connected".

## Deployment status

NOT deployed. There is no live site yet. The app lives in Google AI Studio: https://aistudio.google.com/apps/d380e204-bb31-4cd2-a2d8-34a05af799a4

## Notes

- No secrets, API keys or passwords are in this repository. `.env.example` contains placeholders only.
- Signed-out/demo data is stored locally in the browser (`localStorage`); signed-in data syncs to Supabase.


## Data wiring

- Reads from Supabase: when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set, the app fetches organisations and opportunities from Supabase on load and uses them across Home, Explore/Search, Scholarships, Internships, detail pages, feeds, comparison, calendar and Admin counts. Database rows are merged with the local rich details (eligibility, documents, application steps, change history) matched by title, so no detail is lost. Admin shows the real fetched counts, for example Data source: Supabase (33 organisations, 9 opportunities).
- Syncs for signed-in users: profile/preferences (including followed organisation names), saved opportunities, tracker status/reminders/history, document checklists, saved searches and notifications are written to Supabase under Row Level Security own-row policies, and loaded again on sign-in. Synced is only shown when a write actually succeeds; if a write fails the local copy is kept with a Saved on this device. Could not sync yet. message.
- Stays local: signed-out/demo use keeps working in localStorage (saves, follows, tracker, checklists, saved searches, notifications, preferences). Signed-out data is not auto-uploaded on sign-in and is not deleted on sign-in/sign-out. If Supabase is unreachable or keys are missing, the app falls back to local demo data and Admin shows Demo mode with Data source: local demo data.
- **Document Vault private uploads:** Signed-in users can upload files (PDF, PNG, JPEG, WEBP, DOC, DOCX, TXT up to 10 MB) to the **private** `document-vault` Supabase Storage bucket (never public; protected by own-user `auth.uid()` folder policies and `public.documents` RLS, accessed only via short-lived 60-second signed links). Signed-out mode stays local-only in `localStorage`. Run `supabase/storage.sql` in the Supabase SQL Editor after `supabase/schema.sql`.
- **Alert generation & email readiness:** In-app deadline reminders (7, 3, and 1 days before real deadlines on saved/tracked listings) and saved-search matches are generated with `dedupe_key` deduplication (see `supabase/notifications_alerts.sql`), respecting pause and per-type preferences (or local-only in `localStorage` when signed out). `supabase/functions/send-alerts/index.ts` is prepared for future email dispatch and safely no-ops returning `'email provider not configured'` until `RESEND_API_KEY` and a verified `ALERT_FROM_EMAIL` are set (see [docs/EMAIL_ALERTS.md](docs/EMAIL_ALERTS.md)).
- **Discovery workflow (report-only):** `.github/workflows/discovery.yml` runs `node scripts/discovery.mjs` daily (and via manual `workflow_dispatch`) to check only verified public source URLs already in this repo, respecting `robots.txt`, rate limits, and timeouts, and uploading `discovery-report.json` and `discovery-report.md` artifacts for human review without auto-publishing or writing to `review_queue` (see [docs/DISCOVERY.md](docs/DISCOVERY.md)).
- **Admin writes (connected for `profiles.role = 'admin'`):** Signed-in admins (`profiles.role = 'admin'`, promoted manually by the project owner in SQL — see [docs/BACKEND.md](docs/BACKEND.md)) can edit opportunity deadlines/statuses (with date validation, explicit `NULL` confirmation, and backend refresh), approve/reject `public.review_queue` entries (incomplete items approve only for manual entry and never auto-create live listings), and create/update/deactivate rows in `public.sources`. Signed-out users and non-admin students see an honest Demo/local notice and non-admin database writes are rejected by RLS.
- Still left: connecting an email provider key + verified sender domain when ready for automated reminder dispatch.
