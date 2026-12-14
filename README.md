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
- Student dashboard, application tracker (Saved / Preparing / Applied / Interview / Accepted / Rejected), profile onboarding (skippable), and an Admin Verification workspace (create / edit / verify / publish / close — writes to Supabase for `profiles.role = 'admin'`, local demo fallback otherwise)
- Sign-in/register with Supabase Auth when connected (local demo fallback in `localStorage` when keys are missing)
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

Live public deployment (14 Dec 2026, Vercel Hobby free plan, $0): https://internship-compass-ochre.vercel.app — verified with Supabase data (33 organisations, 9 opportunities). Email sending is not active without a provider key/domain. The app workspace lives in Google AI Studio: https://aistudio.google.com/apps/d380e204-bb31-4cd2-a2d8-34a05af799a4

## Notes

- No secrets, API keys or passwords are in this repository. `.env.example` contains placeholders only.
- Signed-out/demo data is stored locally in the browser (`localStorage`); signed-in student data and admin writes sync to Supabase.

## Verified live state & data wiring (14 Dec 2026)

- **Catalog reads from Supabase:** `33` Ethiopian organisations and `9` opportunities (`3` open remote internships from AXUM SEC Technology PLC with `deadline = null` displaying `"Deadline not listed — check official page"`, plus `6` scholarships) are fetched from Supabase via the `anon` key under public-read RLS policies and merged cleanly with rich local details matched by title.
- **Signed-in student sync:** Profile/preferences (including followed organisation names), saved opportunities, tracker status/reminders/history, document checklists, saved searches, notification preferences, and in-app notifications sync to Supabase under own-row RLS policies. `Synced` is shown only when a write succeeds.
- **Signed-out local fallback:** Browsing requires no account; signed-out saves, follows, tracker, checklists, saved searches, notification preferences, local notifications, and local document checklists stay in `localStorage` without auto-uploading on sign-in. If Supabase is unreachable or keys are missing, the app falls back cleanly to local demo data.
- **Private Document Vault (`document-vault`):** Private Supabase Storage bucket (`public = false`, 10 MB limit, PDF/PNG/JPEG/WEBP/DOC/DOCX/TXT only) protected by own-user `auth.uid()` folder policies and `public.documents` RLS, accessed via short-lived 60-second signed URLs. Upload, list, download, and delete were verified live on 14 Dec 2026 using a temporary test user (deleted after verification). Signed-out mode stays local-only in `localStorage`.
- **In-app alerts & email readiness (`send-alerts`):** In-app deadline reminders (`7`, `3`, `1` days before real deadlines on saved/tracked listings) and saved-search matches are stored in `public.notifications` with `dedupe_key` deduplication (`supabase/notifications_alerts.sql`) and honour saved pause/category/opt-in preferences (local-only in `localStorage` when signed out). External **email sending is NOT active** — missing a configured email provider API key (e.g. `RESEND_API_KEY`) and verified sender domain/from address (`ALERT_FROM_EMAIL`); `supabase/functions/send-alerts/index.ts` is ready and safely no-ops returning `'email provider not configured'` (see [docs/EMAIL_ALERTS.md](docs/EMAIL_ALERTS.md)).
- **Discovery workflow (report-only):** `.github/workflows/discovery.yml` runs `node scripts/discovery.mjs` daily (plus manual `workflow_dispatch`) against verified official URLs already in this repository, respecting `robots.txt`, host rate limits, and timeouts, outputting `discovery-report.json` and `discovery-report.md` artifacts and a GitHub Job Summary. It **never auto-publishes**. The first manual GitHub Actions run succeeded on 14 Dec 2026 (**12 sources checked, 11 reachable, 1 unreachable**; see [docs/DISCOVERY.md](docs/DISCOVERY.md)).
- **Admin writes (`profiles.role = 'admin'`):** Signed-in admins can edit opportunity deadlines and statuses (with calendar date validation, explicit `NULL` confirmation, `public.change_history` audit entries, and backend refresh), approve/reject `public.review_queue` entries (incomplete rows approve only as **approved-for-manual-entry** and never auto-create live listings), and create/update/deactivate rows in `public.sources`. Every write checks both errors and affected rows; signed-in non-admin student writes fail via RLS (`0` rows / permission denied), and signed-out or non-admin sessions display an honest Demo/local mode notice (see [docs/BACKEND.md](docs/BACKEND.md)).
- **End-to-end checks passed (14 Dec 2026):** CV Builder profile pre-fill, opportunity eligibility checklist, notification preferences persistence, admin deadline edit + restore (DAAD PhD JKUAT restored to `21 December 2026 midnight CET`), non-admin RLS write rejection, private Document Vault upload/list/download/delete, and signed-out local fallback.

## Installable app (PWA) & "How to use" guide

- **Web App Manifest & Icons (`public/manifest.webmanifest`, `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, `public/apple-touch-icon.png`, `public/favicon.svg`):** Uses the Deep Forest (`#214C3A`) and Warm Cream (`#F7F5EF`) Compass mark, generated reproducibly with `node scripts/generate-pwa-icons.mjs`.
- **Service Worker (`public/sw.js`):** Registered in production top-level windows only (`window.top === window.self`), so preview iframes are unaffected. Uses network-first navigation with cached shell fallback offline, stale-while-revalidate for same-origin static assets, and keeps Supabase / cross-origin requests, `sw.js`, and `manifest.webmanifest` network-only.
- **Install button behaviour (`src/hooks/usePWAInstall.ts`):** Shown in the landing page hero CTA row and footer for desktop and mobile visitors. Uses `beforeinstallprompt` where supported and shows Safari/browser Home Screen instructions otherwise. Automatically hides once installed (`display-mode: standalone`, iOS `navigator.standalone`, `appinstalled`, and remembered in `localStorage`). *Note:* Hiding after a real phone home-screen installation can only be fully proven on a real mobile device.
- **8-step "How to use" guide (`src/components/HowToUseModal.tsx`):** Auto-opens once for first-time visitors on Home (with `Skip`, `Back`, `Next`, `Finish`, `X`, and `Escape` controls, remembered in `localStorage`), and can be reopened anytime from the Home hero or footer. Explicitly notes that alerts are currently **in-app only** (email sending is not active).
