---
id: T258
title: Stop the bullet-hole click listener forcing a layout on every click, and steady the phone sign-in spec under load (low priority)
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.5"]
skills: []
---

# T258: The bullet-hole click listener, and the phone sign-in spec under load

**Low priority.** Two follow-ups from session forty-six (2026-12-09), both found while measuring T250 and T256. Neither blocks anything.

## Context

1. **The click listener.** `src/components/brand/bullet-hole-transition.tsx:64` adds a capturing `click` listener on `document` (`rememberOrigin`) that forces a style recalc and layout on every click anywhere on the site. On a 4x-throttled phone it costs about 11 ms a click, and it was most of what was left in T250's worst frame (the Casebook pick-up, `docs/tickets/reports/T250.md`). The transition only needs the origin of a click that starts a route change into the Collection (T123).
2. **The sign-in spec.** `e2e/sign-in-mobile.spec.ts` › "signs in with an existing account" (mobile and iphone) timed out on `waitForURL` in 2 of 5 `pnpm ticket:gates` runs during T256, with the machine at load ~50 from other agents. It passed alone and hasn't failed in CI (`docs/tickets/reports/T256.md`).

## Scope

**In**

- Read the click's origin without forcing layout: no reads of layout properties (`getBoundingClientRect`, `offsetX`/`offsetY` and the like) in the listener for clicks that don't start the transition. Keep the coordinates the listener needs (`clientX`/`clientY` need no layout), or only measure when the click's target is a link the transition handles.
- Capture a failing trace of the sign-in spec under load (`pnpm ticket:gates`, or T220's stress set-up of 14 workers plus 10 to 14 CPU hogs) and read it before changing anything. Establish whether the sign-in POST is slow, the redirect is lost, or the test waits on the wrong thing. Fix it in the app if a press can be lost (as T256 found for Check), otherwise in the test by waiting on the state the step needs rather than a longer timeout.

**Out**

- The bullet-hole animation itself and its look (T066, T123).
- Other specs that flake under load, unless they share the cause.

## Notes

- T256's pattern for presses before hydration: `src/utils/use-hydrated.ts` disables the control until hydrated, so Playwright's click waits for it.
- Don't measure frame time with polling `expect` inside the window: aria snapshots cost 25 to 40 ms at 4x CPU (T250).

## Acceptance criteria

- [ ] **AC1**: A click that doesn't start the bullet-hole transition causes no forced layout in the listener.
  - _Verify (browser):_ A Chrome performance trace at 4x CPU of a click on a non-link part of a solve page and of a Collection link: no `Layout` or `Recalculate Style` attributed to `rememberOrigin` for the first. Before and after numbers in the report.
- [ ] **AC2**: The bullet-hole transition into the Collection still starts from the clicked point.
  - _Verify (browser):_ The existing bullet-hole specs pass; a still of the transition from a card in both themes at 1280px and 390px.
- [ ] **AC3**: The report names the sign-in spec's cause, with a failing run's trace.
  - _Verify (cli):_ The trace path and the reading are in `docs/tickets/reports/T258.md`.
- [ ] **AC4**: The sign-in spec passes under load.
  - _Verify (cli):_ `e2e/sign-in-mobile.spec.ts` 20 times on mobile and iphone with 14 workers and 12 CPU hogs: 0 failures.
- [ ] **AC5**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ On the preview, sign in on a 390px viewport and click from the Collection into a type page; both behave as before.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
