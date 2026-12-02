---
id: T200
title: Cut the unit job's time, which now sets every CI run's wall time
milestone: M5
epic: E1
depends_on: [T198]
migrations: false
requires_human: false
preview: false
spec: ["PLAN §5.3"]
skills: []
---

# T200: Cut the unit job's time

## Context

After T198 the e2e shards take about 8.5 minutes, but they wait for the three `unit` shards, which took 6m56s to 8m17s on `main` run 46780772216 and 9m42s to 11m06s on T198's PR run 46852925344. So the run's wall time did not drop when e2e did. T198's reviewer found Vitest reports about 97% of each shard as test execution and about 18 s of setup, so the time is in the tests themselves. The user asked for this ticket (2026-12-02).

## Scope

**In**

- Measure per-file and per-test durations for the `unit` project on CI (Vitest JSON reporter or `--reporter=verbose` timings in the job log, printed like T196's e2e timing table), and on an otherwise idle machine locally. Put the slowest files in the report.
- Find the causes: generator or solver tests that search too much (uniqueness checks, difficulty grading), tests that should be in the `db` project, heavy jsdom component tests, slow imports. Cut them without losing what they guard: smaller fixtures, fewer iterations, sharing expensive setup, or moving exhaustive content checks to `puzzles:verify` (which `db` already runs) where they duplicate it.
- Rebalance the shard count and the split if the per-shard times differ a lot.
- Report before and after from `gh run view --json jobs`: unit job minutes and the run's wall time.

**Out**

- Deleting coverage. Every guarded behaviour stays guarded; say in the report where a check moved.
- E2E (T196, T198).

## Notes

- Run local measurements with nothing else running: on 2026-12-02 parallel agents pushed the load average to 16 to 19 and made local timings useless.
- The user pays for Actions minutes: push code as few times as possible.

## Acceptance criteria

- [ ] **AC1**: The report has a per-file timing table for the `unit` project from a CI run, before and after.
  - _Verify (cli):_ the job log of this PR's run prints the table.
- [ ] **AC2**: The unit job's minutes and the run's wall time drop, measured.
  - _Verify (cli):_ `gh run view <PR run> --json jobs` against `main` run 46780772216, in the report.
- [ ] **AC3**: No test was deleted without its check living on elsewhere.
  - _Verify (cli):_ the test count before and after, with every removed test's new home named in the report.
- [ ] **AC4**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
