---
id: T220
title: Make the Reverse Chess unwind layout test reliable under load
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.1"]
skills: []
---

# T220: Make the Reverse Chess unwind layout test reliable under load

## Context

`e2e/desktop-layout.spec.ts` › "Reverse Chess unwind: play, check, solved in view" (puzzle `four-steps`, at 1280x650) fails intermittently with `getByTestId('solved-footer')` not visible after Check. It failed once on T204 (implementer and reviewer), once on T213, and in 3 of 5 full `pnpm ticket:gates` runs on T216, but passes alone and inside its own file. Every failure was in a full gate run on a busy machine. Each failure costs a gate rerun of several minutes, and the test gates every desktop layout change.

## Scope

**In**

- Find the cause: whether a take-back entered by `enterUnwind` is dropped or late under load (drag or keyboard input landing before the board is ready, an autosave or check racing the last move), whether Check runs before the position is final, or whether the footer arrives after the assertion's timeout. Capture a failing run's trace (`--repeat-each` under CPU load, or `taskpolicy`/`nice` contention) and read it before changing anything.
- Fix the cause. If it is in the app (a move lost under slow input), fix the app and add a test that pins it. If it is only in the test, make the test wait on the state it needs (the number of plies entered, the board's ready state), not on longer timeouts.
- Check the other Reverse Chess journeys in the same file for the same pattern and fix them the same way.

**Out**

- The sign-in rate limit tripping on repeated gate runs against one ticket database (seen on T216). Note it in the report if it gets in the way; don't change the limit.

## Notes

- `enterUnwind` and `expectSolvedInView` are helpers in `e2e/desktop-layout.spec.ts` (around line 255 for `expectSolvedInView`).
- T204 changed the solved footer (two links, a smaller stamp on narrow panels), but the failure was seen before T204's last fix too, so don't assume it caused this.

## Acceptance criteria

- [ ] **AC1**: The report names the cause, with the failing run's trace or log lines as evidence.
  - _Verify (cli):_ the report quotes the trace step where the run diverges from a passing one.
- [ ] **AC2**: The test passes 20 of 20 times under load.
  - _Verify (cli):_ `pnpm exec playwright test e2e/desktop-layout.spec.ts --project desktop -g "Reverse Chess unwind" --repeat-each 20` passes while another CPU-heavy job runs (for example a parallel `pnpm test --project unit`).
- [ ] **AC3**: No timeout in the fix is longer than the file's existing ones, and no `retries` are added.
  - _Verify (code):_ diff review.
- [ ] **AC4**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints PASS.
