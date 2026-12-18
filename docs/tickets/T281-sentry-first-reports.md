---
id: T281
title: "Sentry's first reports: find out what \"Connection closed.\" on /admin was, and keep navigation noise out of the owner's inbox"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T281: Sentry's first reports

## Context

Sentry (T269) has three issues in its first day, and the owner was emailed for each new one:

- **LUDWIG-1** and **LUDWIG-2**: "T269 local test error" and "T269 production test", thrown on purpose to prove the set-up. Not faults. They should be resolved in Sentry.
- **LUDWIG-3**: `Error: Connection closed.`, once, 2026-12-18 09:14 UTC, production, `/admin`, Firefox 162 on a Mac, `handled: yes`. The one frame is `progress` in `react-server-dom-turbopack-client.browser.production.js`: the browser's reader of a streamed server response found the stream ended before the response was whole.

That error has two usual meanings. A harmless one: the player left the page, or a new deployment replaced the one serving the stream, while it was still arriving. A real one: the server function died or timed out mid-stream, and the page was left half drawn. `/admin` streams several database reads, so the second is possible. One event cannot tell them apart; the server's logs for that minute can.

Read SPEC §7.7 "Errors (T269)", `src/instrumentation-client.ts`, `src/lib/sentry/options.ts`, `src/app/global-error.tsx` and T269's report first.

## Scope

**In**

- **Find out which it was.** Vercel runtime logs (`get_runtime_logs`, `get_runtime_errors`) for `/admin` around 2026-12-18 09:14 UTC: status, duration, any function error or timeout, and whether a deployment went live in that window. Record what was found. If the logs have aged out, say so and reproduce instead: load each `/admin` page on production as the owner and watch for a truncated stream.
- **If the server cut the stream:** fix the cause on `/admin` (a slow read, a missing `Suspense`, a function limit) in this ticket.
- **If it was a navigation or a deployment:** stop that class of event paging the owner. In `scrubEvent`'s path (`src/lib/sentry/options.ts`) drop browser events whose only exception is `Connection closed.` from the React server-stream client, and no others. Match narrowly (message and frame), unit-tested with the real event's shape, so a different "connection closed" still reports.
- **Whatever it was**, check what the player sees when a stream is cut on a puzzle page: the nearest error boundary should offer a way to carry on (reload or a link), never a half page with no way out. Fix it if not. An installed app has no reload button (see T279).
- Resolve LUDWIG-1 and LUDWIG-2 in Sentry (the orchestrator does this, with the Sentry tools), and LUDWIG-3 once explained.
- SPEC §7.7: one sentence on what is filtered and why.

**Out**

- Tracing, replay, breadcrumbs or user ids in Sentry. SPEC §7.7 rules them out and `/privacy` says so.
- Alert rule changes in the Sentry dashboard beyond what is needed (name them for the owner if any would help).

## Notes

- Sentry holds no breadcrumbs and no user for these events, by design. The server's logs are the only other witness.
- Don't filter by message alone across server and browser: a server-side "Connection closed" from Postgres is a fault worth knowing.

## Acceptance criteria

- [ ] **AC1**: The report says what LUDWIG-3 was, with the evidence.
  - _Verify (deploy):_ the runtime log lines (or their absence, with the reproduction's result) for `/admin` at that time, and the deployment list for that hour.
- [ ] **AC2**: Either the server fault is fixed, or the browser filter drops that one event shape and nothing else.
  - _Verify (unit):_ a test feeds `scrubEvent`'s filter the LUDWIG-3 event shape (dropped), a server-side "Connection closed" (kept) and an ordinary browser error (kept).
- [ ] **AC3**: A stream cut mid-response on a puzzle page leaves the player a way forward.
  - _Verify (browser):_ abort the page's RSC response part-way with `page.route` on a client navigation to a solve page; expect an error state with a working retry or link, screenshot in the report.
- [ ] **AC4**: LUDWIG-1, LUDWIG-2 and LUDWIG-3 are resolved.
  - _Verify (deploy):_ Sentry `search_issues` with `is:unresolved` returns none of the three.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
