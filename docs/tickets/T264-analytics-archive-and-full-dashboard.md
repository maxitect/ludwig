---
id: T264
title: "Owner dashboard, second pass: Web Analytics history kept in Neon, longer ranges, and per-account and per-puzzle views"
milestone: M13
epic: E17
depends_on: []
migrations: true
requires_human: true
preview: true
spec: ["SPEC §6", "SPEC §7.4", "SPEC §7.7"]
skills: ["/zod4", "/db-trigger", "dataviz"]
---

# T264: Owner dashboard, second pass: Web Analytics history kept in Neon, longer ranges, and per-account and per-puzzle views

## Context

T262's `/admin` dashboard is live (2026-12-11). This pass makes it a fuller tool for running the site:

- **Page-view history in our database.** Web Analytics on Hobby keeps 31 days, and only a laptop archive (T199) keeps more. That history moves into Neon, filled daily and backfilled from the archive.
- **Longer ranges,** up to all time.
- **Account views,** so support questions and odd behaviour can be looked into, and a view per puzzle.

The owner asked for this on 2026-12-11. It replaces T262's "aggregates only" limit. Read `docs/tickets/done/T262-admin-analytics-dashboard.md`, `docs/tickets/reports/T262.md`, `docs/tickets/done/T255-own-analytics-with-consent.md`, `docs/tickets/reports/T255.md` and `docs/analytics.md` first.

## Scope

**In**

### 1. Web Analytics history in Neon

- **Tables** (strict 3NF), in the local archive's shape (`scripts/dev/traffic-archive.mts`: `daily_total`, `daily_path`, `daily_dimension`):
  - `web_daily_totals`: London day as the primary key, visitors and page views.
  - `web_daily_paths`: day and path, with visitors and page views.
  - `web_dimensions`: a lookup of `referrerHostname`, `country`, `deviceType`, `osName`, `browserName` and `route`.
  - `web_daily_dimension_values`: day, dimension (a foreign key to the lookup), value, visitors and page views.
  - Per-path and per-dimension rows are each day's top 100, which is the API's cap. The dashboard says so.
- **Daily import on production.** A function in the existing 08:00 cron, isolated with `Promise.allSettled` like the rest (T188, T255). Its failure never blocks the digest, reminders, posts or retention.
  - It fetches every complete London day since the last stored one, up to yesterday and at most 31 days back.
  - It upserts, so a re-run adds nothing.
  - It calls the endpoint the archive uses, `GET /v1/query/web-analytics/visits/aggregate` (team `team_711GDPInJ7HPDPbaBtUXNPZh`, project `prj_LjiTaW3OEqx9y01sCWPpXeBUM86I`), through `fetch` with a bearer token, because the `vercel` CLI isn't available in a function. Confirm the endpoint, its parameters and the token it needs from Vercel's docs, and say which in the report.
  - The token goes in a new Production-only env var, `VERCEL_ANALYTICS_TOKEN`, validated in `src/env.ts` and optional elsewhere. Without it the import logs and skips. The token is never printed or logged.
- **Backfill.** A one-off `scripts/dev/` script:
  - Reads `.private/traffic.sqlite` in the main checkout plus the API's last 31 days.
  - Writes both, deduplicated by day, into a target database named by an explicit connection argument, never a default.
  - Run it on the local database first. Running it on production `main` needs the owner's approval: list the exact command in the report and hand back.
- **The laptop archive afterwards:** recommend whether to keep T199's launchd job as an offline backup or retire it. The owner decides.
- **A "Traffic" section on the dashboard:**
  - visitors and page views over time;
  - top paths, with the `/go/<tag>` links in their own table;
  - referrers, countries, devices, operating systems, browsers and routes.

  Each chart has a visually hidden table of its data, as in T262.

### 2. Longer ranges

- **Ranges:** 7 days, 30 days, 90 days, 6 months, 1 year, 5 years and all time. Use the existing `?range=` parameter; an unknown value falls back to the default.
- **Bucketing:** 7 and 30 days by day, 90 days and 6 months by week, and 1 year and longer by month. All London days.
- **Raw play events are kept instead of deleted at 90 days,** so any range can be answered.
  - These events carry no identity unless the visitor accepted the cookie.
  - The 13-month visitor expiry, withdrawal and Forget me work exactly as now.
  - Keep the daily rollup and read it where it answers the question, for speed.
  - Estimate the table's growth at today's traffic, put the figures in `.private/`, and say in the report whether Neon's free storage covers 5 years.
- **Privacy text on `/about#privacy`:**
  - Update the line saying raw events go after 90 days.
  - If the notice doesn't already cover signed-in accounts, add one plain sentence on what an account keeps, why and for how long. An account's play history is kept until the player asks for it to be deleted, because it is what lets them follow their own games and progress (owner, 2026-12-11). The app has no delete-account action, so a request goes by email to `CONTACT_EMAIL`. Suggested: "For signed-in accounts we keep what you play and solve, so you can follow your progress, and it also shows us how the site is used. It stays until you ask us to delete it."
  - Add two small facts from the T255 review: `ludwig_consent` lasts a year, and the rate limiter keeps a short-lived keyed hash of the address.
  - Keep the tone plain and short, in the voice of the existing text. Bump `NOTICE_VERSION` in `src/config/analytics.ts` only if the cookie notice's own wording changes. The owner approves the text (AC10).

### 3. Per-account and per-puzzle views

