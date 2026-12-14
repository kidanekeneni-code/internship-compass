# Email Alert Readiness (`send-alerts`)

**Current status (verified 14 Dec 2026):** **In-app alerts are active; external email sending is NOT active ($0 — missing an email provider API key such as `RESEND_API_KEY` and a verified sender domain/from address; the Edge Function safely no-ops returning `'email provider not configured'`).**

---

## What is active now

1. **Alert generation from real data (`src/utils/alertEngine.ts`)**:
   - **Deadline reminders (7, 3, and 1 days):** Generated for saved or tracked opportunities that have a real confirmed deadline (`deadlineIso` is present and not closed). Listings without a confirmed deadline (such as the open AXUM SEC remote internships with `deadline = null`) never generate invented deadline alerts.
   - **Saved-search matches:** Generated when verified non-closed opportunities match a student's saved search filters.
   - **Deduplication (`dedupe_key`):** Every alert carries a deterministic `dedupe_key` (for example `dl:<oppId>:7d:<deadlineIso>` or `srch:<searchId>:opp:<oppId>`). Re-running alert evaluation never creates repeat rows.
   - **Preference enforcement (persisted & verified 14 Dec 2026):**
     - `pauseAll: true` stops all alert generation.
     - Per-type toggles (`deadlineRemindersEnabled`, `savedSearchAlertsEnabled`, `emailAlertsOptIn`) and category filters are respected.
     - Signed-in users store preferences in `profiles.preferences.notificationPreferences` and notifications in `public.notifications` under own-user RLS.
     - Signed-out users generate local-only notifications stored in `localStorage` and clearly labelled **Local**.

---

## Database migration (`supabase/notifications_alerts.sql`)

Run **`supabase/notifications_alerts.sql`** in the Supabase SQL Editor after `supabase/schema.sql`. It safely adds:

- `type` (`'deadline_reminder'` | `'saved_search'`)
- `dedupe_key` + unique index `(user_id, dedupe_key)`
- `opportunity_id`, `saved_search_id`
- `emailed_at` (`timestamptz`)

---

## Email dispatcher Edge Function (`supabase/functions/send-alerts/index.ts`)

`supabase/functions/send-alerts/index.ts` is prepared for future scheduled delivery, and behaves safely while inactive:

- Reads **`RESEND_API_KEY`** and **`ALERT_FROM_EMAIL`** strictly from Edge Function environment secrets (`Deno.env.get(...)`).
- When either secret is missing or empty (the current state):
  - Logs and returns **`"email provider not configured"`** (HTTP `200`).
  - Makes zero outbound email API requests.
  - Never sets `notifications.emailed_at`.

### Exact items missing before email sending can work

1. **Email provider API key** (`RESEND_API_KEY`) from an email provider account.
2. **Verified sender domain / from address** (`ALERT_FROM_EMAIL`, e.g. `alerts@yourdomain.org`).
3. **Cron bearer secret** (`ALERT_CRON_SECRET`) set in Supabase Edge Function secrets so scheduled/admin invocations are authenticated.

---

## How to enable email sending later (optional)

1. Verify a sender domain with your email provider and obtain an API key (`RESEND_API_KEY`).
2. Deploy `supabase/functions/send-alerts` and set Edge Function secrets (`RESEND_API_KEY`, `ALERT_FROM_EMAIL`, `ALERT_CRON_SECRET`) via `supabase secrets set` or the Supabase Dashboard — **never** put these keys in `.env.local` or Git.
3. Schedule a Supabase cron / HTTP trigger passing `Authorization: Bearer <ALERT_CRON_SECRET>`. Only users who have opted into email alerts (`emailAlertsOptIn: true` and `pauseAll: false`) will be emailed, and `emailed_at` is stamped only after provider confirmation.
