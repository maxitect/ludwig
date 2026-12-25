---
id: T326
title: "Sentry's third week: a Search Console import that fails the whole job when Google answers a few URL inspections with 500 (LUDWIG-7), and the removeChild report to close (LUDWIG-6)"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T326: Sentry's third week

## Context

Sentry holds two unresolved issues on 25 December. The new one is the 08:00 Search Console import: Google's URL Inspection API answered a few calls with status 500, the other inspections of the run went through, and the run was still recorded as `failed` and reported. That is noise from someone else's server, and it hides a real failure when one comes. The other issue is the `removeChild` on a gears daily that T307 already fixed.

Read T267's ticket and report, `src/lib/search-console.ts`, `src/lib/data/search-console.ts`, `src/lib/data/cron-runs.ts`, `src/config/search-console.ts` and `docs/analytics.md` ("Did a job run?").

## Scope

**In**

- **LUDWIG-7, retry what is worth retrying.** `send` in `src/lib/search-console.ts` throws `SearchConsoleError` on the first response that is not ok. Retry a 5xx, a 429 and a timeout a small fixed number of times with a short backoff (honour `Retry-After` when it is given), within the caller's deadline. A 4xx other than 429 is not retried. This covers all three calls and the token call.
- **LUDWIG-7, a few failed inspections are not a failed run.** `inspectSitemapPages` already picks the pages checked longest ago, so a page that fails today is first in tomorrow's queue. When, after retries, some inspections failed and the run did not hit `INSPECTION_FAILURE_LIMIT` in a row, the run is recorded as succeeded with its `failed` count and nothing is sent to Sentry. When the limit is hit, or the performance import or the sitemap status fails, it is a failure as now. Put the threshold in `src/config/search-console.ts`.
- **Show the failed count** on `/admin/jobs` for a run that succeeded with failures, if it does not show already, so a slow rise is visible without Sentry.
- **A page that never gets through.** If the same page fails on several days running, that is worth one report. Decide whether the existing columns can tell (a `checked_at` far older than its neighbours') and, if so, report it once from the import; add no table for it.
- **LUDWIG-6.** One event on 21 December, on a gears daily in Edge, before T307's fix went out on 22 December; none since. Confirm no event since the fix's release, then resolve the issue in Sentry as fixed by T307. If there is a later event, it is a regression: reproduce it with `.verification/T307/translate.mjs` and fix it here.
- **Look again before closing.** List unresolved issues once more when the work starts, and take any new one into this ticket if it is small and in the same area; otherwise name it in the report for its own ticket.

**Out**

- Inspecting more pages per run. A run gets through fewer pages than `INSPECTION_BATCH` because of the time budget; that is by design (T267) and the queue order makes up for it.
- Retries for other jobs' outside calls (Resend, Bluesky, Web Analytics). Extract nothing shared for them yet.
- Setting a user on Sentry events, which Sentry suggests on both issues. Events stay without identity.

## Notes

- `safeError` keeps a `SearchConsoleError`'s message and reduces every other error to its class and Postgres code, because a failed statement carries search queries. Keep that; a retry must not log the request body either.
- The import shares the cron's time budget (`SEARCH_IMPORT_BUDGET_MS`, `SEARCH_REQUEST_TIMEOUT_MS`): a retry's wait counts against it, and the digest that runs beside it must not be delayed.
- `runCronJob` marks a run failed when `reportJobError` was called during it. The change is in what the import reports, not in `runCronJob`.
- Never call `/api/cron/*` on a preview. Prove the behaviour with the route's and the data access's tests and a fake `api`.

## Acceptance criteria

- [ ] **AC1**: A 500, a 429 or a timeout from Search Console is retried and the call succeeds when a later try does; a 403 is not retried.
  - _Verify (unit):_ tests on `createSearchConsole` with a fake `fetch`: 500 then 200 returns the result after two calls; 403 throws after one; retries stop at the deadline.
- [ ] **AC2**: A run where a few inspections still fail is recorded as succeeded with its failed count, and reports nothing.
  - _Verify (db):_ a `db` project test runs `importSearchConsole` through `runCronJob` with an `api` whose `inspect` fails for three paths: the `cron_runs` row is `succeeded`, `cron_run_counts` holds `failed = 3`, and the error reporter was not called.
- [ ] **AC3**: A run that hits the failure limit, or whose performance import fails, is still recorded as failed and reported once.
  - _Verify (db):_ the same test with `inspect` always failing, and with `searchAnalytics` failing: `failed`, one report each.
- [ ] **AC4**: `/admin/jobs` shows the failed count of a run that succeeded with failures.
  - _Verify (browser):_ with the AC2 row seeded locally, `/admin/jobs` at 1280px and 390px in both themes. Screenshots.
- [ ] **AC5**: LUDWIG-6 is resolved in Sentry, or a later event is reproduced and fixed.
  - _Verify (cli):_ Sentry MCP `get_issue_details` for `LUDWIG-6` shows `resolved`, and `search_issues` with `is:unresolved` lists neither issue a day after the deploy.
- [ ] **AC6**: The next 08:00 run on production after the deploy is recorded as succeeded.
  - _Verify (deploy):_ Neon MCP `run_sql` on `main`: the latest `search-console-import` row in `cron_runs` has outcome `succeeded`.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
