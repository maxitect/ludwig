---
id: T196
title: Audit E2E shard time and cut the slow shard down (landing-walls first)
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["PLAN §5.3"]
skills: []
---

# T196: Audit E2E shard time and cut the slow shard down

## Context

On T185's full CI run (run 46619872662, 2026-12-01) the three `e2e` shards took 9m, 12m and 21m49s. Shard 3 alone ran past `ticket:merge`'s 20-minute wait, so the merge failed with "checks still pending" although nothing was wrong. The user called this "not normal" and wants it cut down (2026-12-01).

Each shard's Playwright summary on that run:

| Shard | Wall time | Tests | Slowest file |
|---|---|---|---|
| 1/3 | 6.5 min | 402 passed | `[desktop] e2e/desktop-layout.spec.ts` 5.5 min |
| 2/3 | 10.2 min | 345 passed | `[desktop] e2e/landing-walls.spec.ts` 9.9 min |
| 3/3 | 14.5 min | 233 passed, 67 skipped | `[mobile] e2e/landing-walls.spec.ts` 13.6 min |

`e2e/landing-walls.spec.ts` (about 1000 lines, 20 tests, frame-sampling loops with `waitForTimeout`) is the long pole on two shards: one file on one worker sets the floor for its shard however the rest is split. `desktop-layout.spec.ts` is the next largest.

## Scope

**In**

- Measure: per-file and per-test durations for every project across the three shards on a full run (Playwright JSON or blob reporter, or the job logs), plus the fixed per-shard setup cost (install, browsers, migrate, seed, build, `next start`). Record the table in the report.
- Find why `landing-walls` takes 10 to 14 minutes: real-time waits for the landing's camera sequence, per-frame sampling, repeated full-page loads, or running on projects where it adds nothing. Cut it hard without losing what it guards (the T167, T171 and T140 landing requirements): for example shorter or virtual time (Playwright clock), fewer sample points, one load shared by several assertions, running it on desktop only where mobile repeats the same check, or splitting the file so its tests spread across workers and shards.
- Do the same for `desktop-layout.spec.ts` if it is still a long pole afterwards.
- Balance the shards: check how `--shard` splits (by file unless `fullyParallel`), whether `fullyParallel` or splitting large files evens them out, and whether the worker count per runner is right.
- Make `ticket:merge`'s check wait match the new reality: it should not fail a healthy run.

**Out**

- Dropping coverage of a landing requirement or a puzzle type. Every guarded behaviour stays guarded; say in the report where a check moved.
- The CI job structure outside `e2e` (`changes`, `validate`, `unit`, `db`).

## Notes

- Shard selection and spec naming live in `scripts/ci-changes.mts`; keep type-prefixed spec names so selection still works.
- Local runs don't reproduce CI timing; take the numbers from CI runs (`gh run view --job <id> --log`, or upload the Playwright report as an artifact).

## Acceptance criteria

- [ ] **AC1**: The report has a per-file timing table for a full run before and after, per shard and project.
  - _Verify (cli):_ the table cites the CI run IDs it came from.
- [ ] **AC2**: On a full run (push to `main`, or a PR touching shared code), the slowest `e2e` shard finishes in under 10 minutes, and no shard takes more than 1.5× the fastest.
  - _Verify (cli):_ `gh run view <id> --json jobs` shows the shard durations.
- [ ] **AC3**: `landing-walls.spec.ts` guards the same landing requirements as before.
  - _Verify (cli):_ the report maps each old test to the test that now covers it; the spec passes on desktop and mobile in CI.
- [ ] **AC4**: Gates pass, and CI on the PR is green on a full run.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0; `gh pr checks` all pass.
