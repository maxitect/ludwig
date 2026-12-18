---
id: T279
title: "Play again hangs on the walker: the second visit to /play/<kind> in one sitting never picks a puzzle"
milestone: M10
epic: E14
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.7"]
skills: []
---

# T279: Play again hangs on the walker

## Context

User report (2026-12-18), installed app on Android: after solving a classic gear puzzle, "Another … puzzle" in the solved footer led, about nine times in ten, to the Play page with the walker and nothing else. Only a pull-to-refresh got a puzzle. An installed app on iOS has no way to refresh, so a player there is stuck. **High priority.**

Reproduced on `main` in a plain desktop browser, so it is not the service worker: load `/play/gears` (it lands on a puzzle), then navigate to `/play/gears` again on the client. The URL stays `/play/gears`, the page shows "Play / Gears" and the walker, and no pick is ever made.

Probable cause, to confirm first: `QuickPlay` (`src/components/play/quick-play.tsx`) guards its effect with a ref (`started.current === attempt`). With Cache Components the router keeps a left route's state, so on the second visit the component comes back with the ref already set, the effect returns early, `pickPuzzle` is never called and the state stays `picking`. The first visit in a sitting works, which fits "nine in ten" for someone playing several in a row.

`e2e/quick-play.spec.ts` "pressing play twice in one sitting" uses `page.goto` twice, a full load each time, so it never saw this.

Read SPEC §4.7, `src/components/play/quick-play.tsx`, `src/lib/actions/quick-play.ts`, `src/utils/quick-play-session.ts` and the Activity notes in `node_modules/next/dist/docs/` first.

## Scope

**In**

- Confirm the cause with a failing test before changing anything: a Playwright test that reaches `/play/<kind>` a second and a third time by client navigation (the solved footer's link after a real solve, and `router.push`), and fails on `main`.
- Fix it so every visit to `/play` or `/play/<kind>` makes a fresh pick, however the player arrives: link, back and forward, or a restored route.
- **A pick can never hang silently.** If no pick arrives, or `router.replace` has not changed the URL, within a set time (decide it; about 8 s), the page shows the existing failed state with "Try again", plus a plain link to the kind's own collection page. The walker is never the only thing on screen for good.
- Check the other pages that use the same once-only ref or effect pattern and could meet the same restored-state trap (grep for a `useRef` guard inside `useEffect` in client components under `src/app` and `src/components`). Fix those that are broken by it; list the ones checked in the report.
- SPEC §4.7: one line on the rule (a restored Play page picks again; a pick has a time limit).

**Out**

- Changing how a puzzle is picked (`pickQuickPlay`).
- Service worker changes, unless the investigation shows it plays a part.

## Notes

- The fix must hold with the state the router restores, so don't rely on the component mounting fresh. An effect that runs each time the page is shown, or a key that changes per visit, both work; pick the simplest that passes the test.
- An installed app has no reload button. Treat any screen that can only be left by reloading as a bug of this class.
- `preview: true`: the hang involves the router's cache, which behaves differently on Vercel (see T241's report).

## Acceptance criteria

- [ ] **AC1**: A test reproduces the hang on `main` and passes on the branch: three client-side visits to `/play/gears` in one sitting each land on a puzzle page.
  - _Verify (browser):_ the new test in `e2e/quick-play.spec.ts` fails with the fix reverted (paste the failure) and passes with it, on desktop, mobile and iphone projects.
- [ ] **AC2**: After a real solve, the solved footer's "Another … puzzle" link lands on a different unsolved puzzle, three times running, signed in and signed out.
  - _Verify (browser):_ a Playwright test solves a gears puzzle through the solver, presses the link, and repeats twice more.
- [ ] **AC3**: A pick that never returns shows "Try again" and a link within the time limit, and "Try again" then picks.
  - _Verify (browser):_ hold the `pickPuzzle` request with `page.route`, expect the failed state, release, press "Try again", expect a puzzle page.
- [ ] **AC4**: Other once-only effects were checked.
  - _Verify (code):_ the report lists the `grep` used and each hit with "safe" or "fixed", and why.
- [ ] **AC5**: The behaviour holds on the PR's preview, from the installed app's display mode.
  - _Verify (deploy):_ a headless browser with `display-mode: standalone` emulated plays three in a row on the preview through the footer link.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
