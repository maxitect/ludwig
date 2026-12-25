---
id: T325
title: "Check every figure in /admin against the raw rows: find why a puzzle can show more solves than starts, fix what is wrong, and say on the page what each figure counts (user, 2026-12-25)"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T325: Check every figure in /admin

## Context

On 25 December the trail table in `/admin` showed the Reverse Chess step (`the-lounge-game`) with more solves than starts, which should not be possible. If one figure is wrong, the others have not earned trust either, and T285's review reads all of them. This ticket checks every figure the owner dashboard shows against the rows it is counted from, fixes the ones that are wrong, and labels the ones that are right but easy to misread.

**The repository is public. No figure goes in a tracked file, a commit message or a PR.** The findings, with their counts and queries, go in `.private/T325-audit.md` in the main checkout (git-ignored). The report in `docs/tickets/reports/T325.md` holds the method, what was found in words, and what was changed.

Read `docs/analytics.md`, SPEC §7.7, `src/lib/data/admin*.ts`, `src/lib/data/analytics.ts`, `src/app/api/events/route.ts`, `src/utils/play-tracker.ts` and where `src/components/puzzle/solve-chrome.tsx` fires events.

## Scope

**In**

- **Solves without a start.** Read-only on Neon `main`, three puzzles have more `puzzle_solved` than `puzzle_started` events over all time: the trail's Reverse Chess step and two dailies. In each case a solve event has no start event before it from the same player. Find the cause and fix it. What is known:
  - `createPlayTracker` sends a start with the solve when no start was sent, so a solve alone means the tracker believed the puzzle was already under way (`initialState !== null`, or signed-out progress found by `peekProgress`, which calls `resume()`), or the start was sent and never stored.
  - The orphan on the trail step came from a signed-out phone. Candidates to prove or rule out: progress stored on the device without a start ever being recorded (written while events were off, by an older build, by the offline copy, or carried by `claimSavedCopy`); a start `sendBeacon` that the browser dropped or `/api/events` answered with 429, 400 or 404; a start the bot filter dropped while the solve got through; a start and a solve sent in the same tick where only one arrived.
  - Fix at the cause. If a start can still be lost in transit, decide whether the solve request should carry "no start was recorded" so the server stores both, and say why in the report. Do not hide the gap by clamping solves to starts in a query.
- **Every other figure.** For each figure on each `/admin` page (overview, play, puzzles and a type's puzzles, a puzzle's own page, pages funnel, journeys, traffic, search, accounts, jobs, feedback, the installed app, the trail, emails and prompts), write the query that should give it from raw rows, run it on production for the same range, and compare. Cover at least:
  - `daily_event_counts` against raw `events` for every kind and every dimension it keeps.
  - Range edges: London days against UTC, the "today is partial" rule, DST, and an event exactly on the boundary. A puzzle started the day before the range and solved inside it will rightly show a solve with no start; check that this is the only way a range can show it, and decide how the tables should say so.
  - Double counts and missed counts: a re-solve or a reset, a resume on another device, a signed-out solve merged at sign-up, a retry of a queued check, two tabs, the installed app, the offline copy syncing later.
  - Events against `attempts` for signed-in players, where both exist for the same puzzle and day.
  - The funnel's join of search, page views, starts and solves per path (T277), including dailies whose path changes each day and `/go/<tag>` paths.
  - Journeys (T278) and install comparisons (T322): only consenting visitors, and each visit counted once.
  - Web Analytics archive and Search Console imports against their sources for a sample of days.
  - Rates: the numerator and denominator are from the same population and range, and a zero denominator shows a dash.
- **What a start is.** A start is the first edit, not opening the page, so a puzzle solved in one move (a Reverse Chess last move) has a start seconds before its solve, and people who open it and leave are not counted at all. Decide whether that is what the dashboard should show. If it stays, say so where the figure is shown; if page opens are wanted beside it, the funnel's page views already have them: point to them, add no new event.
- **Fix what is wrong** in the data access or the event pipeline, each with a test that fails before the fix. Label what is right but misleading with a short line or tooltip on the page.
- **A standing check.** A `db` project test (or a `verify`-style query in `docs/analytics.md`) for each invariant that held: rollup equals raw, solves never exceed starts over all time for a puzzle once the cause is fixed, every rate within 0 and 1.

**Out**

- Rewriting history. Orphan solves already stored stay as they are; note in the private audit how many there are and from when the fix applies. No write on production `main`.
- New kinds of event or new dashboards. If a figure cannot be checked because nothing records its source, that is a finding.
- T285's review of what the numbers mean. This ticket only makes them right.
- Headless browsers and bots not being counted, consent gaps and the 1 December spike: known, stated once, not re-argued.

## Notes

- Always pass the branch id for SQL on Neon; production is `main`, read-only.
- Events are recorded on production only, so reproduce client behaviour locally with the analytics flag forced on and the events table read directly, or on the PR's preview if it records there. Never call `/api/cron/*` on a preview.
- Small numbers: a mismatch of one is still a mismatch. Find the row.
- The trail query (`getAdminTrail`) and the puzzle tables (`admin-puzzles.ts`) count events the same way; a fix belongs in the shared cause, not in each query.

## Acceptance criteria

- [ ] **AC1**: The cause of a solve with no start is found, reproduced and fixed.
  - _Verify (unit / browser):_ a test reproduces the path that sent a solve alone and fails on `main`; on the branch the same path records a start and a solve. The report names the cause in words.
- [ ] **AC2**: The private audit lists every figure on every `/admin` page with its checking query, the dashboard's value, the query's value and a verdict.
  - _Verify (cli):_ `ls .private/T325-audit.md` in the main checkout; no page in `src/app/(app)/admin/` is missing from it.
- [ ] **AC3**: Every figure found wrong is fixed, with a test.
  - _Verify (cli):_ `pnpm test` passes; each fix in the report names its test, and each test fails with the fix reverted.
- [ ] **AC4**: Figures that are right but easy to misread say what they count where they are shown: what a start is, and why a range can hold a solve whose start is outside it.
  - _Verify (browser):_ `/admin` trail table and `/admin/puzzles/reverse-chess` at 1280px and 390px in both themes show the line. Screenshots.
- [ ] **AC5**: The invariants that hold are checked by a test or a documented query.
  - _Verify (cli):_ the `db` project test passes; `docs/analytics.md` names the queries.
- [ ] **AC6**: Nothing tracked holds a figure.
  - _Verify (code):_ `git diff origin/main | grep -nE "[0-9]+ (views|visits|clicks|impressions|starts|solves|players|users)|[0-9]+%"` has no hit that is a real figure.
- [ ] **AC7**: After the deploy, production agrees with the checking queries.
  - _Verify (deploy):_ Neon MCP `run_sql` on `main` for the trail steps and three puzzle types against `/admin` for the same range: equal.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
