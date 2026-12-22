---
id: T307
title: "Sentry's second week: a database connection that crashes the server when it drops, a card with no sheet on the landing's board, and a removeChild on a gears daily"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.7", "SPEC §7.3"]
skills: []
---

# T307: Sentry's second week

## Context

Sentry (T269) holds three unresolved issues on 2026-12-22, all in production, five events between them. Nothing else was reported in the last 14 days. Each is small in count, but one is a server crash and the other two put a player on an error state.

- **LUDWIG-5** (server, `fatal`, unhandled, once, 2026-12-20 20:54 UTC): `Error: Connection terminated unexpectedly`, from `pg/lib/client.js` through `auto.node.onuncaughtexception`. The stack has no application frame: a pooled connection that was sitting idle was closed from the other end. `src/db/index.ts` creates the `Pool` and attaches no `error` listener, and `pg` emits that error on the pool, so Node treats it as uncaught and the function instance dies with whatever requests it was serving.
- **LUDWIG-4** (browser, handled, twice, 2026-12-18 and 2026-12-20, both Mobile Safari on an iPhone, on `/`): `TypeError: undefined is not an object (evaluating 'a.id')` at `src/components/desk/desk-scene/board-canvas.tsx:324`, `sheets.map((sheet) => sheet.id)` in `usePinned`. The list comes from line 544, `cards.map((card) => group.sheets[card])`: a card index that the current group has no sheet for gives `undefined`. The hero's error boundary caught it, so the visitor lost the 3D board.
- **LUDWIG-6** (browser, handled, once, 2026-12-21, Edge 159 on Windows, on `/puzzles/gears/daily-2026-12-20`): `NotFoundError: Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node`, in React's commit. Every frame is React's. The usual cause is something outside React moving or replacing a node React still owns: the browser's page translation (Edge offers it unprompted), or an extension. Our own code can do it too, by moving a node imperatively.

Read SPEC §7.7 "Errors (T269)", T281 and its report, `src/db/index.ts`, `board-canvas.tsx` around lines 315 and 540, and `src/lib/sentry/options.ts` first.

## Scope

**In**

- **LUDWIG-5: the pool survives a dropped connection.** Give the pool an `error` listener, so an idle connection closed by Neon or by a suspended instance is discarded and the next query takes a fresh one. Confirm the behaviour against the `pg` documentation for the installed version before writing it. Decide whether the listener reports to Sentry: a dropped idle connection is routine with a serverless database, so the default is no report, and a query that fails still reports through the request that ran it. Check the other long-lived pools the app itself opens (not `scripts/dev/`) for the same gap.
- **LUDWIG-4: a card always has a sheet.** Find how `cards` can name an index the group lacks: a group that changed while the cards from the previous one were still in state, a pile with fewer sheets than the board's card count, or a board turned before its group loaded. Fix the cause where the two go out of step, not with a filter at line 544 alone. A regression test at the model level (`board-model.test.ts` or beside it) with the state that produced it.
- **LUDWIG-6: say what it was.** Look for our own cause first: anything on the gears solve page, the solve chrome or the shell that removes or moves a DOM node outside React (portals, `motion` layout animations, the bullet-hole transition, `innerHTML`, manual `appendChild`). Then try the outside cause: load the page in Edge or Chrome, translate it, and play until a re-render removes translated text. Record which reproduced.
  - If it is ours, fix it.
  - If it is translation, harden the places where it bites on solve pages: a conditionally rendered bare text node beside other children is what breaks, and wrapping that text in an element is the fix. Do not set `translate="no"` on the document: a player who wants the page translated should get it.
  - If neither reproduces, say so, leave the code alone, and leave the issue open with a note on what was tried.
- **What the player saw.** For LUDWIG-4 and LUDWIG-6, check the error state that boundary shows: it must offer a way on (T281 fixed this for cut streams; confirm these two paths reach the same kind of state).
- Resolve each issue in Sentry once its fix is deployed (the orchestrator does this, with the Sentry tools). An issue left unexplained stays open.
- SPEC: one sentence in §7.3 on the pool's `error` listener and why it exists; §7.7 only if a filter or a hardening rule was added.

**Out**

- Tracing, replay, breadcrumbs or user ids in Sentry (SPEC §7.7 rules them out).
- Filtering any of the three by message. Each is fixed or explained, not hidden.
- Retry logic around queries. The pool replaces a dead connection by itself once the error no longer crashes the process.

## Notes

- Sentry holds no breadcrumbs for these events, by design. Vercel's runtime logs on Hobby last about an hour, so they are gone for all three; reproduce instead.
- LUDWIG-5 locally: start a query-free pool against the local Postgres, end its backend with `select pg_terminate_backend(pid)` from another session, and watch the process. Before the fix it exits on an unhandled `error`; after, it carries on and the next query succeeds.
- Both LUDWIG-4 events are from iPhones on the landing page, where the board sits in the hero. A slow first load, or the board turning while faces are still being drawn, is the likely window. The desk specs are `@visual` and do not run in CI (INSTRUCTIONS §2.1): run them locally.
- React's own guidance on the `removeChild` class of error is that it comes from DOM changed behind React's back; a long-standing React issue documents the translation case and the wrap-in-an-element fix.

## Acceptance criteria

- [ ] **AC1**: An idle pooled connection closed by the server no longer ends the process, and the next query succeeds.
  - _Verify (cli):_ a script (or a `db` project test) opens the pool, runs one query, terminates that backend with `pg_terminate_backend`, waits, and runs a second query: exit code 0 and both results printed. The same script on `main` exits with the unhandled error.
  - _Verify (code):_ `git grep -n "new Pool(" -- src` and each result has an `error` listener.
- [ ] **AC2**: No state of the board hands `usePinned` an undefined sheet, and the report says which state did.
  - _Verify (unit):_ the regression test fails on `main` and passes on the branch.
  - _Verify (browser):_ the landing at 390px, with the board turned as early and as fast as the controls allow, on the `iphone` project: no page error, the board draws. `pnpm test:e2e:visual` for the desk specs passes.
- [ ] **AC3**: The report says what LUDWIG-6 was, or what was tried without reproducing it, with the evidence.
  - _Verify (browser):_ the reproduction steps and their result; if a fix was made, the same steps after it with no page error.
- [ ] **AC4**: A player who meets either browser error sees an error state with a working way on.
  - _Verify (browser):_ force each error (a thrown error in the board's hook and in the solver, in a dev-only run), screenshot the state, and follow its action.
- [ ] **AC5**: After the deploy, LUDWIG-4 and LUDWIG-5 are resolved in Sentry, and LUDWIG-6 is resolved or carries a note.
  - _Verify (deploy):_ Sentry `search_issues` with `is:unresolved` for the project.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
