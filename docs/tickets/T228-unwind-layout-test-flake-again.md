---
id: T228
title: The Reverse Chess unwind layout test still fails under gate load after T220
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.1"]
skills: []
---

# T228: The Reverse Chess unwind layout test still fails under gate load after T220

## Context

T220 fixed one cause of `e2e/desktop-layout.spec.ts` › "Reverse Chess unwind: play, check, solved in view" (`four-steps`, 1280x650) failing with `getByTestId('solved-footer')` not visible after Check: a late stamp chunk that blanked the footer, now behind a Suspense boundary. Its report left a second cause open: under heavy load, the check POST itself was still pending at 5 s.

On 2026-12-03 the test failed again in full `pnpm ticket:gates` runs that pick up the file:
- in 2 of 3 runs in T225's review;
- once in T227's implementation, then passing on a rerun with no code change.

It passes alone and inside its own file. Each failure costs a gate rerun of several minutes.

## Scope

**In**

- Capture a failing run's trace under gate-like load (the T220 report's stress set-up) and read it before changing anything. Establish whether the remaining failure is the check POST still pending, a dropped or late take-back, or something else.
- Fix the cause:
  - If the app is slow to answer a check (database, server action queueing, cold compile in `next start`), fix the app or show the pending state, and pin it with a test.
  - If it is only the test, make it wait on the state it needs (the check response, the `aria-busy` state of the Check button) rather than a longer timeout.

**Out**

- Other layout journeys, unless they share the cause.

## Acceptance criteria

- [ ] **AC1**: The report names the cause, with the trace of a failing run.
  - _Verify (cli):_ the trace path and the reading are in the report.
- [ ] **AC2**: The test passes 20 of 20 under the T220 stress set-up (14 workers plus 10 to 14 CPU hogs) on the fixed build.
  - _Verify (cli):_ `--repeat-each` output in the report.
- [ ] **AC3**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
