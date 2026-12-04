---
id: T243
title: "A trail step's back link returns to the case file, not the puzzle type's page"
milestone: M9
epic: E13
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §5.3"]
skills: ["/fix"]
---

# T243: A trail step's back link returns to the case file

## Context

User report (2026-12-04, on the released `trail-preview`): opening a step from `/snowed-in` and pressing the solve page's back link goes to the puzzle type's page (for example "Back to Acrostic"), not back to the case file.

Cause, from reading the code: `SolveChrome` passes `caseFile ? null : launchOrigin` to `backTarget` (`src/components/puzzle/solve-chrome.tsx`), so a trail step always falls back to its type page. `/snowed-in` is also not a launch page in `src/utils/launch-origin.ts` (`hubLabels`). T194's audit already noted "trail headers still say Back to <type> with the library category".

## Scope

**In**

- On a trail step (`caseFile` set), the back link goes to `/snowed-in` with the label "Back to the case file", whether the step was reached from the landing, from another step's "Next clue", from the Desk's file (T239), or by a direct load. Both the full link and the touch icon link (with its `aria-label`).
- `prefetch={false}` on it (T241).
- Arriving back on `/snowed-in` lands on the open file (T242's `case-file-open` memory for the sitting), not the closed cover.
- A test that fails without the fix: a unit test on the back target and an e2e step in the trail spec that presses back from a step and lands on `/snowed-in`.

**Out**

- Back links on non-trail solve pages (T223 behaviour unchanged).

## Acceptance criteria

- [ ] **AC1**: From each way of reaching a trail step listed in Scope, the back link reads "Back to the case file" and lands on `/snowed-in` with the file open.
  - _Verify (browser):_ A spec run against a local build with `TRAIL_AIR_DATE` released, desktop and mobile projects.
- [ ] **AC2**: Non-trail solve pages keep T223's back targets.
  - _Verify (unit):_ `launch-origin.test.ts` and `solve-chrome.test.tsx` pass, with a new case for a trail step.
- [ ] **AC3**: It holds on a released preview.
  - _Verify (deploy):_ Merge into `trail-preview` with a `[preview]` commit (no force-push) and press back from step 1 and step 2.
- [ ] **AC4**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
