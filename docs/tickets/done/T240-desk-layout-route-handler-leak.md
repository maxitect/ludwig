---
id: T240
title: The Desk layout spec's route handler outlives its page and fails the next test
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: []
skills: []
---

# T240: The Desk layout spec's route handler outlives its page and fails the next test

## Context

`holdScene` in `e2e/desk-layout.spec.ts` (T227) routes `**/_next/static/**/*.js`, fetches each script and reads its body to drop the three.js chunk. When the test ends while a fetch is in flight, `response.text()` throws `apiResponse.text: Response has been disposed`, and Playwright reports that error against whichever test runs next on the same worker.

Seen on 2026-12-03:
- in T228's review gate run, failing desktop-layout "fits 1440x800 › knights-knaves by-the-fire";
- in CI on PR #217 (T229), failing `e2e/desk-scene.spec.ts:362` "a wood texture that fails to load brings the shelves back" (run 47196182276, e2e 1/2), which blocked a merge until a rerun.

## Scope

**In**

- Make `holdScene`'s handler safe when its page or context closes mid-fetch: for example `page.unrouteAll({ behavior: "ignoreErrors" })` (or `"wait"`) before the test ends, or catch the disposed-response error inside the handler. Read the Playwright docs for `unrouteAll` and `route.fetch` first.
- Look for other `page.route` handlers in `e2e/` that read a fetched body the same way, and apply the same fix where the pattern matches.

**Out**

- Changing what the Desk layout spec asserts.

## Acceptance criteria

- [ ] **AC1**: The report names the cause and the fix, with the CI log line above.
  - _Verify (code):_ Read the report.
- [ ] **AC2**: `e2e/desk-layout.spec.ts` followed by another spec on the same worker passes 20 of 20 under load, with no "Response has been disposed".
  - _Verify (cli):_ `pnpm exec playwright test e2e/desk-layout.spec.ts e2e/desk-scene.spec.ts --workers=1 --repeat-each=20 --project=desktop` (adjust project names to the config), output in the report.
- [ ] **AC3**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
