---
id: T267
title: "Search Console in the owner dashboard: daily search performance, sitemap status and index coverage kept in Neon"
milestone: M13
epic: E17
depends_on: []
migrations: true
requires_human: true
preview: true
spec: ["SPEC §7.4", "SPEC §7.7"]
skills: ["/zod4", "dataviz"]
---

# T267: Search Console in the owner dashboard: daily search performance, sitemap status and index coverage kept in Neon

## Context

Search Console has been verified for the `ludwigpuzzles.com` Domain property since 2026-12-11 (T251), and 77 pages were indexed by 2026-12-14. Its figures can only be read in Google's UI today. They are what Web Analytics can't show: the search queries people use, and how often the site appears in results without being clicked. The owner asked for them in `/admin` on 2026-12-14.

T264 already imports Web Analytics into Neon each morning and charts it on `/admin/traffic`. This ticket adds Search Console the same way. Read `docs/tickets/done/T264-analytics-archive-and-full-dashboard.md`, `docs/tickets/reports/T264.md`, `src/lib/data/web-analytics.ts` and `docs/analytics.md` first.

## Scope

**In**

### 1. Search performance history

- **Tables** (strict 3NF), shaped like T264's `web_daily_*` tables:
  - daily totals: clicks, impressions and average position for the whole property;
  - per day and query;
  - per day and page (stored as a path);
  - per day and country, and per day and device.
- **Store Google's figures exactly as returned,** including average position. Daily totals come from a query with no dimensions, not from summing rows, because Google leaves anonymised queries out of the per-query rows. The dashboard says so.
- **Daily import on production,** as a new function in the existing 08:00 cron, isolated with `Promise.allSettled` like T264's import. If it fails, nothing else in the cron is blocked.
  - It calls `searchanalytics.query` on `sc-domain:ludwigpuzzles.com` with `type: "web"` and `dataState: "final"`.
  - It fetches every final day since the last stored one. Final data lags 2 to 3 days, so the newest day is whatever the API returns as final, not yesterday.
  - It pages with `rowLimit` and `startRow` until a day is complete, and upserts, so a re-run adds nothing.
- **Backfill:** a one-off `scripts/dev/` script that fetches everything the API still holds (about 16 months, so in practice from verification on) into a target database named by an explicit connection argument, never a default. Run it locally first. Running it on production `main` needs the owner's approval: put the exact command in the report and hand back.

### 2. Sitemap status

- Each daily run reads `sitemaps.get` for `/sitemap.xml` and stores one row per day: last submitted, last downloaded, pending, errors and warnings, and the submitted count per content type. Store only what the API returns; if a field is deprecated or always empty, leave it out and say so in the report.

### 3. Index coverage from our side

- The page indexing report (indexed versus not indexed, with reasons) has no API. Rebuild the useful part with the URL Inspection API (`urlInspection.index.inspect`):
  - Each daily run inspects the sitemap's URLs, oldest-checked first, up to a fixed batch that keeps the run well inside the quotas (2,000 a day and 600 a minute per property) and the function's time limit. Say in the report how long it takes to cover the whole sitemap.
  - Store the latest result per path: verdict, coverage state, Google's chosen canonical, last crawl time and when we checked. This is one row per path, updated in place, not a history.
  - A path that leaves the sitemap leaves the table.

### 4. Dashboard

- **A "Search" page, `/admin/search`,** next to Traffic in the navigation. It uses the existing `?range=` ranges and bucketing (T264):
  - clicks and impressions over time, with click-through rate and average position;
  - top queries and top pages, sortable, each with clicks, impressions, click-through rate and position; a page links to its admin puzzle view where one exists;
  - countries and devices;
  - sitemap status, with its last download time;
  - index coverage: indexed and not indexed counts, grouped by coverage state, with the paths behind each count and the share of the sitemap checked so far.
- Each chart has a visually hidden table of its data, as in T262.
- Every page and data function calls `requireAdmin()`. Nothing is under a shared `use cache`. One load per visit, with no live call to Google from the page.

### 5. Credentials and docs