- **`/admin/accounts`:** a searchable, sortable, paginated list of accounts. Columns:
  - display name and email;
  - created date, email verified, last session;
  - attempts started and solved, and the last puzzle played;
  - favourite types, streak, and email preferences.
- **`/admin/accounts/[id]`:** one account's details:
  - their attempts, newest first: puzzle, type, started, solved, time taken, checks, hints and reveals;
  - solves per type and over time, with a chart;
  - favourites, streak, drawer unlocks if stored, and whether they are on the trail reminder list;
  - which play events can be tied to the account and which can't. Signed-in events carry no account id; state that, don't work round it.

  Each puzzle links to its puzzle view.
- **`/admin/puzzles/[type]`:** a type's puzzles, ranked by starts and solves.
- **`/admin/puzzles/[type]/[slug]`:** one puzzle:
  - starts and solves over time, from `attempts` for accounts and from `events` for everyone;
  - completion rate, median solve time and hints used;
  - the accounts that solved it, linking to their views.
- **Overview additions:**
  - new and active accounts over time;
  - the trail: each step's starts and solves, and the reminder list size;
  - consent rate over time;
  - email sends where they are recorded.
- **Navigation:** Overview, Traffic, Play, Puzzles and Accounts. A count links to the list behind it where one exists.
- **Every page and data function calls `requireAdmin()`** (T262), and anyone else gets T262's not-found page. Nothing goes under a shared `use cache`. Load once per visit, with no polling.
- **SPEC:** §7.4 gets the new tables, and §7.7 the history import, retention and dashboard. `docs/analytics.md` says where each figure lives.

**Out**

- Granting admins in the UI, editing accounts, impersonation and export.
- Any third-party analytics service.
- Any figure, email address, name or account id in the repo, a report, a commit or a PR.

## Notes

- **Public repo:** screenshots only on the local database with made-up accounts, events and traffic. Never on a preview, because previews copy production. `.verification/` is git-ignored.
- **Hobby's API** answers 402 for UTM, flags and custom events (T177, T252); don't request those.
- **London days:** the archive stores them as text. Match its `since`/`until` handling, which is already right.
- **Crons:** the 08:00 cron returns `{skipped:"preview"}` on previews unless `CRON_ON_PREVIEW=1` (T261). Never call it on a preview without INSTRUCTIONS §3.1's method and the owner's approval.
- **Cost:** each query wakes Neon. Index for the dashboard's queries, keep each page to a handful of queries, and group and bucket in SQL.
- **`db` tests** run in CI after migrate but without seed. Seed the lookups a test needs (pattern in `scripts/generate-daily.test.ts`).
- `user.created_at` is a timestamp without time zone, read as UTC (T262).
- **Charts:** reuse `src/components/casebook/` (T160) and T262's dashboard parts. Add a chart type only when none fits, and say why.

## Acceptance criteria

- [ ] **AC1**: The daily import stores each complete day, and a second run adds nothing.
  - _Verify (unit + db):_ with the API mocked, two runs leave the same row counts. A missing token logs and skips. A missed day is caught up.
- [ ] **AC2**: The backfill writes every day from the archive and the API into a target database, deduplicated.
  - _Verify (cli + db):_ run against `ludwig_t264`. The first day, last day and day count match the archive plus the API window, and a re-run changes nothing.
- [ ] **AC3** (human): with the owner's approval, the backfill runs on production, and the import runs there daily.
  - _Verify (deploy + db):_ read-only `run_sql` on production shows days from the archive's first day to yesterday, and a new day appears the next morning. Counts go only in `.private/`.
- [ ] **AC4**: Every range from 7 days to all time is bucketed as stated, with no event counted twice.
  - _Verify (unit, db project):_ fixed events and traffic across years give the expected buckets and totals for each range, including where the rollup meets raw events and across a summer-time change.
- [ ] **AC5**: Raw events are kept past 90 days, and visitor expiry, withdrawal and Forget me still work.
  - _Verify (unit):_ retention keeps a 400-day-old anonymous event and nulls a 14-month-old visitor's events, and T255's erasure tests still pass.
- [ ] **AC6**: The account and puzzle views show the right data, to an admin only.
  - _Verify (unit + browser):_ each new data export rejects with no session and with no `admins` row. Locally, signed out and as an ordinary account, every new URL shows the not-found page, with no data in the HTML or the RSC payload.
- [ ] **AC7**: The Traffic section shows the stored history over every range.
  - _Verify (browser):_ local screenshots with made-up data at 1280 and 390, Paper and Ink, for 30 days and for all time.
- [ ] **AC8**: Every new page reads well and is accessible, including its empty and error states.
  - _Verify (browser):_ screenshots, no sideways scroll at 390, and `axe` clean on each new page.
- [ ] **AC9**: A dashboard load stays cheap.
  - _Verify (db):_ the report lists each page's queries with `EXPLAIN` on a local database seeded with five years of made-up rows. None scans a large table without an index.
- [ ] **AC10** (human): the owner approves the updated privacy text on the preview.
  - _Verify (deploy):_ share link to `/about#privacy` on the preview; the approval is recorded in the report.
- [ ] **AC11** (human): `VERCEL_ANALYTICS_TOKEN` is set for Production only, with the owner's approval.
  - _Verify (cli):_ `vercel env ls` lists it for Production alone. The token is never printed.
- [ ] **AC12**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
