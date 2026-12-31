---
id: T330
title: "When the database is down: pages that need no data keep working, the rest apologise and say we will be back, no progress is lost, and Sentry reports one issue"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §7.7", "SPEC §7.3", "SPEC §4.3"]
skills: []
---

# T330: When the database is down

## Context

From 20:24 UTC on 29 December to 09:06 UTC on 30 December 2026, production had no database. The Neon project had used up its Free plan allowance, so Neon suspended its compute and refused every connection with SQLSTATE `53000`, "Your account or project has exceeded the quota". Moving to the Launch plan ended it. The same thing would happen in a Neon incident, or with a bad connection string.

The site had no answer to it:

- **There is no `error.tsx` anywhere in `src/app`.** A failed read goes past every layout to `global-error.tsx`, which replaces the whole page with "Something broke".
- **Pages that need no puzzle data failed too.** Sentry has errors on `/` and `/about`. The likely cause is `UserSlot` in `SiteHeader`: with a session cookie it reads the session, the settings and the `admins` row, and nothing between it and `global-error.tsx` catches a failure. Confirm this first.
- **A signed-in player's work could be lost.** In `solve-chrome.tsx`, `sendSave` keeps the state on the device only when `isNetworkError` is true. A server error clears the pending state and says "Your progress could not be saved."
- **One cause became about fifty Sentry issues** (LUDWIG-8 to LUDWIG-1Q), one for each query.
- **The 08:00 jobs on 30 December failed**, the morning email among them, and left no `cron_runs` rows, because those are in the same database.

## Scope

**In**

- **Pages that keep working.** With the database down, these show in full: the public home page, `/about`, `/about/how-its-made`, `/ludwig-puzzles`, `/privacy`, `/cookies` and `/offline`. This holds with and without a session cookie, except that a signed-in player's `/` is the Desk, which shows the notice. A part of one of these pages that does need data (a daily's card, say) is left out or replaced by a line of text; it does not take the page with it.
- **The header survives.** Put a `catchError` boundary (`next/error`) around `UserSlot`. Its fallback is neutral: no "Sign in", because the visitor may be signed in.
- **A service notice for everything else.** An `error.tsx` for the `(app)`, `(marketing)` and `(auth)` groups, sharing one component beside `NotFoundNotice`, inside the normal header and footer. It covers the Desk, Casebook, Collection, solve pages, settings and sign-in. It has a "Try again" button that calls `retry()`, and a link to `/about`, which works for everyone (`/` leads a signed-in player back to the Desk).
- **Two wordings.** An outage gets the service notice. Any other server error gets a plain "Something broke" in the same layout, because we cannot promise a bug will pass. Draft for the outage, to be polished in the site's voice and shipped without a separate sign-off (user, 2026-12-31):

  > **Service disruption.** Sorry, Ludwig cannot reach its puzzles at the moment. The fault is on our side, not yours. Anything already saved to your account is safe. We are working on it and will be back as soon as we can.

  It gives no time and does not mention quotas or suppliers.
- **No work lost.** A save that fails because of the server is kept on the device, as an offline one is, and reaches the account through the existing merge (SPEC §4.3) once the server answers. A Check that fails this way says the service is down and leaves the board as it is.
- **Forms and actions.** Sign-in, sign-up, feedback, the email sign-ups and settings show an error in the form when the database is down, and keep what was typed.
- **Quiet endpoints.** `/api/events`, `/api/consent` and `/api/week-set` answer 503 during an outage without an unhandled error. A visitor's consent choice still holds in their browser.
- **One Sentry issue per outage.** Give database-unavailable errors one fixed fingerprint in `beforeSend`. The first is still reported and still emails the owner. Failed queries of any other kind keep their own issues.
- **An early warning.** Write the owner's steps in SPEC §7.7: a Neon spending limit set to notify only (set on 30 December 2026), and the autoscaling maximum of 2 CU (the user's choice, set on 31 December 2026). The plan is to go back to Free in January 2027, and Free has no spending notifications, so also write down how to check the month's compute against the allowance there, and that upgrading again ends a quota outage.
- **An outage section in SPEC §7.7.** What stays up, what players see, how to tell a quota from an incident, and that **a deploy cannot go out while the database is down**, because the build command migrates and seeds first. Correct the free-tier note there and the Neon row in PLAN's risks.
- **Close the issues.** Once this is live, resolve the outage's issues in Sentry. LUDWIG-7 is not one of them: it was a Search Console import failure, fixed by T326 and resolved on 31 December.

**Out**

- Opening or solving new puzzles without a database. That needs a second copy of the puzzle data, and answers can only be checked on the server. Puzzles already saved for offline are T310's.
- A second database, a read replica or a status page.
- A manual maintenance switch. It would have to live outside both the database and the build, and the pages above cover the need.
- Sending the 30 December email late.
- Reducing what the site uses of Neon: T331.

## Notes