- **A Google Cloud service account** with the Search Console API enabled, added in Search Console as a Restricted user, which is read-only. Its JSON key goes in a new Production-only env var, `GOOGLE_SEARCH_CONSOLE_KEY`, validated in `src/env.ts` and optional elsewhere. Without it the import logs and skips. The key is never printed or logged.
- **Auth:** sign the service-account JWT with Node's `crypto` and exchange it at Google's token endpoint with `fetch`, unless the report shows a Google client package is clearly simpler. Confirm the endpoints, scopes (`webmasters.readonly`) and request shapes from Google's docs, and cite them in the report.
- **SPEC:** §7.4 gets the new tables, and §7.7 the import and the page. `docs/analytics.md` says where each figure lives and how stale it is.

**Out**

- Writing to Search Console: submitting sitemaps, requesting indexing, removals.
- Bing Webmaster Tools and any other search engine.
- Any figure, query, email address or key in the repo, a report, a commit or a PR.

## Notes

- **Public repo:** screenshots only on the local database with made-up rows. Never on a preview, because previews copy production. Search queries are figures too: none goes in a tracked file.
- **Privacy:** Search Console reports what Google already knows about searches. It adds no cookie or tracking to the site and no data about our visitors. Check `/privacy` and say in the report whether it needs a line; it likely doesn't.
- **Crons:** the 08:00 cron returns `{skipped:"preview"}` on previews unless `CRON_ON_PREVIEW=1` (T261). Never call it on a preview without INSTRUCTIONS §3.1's method and the owner's approval.
- **London days:** Search Console dates are Pacific Time. Store them as Google's dates, label them so on the page, and don't mix them into London-day totals from other sources.
- **Duplicates seen on 2026-12-14:** 25 `/sign-in?next=…` URLs crawled on 6 and 7 December, before `robots.txt` disallowed `/sign-in` (T251). They aren't in the sitemap, so the coverage view won't list them. That is expected.
- **Cost:** each query wakes Neon. Index for the page's queries and group and bucket in SQL, as in T264.

## Acceptance criteria

- [ ] **AC1**: The daily import stores each final day of search performance, and a second run adds nothing.
  - _Verify (unit + db):_ with the API mocked, two runs leave the same row counts. A missing key logs and skips. Missed days are caught up. A day with more rows than one page is fetched whole.
- [ ] **AC2**: Daily totals come from Google's property totals, not from summed rows.
  - _Verify (unit):_ a mocked day whose query rows sum to less than its totals stores the totals.
- [ ] **AC3**: Sitemap status and index coverage are stored as stated, within quota.
  - _Verify (unit + db):_ with the API mocked, one run inspects at most the batch size, oldest-checked first; a path removed from the sitemap is removed; a re-run updates rows in place.
- [ ] **AC4**: The backfill writes everything the API holds into a target database, deduplicated.
  - _Verify (cli + db):_ run against a local database. A re-run changes nothing.
- [ ] **AC5** (human): the owner creates the service account, adds it to Search Console as a Restricted user, and approves `GOOGLE_SEARCH_CONSOLE_KEY` for Production only.
  - _Verify (cli):_ `vercel env ls` lists it for Production alone. The key is never printed.
- [ ] **AC6** (human): with the owner's approval, the backfill runs on production, and the import runs there daily.
  - _Verify (deploy + db):_ read-only `run_sql` on production shows days from the first available to the newest final day, and a new day appears within three mornings. Counts go only in `.private/`.
- [ ] **AC7**: `/admin/search` shows every section over every range, to an admin only.
  - _Verify (unit + browser):_ each new data export rejects with no session and with no `admins` row. Locally, signed out and as an ordinary account, `/admin/search` shows the not-found page with no data in the HTML or the RSC payload. Screenshots with made-up data at 1280 and 390, Paper and Ink, for 30 days and for all time, including empty and error states.
- [ ] **AC8**: The page is accessible and cheap to load.
  - _Verify (browser + db):_ `axe` clean, no sideways scroll at 390, and the report lists the page's queries with `EXPLAIN` on a local database seeded with 16 months of made-up rows.
- [ ] **AC9**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
