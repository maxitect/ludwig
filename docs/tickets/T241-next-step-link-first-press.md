---
id: T241
title: The link to the next trail step does nothing on its first press
milestone: M9
epic: E13
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §5.3"]
skills: ["/fix"]
---

# T241: The link to the next trail step does nothing on its first press

## Context

On a Vercel preview with the trail released (`trail-preview`, found 2026-12-04, also on the 2 December build), after reaching a step by client navigation from `/snowed-in` and solving it, the first press on the link to the next step does not navigate. The second press does. Players would meet it from 20 December.

## Scope

**In**

- Find the root cause and fix it, for every onward link it affects (the solved footer's "Next clue", "Make the accusation", and the step links on the landing after "The case file"). Check whether "Next in volume" outside the trail does the same.
- A test that fails without the fix.

**Out**

- Any change to the landing's design (T242).

## Notes

- A PR's own preview does not release the trail. To check on a released deployment, merge the ticket branch into `trail-preview` as `docs/research/snowed-in-case.md` describes (commit message containing `[preview]`). Its protection is passed with the automation bypass header. Change no Vercel setting.
- Observed: the press starts an RSC request (`?_rsc=…`, 200, `x-vercel-cache: HIT`, `text/x-component`), the URL never changes, and in headless Chromium the request often ends `net::ERR_ABORTED`. A prefetch of the same route is aborted at the moment of the solve.
- Seen in a full signed-out run on six onward links. Starting with a direct load of step 1, the first "Next clue" worked.
- `e2e/accusation-trail-playthrough.spec.ts` passes in CI against a local production build, so reproduce against a preview (`PLAYWRIGHT_BASE_URL`, bypass header in `playwright.config.ts`) before assuming a local build shows it. Establish whether production is affected using any production flow with the same shape.
- Read the Next.js 16 guides in `node_modules/next/dist/docs/` on prefetching and Cache Components. T173 and T190 fixed related prefetch faults.

## Acceptance criteria

- [ ] **AC1**: The root cause is stated with evidence.
  - _Verify (browser):_ a trace or request log from the failing preview, and the mechanism that explains it.
- [ ] **AC2**: Every onward link in a full trail run navigates on its first press.
  - _Verify (deploy):_ `e2e/accusation-trail-playthrough.spec.ts` against a preview of the fix with the trail released passes, with single presses, five runs in a row.
- [ ] **AC3**: A regression test fails without the fix.
  - _Verify (unit or browser):_ its output before and after.
- [ ] **AC4**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
