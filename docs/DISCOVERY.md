# Public Source Discovery Workflow (Report-Only)

**Status (verified 14 Dec 2026):** Active as a free (`$0`), **report-only** GitHub Actions workflow. **Never auto-publishes** to live `opportunities`. First manual GitHub Actions run succeeded on 14 Dec 2026 (**12 sources checked, 11 reachable, 1 unreachable**).

---

## Schedule & manual runs

- **Automated schedule:** Runs daily at **06:00 UTC** via `.github/workflows/discovery.yml` (`cron: '0 6 * * *'`).
- **Manual run in GitHub:** Open **Actions → Public Source Discovery Check → Run workflow** (`workflow_dispatch`).
- **Manual run locally:**
  ```bash
  node scripts/discovery.mjs
  ```
  This generates `discovery-report.json` and `discovery-report.md` locally (both files are listed in `.gitignore` so local test reports are not committed).
- **Zero required secrets:** The workflow uses `permissions: contents: read`, a 10-minute timeout, and concurrency cancellation. It runs cleanly with no GitHub secrets. If repository variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set, it optionally performs a read-only `anon` fetch to include any newly added public source URLs; otherwise it reads directly from the verified repository files.

---

## Report-only / review-queue flow

1. `scripts/discovery.mjs` extracts **only** the public official URLs already present in `src/data/adminWorkflowData.ts` (`INITIAL_SOURCE_REGISTRY`) and `src/data/opportunities.ts` (`INITIAL_OPPORTUNITIES`), plus optional public read-only Supabase URLs when configured. It never guesses or invents URLs, listings, deadlines, or pay.
2. Each source check outputs evidence into **`discovery-report.json`** and **`discovery-report.md`**:
   - Source name, organisation, and official URL
   - Checked-at timestamp, HTTP status, and final URL after redirects
   - Extracted `<title>`, text snippet SHA-256 hash, and keyword signals (`internship`, `scholarship`, `deadline`, `apply`, `open`, `closed`, etc.)
   - Comparison note against linked known listings
   - Confidence rating and human review note
3. In GitHub Actions, `discovery-report.md` is printed to the **Job Summary** and both `discovery-report.json` and `discovery-report.md` are uploaded as the **`discovery-report`** workflow artifact (retained for 30 days).
4. **No auto-publish:** Live opportunities are only updated after human verification on the official website.

---

## Confidence rating meaning

- **`high`**: Either the site returned an HTTP `2xx` HTML page with a readable title and at least 2 relevant opportunity keywords, **or** it explicitly returned HTTP `404`/`410` indicating a listing may have moved or closed.
- **`medium`**: The site returned HTTP `2xx` and is reachable, but static HTML had limited title/keyword signals (common on JavaScript-rendered portals — open in a browser to check).
- **`low`**: The source was unreachable, timed out, returned HTTP `401`/`403`/`5xx`, or was skipped cleanly because `robots.txt` disallowed access.

---

## Politeness & `robots.txt` rules

- **Descriptive User-Agent:** `InternshipCompassDiscovery/1.0` identifies the public source check.
- **Respects `robots.txt`:** Fetches `/robots.txt` per host, honours `Disallow` rules for our User-Agent and `*` (skipping disallowed paths and recording `skipped_robots`), and honours `Crawl-delay`.
- **Sequential & bounded:** Runs one request at a time per host with at least a 1.5-second delay between requests to the same host, a 12-second request timeout, at most 4 safe redirects (blocking private/loopback IPs), and a 512 KB response body cap.
- **No bypasses:** Never attempts login, paywall, captcha, or `robots.txt` workarounds.

---

## Why CI discovery does not write to `review_queue` automatically

Writing to `public.review_queue` in Supabase requires an **admin** credential (`profiles.role = 'admin'` via Admin UI, or `service_role` in a privileged backend) because Row-Level Security restricts `review_queue` writes to `public.is_admin()`. To keep this `$0` GitHub Actions workflow free of privileged secrets, `scripts/discovery.mjs` stays **report-only** (`discovery-report.json` + `discovery-report.md` artifacts and Job Summary), while authenticated admins (`profiles.role = 'admin'`) can manage `public.review_queue` and `public.sources` directly in the app's Admin workspace.