- **Not a 404.** A 404 tells search engines the page is gone, and a `noindex` tag does the same, so the notice uses neither. The right status is a 5xx, but Next has usually sent a 200 with the page's shell before the read fails (`node_modules/next/dist/docs/app/api-reference/file-conventions/loading.md`, "Status codes"). Do not contort the pages for it. Record in the report what a browser and Googlebot's user agent each get from a solve page.
- **Telling an outage apart in the browser.** Production hides a server error's message and sends only `digest`. Next keeps a digest the error already has (`create-error-handler.js`), so one place on the server can stamp a fixed digest on these errors. Check that it survives a `use cache` function and a Server Action. If it does not, use one wording that is true of both cases.
- **What counts as an outage.** One pure function, shared by the digest, the endpoints and Sentry's fingerprint: SQLSTATE `53000`, class `08`, `57P01` to `57P03`, and refused, reset or timed-out connections. Drizzle and Better Auth wrap the Postgres error, so look down the `cause` chain. "Failed to get session" (LUDWIG-9) may have lost its cause; check.
- **The guest marker.** The service worker stores a page as public when it contains `data-guest-menu`. The header's fallback must not render it, and the notice must never be stored in the `pages` or `puzzles` caches. A streamed failure can carry a 200, so the worker's status check alone does not prevent that.
- **Theme.** `UserSlot` also mounts `ThemeSync`, `ReduceMotionSync` and `FlatDeskSync`. The fallback must leave the visitor's stored choices alone.
- **Cached reads.** Next keeps serving a cached value when its refresh fails, but not past its `expire`. `untilLondonMidnight` expires at midnight, so a page that uses it fails after midnight in an outage. That is acceptable for dailies, where yesterday's would be wrong. It is not acceptable for the pages listed as staying up.
- **Do not hide errors.** CLAUDE.md says never to turn a failed query into an empty state. A cached page must not store the notice or an empty list as its good value.
- **Staging an outage.** Build with the database up, then run `pnpm start` with `DATABASE_URL` pointing at a closed port. Do not stop the shared Docker Postgres, which other worktrees use. The `53000` case is covered by unit tests. Never suspend the production compute.
- Changing Neon or Vercel settings needs the user's approval. A notify-only limit matters: one that suspends the compute would cause this outage again.

## Acceptance criteria

- [ ] **AC1**: With the database down, every page listed as staying up shows its content, header and footer, with and without a session cookie (the signed-in `/` excepted).
  - _Verify (browser):_ a Playwright spec against `pnpm start` with a closed-port `DATABASE_URL` visits each page both ways, the session cookie being one whose cookie cache has expired. Screenshots of `/` and `/about` in both themes at 1280px and 390px.
- [ ] **AC2**: With the database down, `/puzzles`, an uncached solve page, `/this-week`, and a signed-in `/` and `/casebook` show the service notice inside the site's header and footer, never `global-error.tsx`.
  - _Verify (browser):_ the same spec. Screenshots of a solve page and the Desk in both themes at 1280px and 390px.
- [ ] **AC3**: When the database returns, "Try again" shows the page without a full reload.
  - _Verify (browser):_ run the server through a local TCP proxy to Postgres, load a page with the proxy closed, open it, press the button.
- [ ] **AC4**: A server error that is not an outage shows the "Something broke" wording, not the service notice.
  - _Verify (unit):_ tests on the outage function: `53000`, `08006`, `57P01`, `ECONNREFUSED`, and one wrapped by Drizzle are outages; `23505` and a `TypeError` are not. A component test covers both wordings.
- [ ] **AC5**: A signed-in player's moves made during an outage reach their account afterwards.
  - _Verify (browser):_ through the same proxy: open a puzzle signed in, close the proxy, make moves, open it, and find the moves in `attempts` and on the board after a reload. No duplicate or older state replaces them.
- [ ] **AC6**: Sign-in, sign-up and feedback show an error in the form during an outage and keep what was typed, passwords excepted.
  - _Verify (browser):_ submit each with the proxy closed.
- [ ] **AC7**: The three endpoints answer 503 during an outage, and nothing unhandled is logged.
  - _Verify (cli):_ `curl -i` each against the closed-port server; read the server's output.
- [ ] **AC8**: Different queries that fail because the database is unavailable share one Sentry fingerprint; other failed queries do not.
  - _Verify (unit):_ tests on `beforeSend` in `src/lib/sentry/options.test.ts`, which also show that scrubbing is unchanged.
- [ ] **AC9**: The service worker stores no page rendered during an outage.
  - _Verify (browser):_ with the worker installed, visit `/puzzles` and a solve page during an outage; neither notice is in Cache Storage.
- [ ] **AC10**: Pages behave as before when the database is up.
  - _Verify (deploy):_ on the preview, `/`, `/about`, `/puzzles` and a solve page load signed out and signed in, and an unknown puzzle is still a 404.
- [ ] **AC11**: SPEC §7.7 and PLAN's risks describe the outage behaviour, the owner's steps and the deploy limit, and, while the project is on a paid plan, Neon's spending limit is still notify only.
  - _Verify (cli):_ read the diff; Neon MCP `get_organization_spending_limit` shows a limit with `spending_limit_enabled: false`, unless the project is back on Free.
- [ ] **AC12**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
