---
id: T201
title: Speed up the slowest non-property unit test files
milestone: M5
epic: E1
depends_on: [T200]
migrations: false
requires_human: false
preview: false
spec: ["PLAN §5.3"]
skills: []
---

# T201: Speed up the slowest non-property unit test files

## Context

T200 cut the generator property suites from 100 to 40 seeds per difficulty. On its PR run (46889746999) the unit jobs took 3m32s to 5m34s. About 310 s of CI file time now sits in a handful of ordinary test files that T200 left alone. These figures come from the timing table that `scripts/unit-timing.mts` prints in each unit job log.

| File | CI time |
|---|---|
| `src/puzzles/reverse-chess/goal-chains.test.ts` | 84 s |
| `src/puzzles/futoshiki/generate.test.ts` | 68 s |
| `src/puzzles/sudoku/grade-variants.test.ts` | 52 s |
| `src/puzzles/sudoku/generate.test.ts` | 43 s |
| `src/puzzles/gears/generate.test.ts` | 22 s |
| `src/puzzles/reverse-chess/forward-moves.test.ts` | 21 s |
| `src/puzzles/reverse-chess/proof-search.test.ts` | 20 s |

The user asked for this ticket on 2026-12-02. The unit shard count stays at 3: the user accepted the current split, where shard durations are 235 s, 309 s and 192 s.

## Scope

**In**

- For each file in the table, find what costs the time (exhaustive searches, repeated expensive setup, large fixtures, duplicated checks) and cut it without losing what it guards. Options:
  - share setup across tests;
  - use smaller or fewer fixtures;
  - drop cases that duplicate `puzzles:verify`, which the `db` job already runs over every content file;
  - split a long file so Vitest can run its parts in parallel.
- Re-measure on CI with the existing timing table, before and after.

**Out**

- The property suites (T200).
- The shard count (left at 3 by the user).
- Engine performance work for production. If a test is slow because the engine is slow, say so in the report and leave the engine alone unless the fix is trivial and safe.

## Notes

- Run local measurements with nothing else running.
- The user pays for Actions minutes: push code as few times as possible.

## Acceptance criteria

- [ ] **AC1**: The report has before and after CI times for each file in the table.
  - _Verify (cli):_ the unit job logs of this PR's run print the timing table; compare it with run 46889746999.
- [ ] **AC2**: The unit jobs' summed minutes drop, measured.
  - _Verify (cli):_ `gh run view <PR run> --json jobs` against run 46889746999, in the report.
- [ ] **AC3**: No check is lost.
  - _Verify (cli):_ the test count before and after, with every removed or merged test's new home named in the report.
- [ ] **AC4**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
