---
id: T269
title: "Know what the jobs did: a history of every cron run in Neon, shown in /admin, and Sentry for errors"
milestone: M13
epic: E17
depends_on: []
migrations: true
requires_human: true
preview: true
spec: ["SPEC §7.4", "SPEC §7.7"]
skills: ["/zod4"]
---

# T269: Know what the jobs did: a history of every cron run in Neon, shown in /admin, and Sentry for errors

## Context

On 2026-12-14 the owner asked why digest emails weren't going out. The only way to find out was to infer it from `user_settings.favourites_digest_at` in production, because the project is on Vercel Hobby: runtime logs are kept for 1 hour, and log drains need the Pro plan. Each cron already builds a summary (`{ eligible, sent, failed }` and one entry per job in the 08:00 route) and returns it to Vercel, which discards it. Errors are only `console.error` lines that expire with the logs.

The owner decided on two things: keep each cron run's outcome in Neon, and send errors to Sentry. Product analytics already live in our own tables (T255) and the Web Analytics archive (T264); Sentry is for errors only, not for tracking what users do.

Read `src/app/api/cron/favourite-digest/route.ts` (or its T268 name), `src/app/api/cron/streak-nudge/route.ts`, `src/lib/email/dispatch.ts`, `docs/tickets/done/T264-analytics-archive-and-full-dashboard.md` and `src/env.ts` first.

## Scope

**In**

### 1. Cron run history

- **A table of runs** (strict 3NF): one row per job per run, with the job (FK to a lookup of job keys), start and finish times, outcome (succeeded, failed, skipped) and the error message when it failed. Counts that only some jobs have (eligible, sent and failed for emails; rows imported for Web Analytics) go in their own table keyed by run, not as nullable columns on every row and not as `jsonb`.
- **Every job in both cron routes writes its row,** including each isolated job inside the 08:00 route (digest, trail reminder, trail posts, analytics retention, account retention, Web Analytics import). Writing the row must never fail the job: if the insert throws, log it and carry on.
- A run skipped on a preview (`isCronSkippedOnPreview`) writes nothing, because previews copy production's data and their history would mislead.
- **Retention:** keep 400 days, pruned by the existing retention job.

### 2. Dashboard

- **A "Jobs" page, `/admin/jobs`,** in the admin navigation: each job's latest run and outcome, a flag on any job that has not run when expected (more than 26 hours for a daily job), and a table of runs over the existing `?range=` ranges with their counts and errors.
- Every page and data function calls `requireAdmin()`. Nothing under a shared `use cache`.

### 3. Sentry for errors

- **Add `@sentry/nextjs`** for the server and the browser, following Sentry's current guide for Next.js 16 with Turbopack and Cache Components. Read the installed package's docs and Next's `instrumentation.ts` guide in `node_modules/next/dist/docs/` before writing it; confirm in the report that it works with `cacheComponents` and the build stays within its current size.
- **Errors only:** no session replay, no performance tracing and no user tracking. `sendDefaultPii: false`. Strip email addresses and puzzle answers from events in `beforeSend`, and say in the report what else could carry personal data.
- **Production only:** the DSN goes in a Production-only env var, validated in `src/env.ts` and optional elsewhere. Without it, Sentry does not start. Source map upload uses a build-only token, never shipped to the client.
- **Capture what matters:** unhandled errors in routes, actions and server components; every `console.error` path in the crons and email dispatch also reports to Sentry with the job key as a tag.
- **Region:** choose Sentry's EU data region if the free plan offers it. Say which in the report.
- **`/privacy` and `/cookies`:** Sentry is a processor for error data. Add it to `/privacy` with what it receives and where. Check whether the browser SDK sets any cookie or storage; it should not, and `/cookies` must match.

### 4. Docs

- SPEC §7.4 for the new tables, §7.7 for the jobs page and Sentry. `docs/analytics.md` says the run history is where to look first when an email or import seems not to have happened.

**Out**

- Moving to Vercel Pro or adding a log drain.
- A general logging library, or shipping every log line anywhere.
- Alerts beyond Sentry's own email alerts on new errors.

## Notes

- **Crons:** never call `/api/cron/*` on a preview without INSTRUCTIONS §3.1's method and the owner's approval. Verify the run rows on a local database by calling the route with `CRON_SECRET`.
- **Public repo:** no DSN, token, run counts or error text from production in tracked files. Screenshots on local data only.

## Acceptance criteria

- [ ] **AC1**: Every job in both cron routes records one run row with its outcome and counts, and a failing job records its error without stopping the others.
  - _Verify (unit + db):_ with one job made to throw, the route still returns, every other job's row says succeeded, and the failing one says failed with its message. A failing insert into the runs table does not fail the job. A preview-skipped call writes nothing.
- [ ] **AC2**: `/admin/jobs` shows the latest run per job, overdue jobs and run history, to an admin only.
  - _Verify (unit + browser):_ each new data export rejects with no session and with no `admins` row. Locally, signed out and as an ordinary account, the page shows not-found with no data in the HTML or RSC payload. Screenshots with made-up runs at 1280 and 390, Paper and Ink, including an overdue job and an error.
- [ ] **AC3**: Sentry captures server and browser errors on production only, with no personal data.
  - _Verify (unit + cli):_ with no DSN, Sentry does not initialise. A test of `beforeSend` removes an email address and an answer. `pnpm build` passes with and without the DSN set.
- [ ] **AC4** (human): the owner creates the Sentry project and approves the DSN and source-map token as Production-only env vars.
  - _Verify (cli):_ `vercel env ls` lists both for Production alone. Neither is printed.
- [ ] **AC5** (human): after merge, a deliberate test error on production reaches Sentry, and the next morning's runs appear in `/admin/jobs`.
  - _Verify (deploy):_ the owner confirms the event in Sentry; read-only `run_sql` on production shows the new run rows. Counts go only in `.private/`.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
