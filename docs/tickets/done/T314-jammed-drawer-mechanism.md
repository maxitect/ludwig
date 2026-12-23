---
id: T314
title: "A jammed drawer: the fastening column, the jam and release rules, and the words for it"
milestone: M12
epic: E16
depends_on: [T301]
migrations: true
requires_human: false
preview: true
spec: ["SPEC §6.3", "SPEC §7.4"]
skills: ["db-trigger", "zod4"]
---

# T314: A jammed drawer: the fastening column, the jam and release rules, and the words for it

## Context

The first build step of the second case file. The design is [new-year-case.md](../../research/new-year-case.md). The drawer and its schema are under "The jammed drawer" and "What the mechanism needs"; the hold is under "Release and holding".

## Scope

**In**

- `desk_locks.fastening` (`lock` | `jam`, default `lock`) and the widened `desk_locks_place_check`, with its migration.
- `content/desk.ts` schema, `seed-desk.ts` and `verifyDesk`: a jam has exactly one condition, one key, and that key lies at the jammed drawer itself; never `under-pad`.
- `getDeskDrawers`: a shut jam sends its message and its key puzzle's card, nothing else. A jam whose key is unpublished is ignored. A case file with no published puzzle is not sent. The cached Desk content ends at London midnight (`untilLondonMidnight`).
- `getPuzzleLock` leaves the jam's own key open; the account export does not list a freed jam as a key held.
- `drawersReducer`: the pull count (client only, three to free the label, kept when another drawer is opened), so T316 and T317 share it.
- The copy changes named in the design, from one map by fastening.
- `src/config/second-case.ts`: the opening date (`null`), overridden by `SECOND_CASE_DATE` (declared in `src/env.ts` beside `TRAIL_AIR_DATE`). The released-trail e2e run also sets a past `SECOND_CASE_DATE`, in the gate (`scripts/dev/gates.ts`) and in CI (`.github/workflows/ci.yml`), and `scripts/ci-changes.mts` selects that run for the jam's specs.
- SPEC §6.3 and §7.4 updated.

**Out**

- The case's puzzles and report (T315). The drawings (T316, T317).

## Notes

- Stacked behind T309 and T306, which also carry migrations: generate this migration after theirs are on the base branch.
- No real jam exists until T315, so prove the rules with test fixtures.
- Follow T313 for the midnight cache.
- The repository is public. Nothing from `.private/new-year-case-ending.md` except what this ticket is told to publish goes into a file, commit, pull request or report.

## Acceptance criteria

- [ ] **AC1**: A shut jam sends its message and its key's card only, and opens once the key is solved, signed in and signed out.
  - _Verify (unit):_ db tests in `src/lib/data/desk-drawers.test.ts`: the payload holds no other title or slug from that drawer before the solve.
- [ ] **AC2**: A jam with an unpublished key, and a case file with no published puzzle, are not sent at all.
  - _Verify (unit):_ db tests for both, and for both after `publishedAt` passes.
- [ ] **AC3**: The database accepts a jam on a lower drawer and rejects a lock there, and a jam under the pad.
  - _Verify (db):_ Three inserts in `BEGIN; ... ROLLBACK;` with the constraint errors.
- [ ] **AC4**: `puzzles:verify` rejects a malformed jam.
  - _Verify (cli):_ A fixture content directory with a jam with no key, two conditions, or a key elsewhere exits 1.
- [ ] **AC5**: Existing locks behave as before and the words for a lock are unchanged.
  - _Verify (browser):_ `desk-drawers.spec.ts` passes unchanged.
- [ ] **AC6**: The preview migrates and seeds.
  - _Verify (deploy):_ Build log and Neon `run_sql` on the preview branch show `fastening`.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
