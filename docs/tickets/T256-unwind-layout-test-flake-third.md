---
id: T256
title: The Reverse Chess unwind layout test still times out on the check POST under gate load, after T220 and T228
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.1"]
skills: []
---

# T256: The Reverse Chess unwind layout test still times out under gate load

## Context

`e2e/desktop-layout.spec.ts` › "journeys at 1280x650 › Reverse Chess unwind: play, check, solved in view" (`@visual`, local gates only) has been fixed twice. T220 put a late stamp chunk behind a Suspense boundary. T228 found that a single `next start` process with a DB pool of 5 answers check POSTs late under load, and gave the test a 45 s `waitForResponse` on the check POST.

On 2026-12-09 it still failed under gate load. It timed out waiting for the check's POST in 2 of 7 full `@visual` runs in T249's review (on `next` 16.5.1), in 1 of 2 runs on the patched 16.3.7 build, and once in the T236/T245 stack's gates, where a rerun passed with no code change. It passes 16 of 16 alone. The `next` upgrade did not cause it. Each failure costs a gate rerun of about 10 minutes.

T228's reading may be incomplete: a POST still pending after 45 s is more than queueing behind a pool of 5. Either the request is never sent (the Check press lands before the solver is hydrated or enabled, or a pending autosave or navigation swallows it), or the server never answers it.

## Scope

**In**

- Capture a failing run's Playwright trace and the server log under gate load (`pnpm ticket:gates`, or T220's stress set-up of 14 workers plus 10 to 14 CPU hogs), and read them before changing anything. Establish whether the POST is never sent, sent and never answered, or answered after the timeout.
- Fix the cause:
  - In the app if the press can be lost or the action can hang (for example the Check button enabled before hydration, or `checkAnswer` waiting on a pooled connection held by something else). Pin it with a test.
  - In the test if only the test is wrong: wait on the state the press needs (the solver hydrated, the Check button enabled, the request sent) rather than a longer timeout.

**Out**

- Other journeys in the file, unless they share the cause.
- The DB pool size in production (`src/db/index.ts`), unless the trace shows it is the cause. If so, report it before changing it.

## Acceptance criteria

- [ ] **AC1**: The report names the cause, with the trace and server log of a failing run.
  - _Verify (cli):_ the trace path, the log excerpt and the reading are in the report.
- [ ] **AC2**: The test passes 20 of 20 under T220's stress set-up on the fixed build.
  - _Verify (cli):_ `--repeat-each` output in the report.
- [ ] **AC3**: Two consecutive `pnpm ticket:gates` runs that include `e2e/desktop-layout.spec.ts` pass with no rerun.
  - _Verify (cli):_ both print `GATES PASS`, and their e2e lines list `e2e/desktop-layout.spec.ts`.
