---
id: T221
title: Seed skips content files that have not changed since the last seed
milestone: M11
epic: E15
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.6"]
skills: []
---

# T221: Seed skips content files that have not changed since the last seed

## Context

Every Vercel build runs `pnpm db:seed`, which upserts every content file one transaction at a time (`scripts/seed.ts` calling `upsertPuzzle` in `src/lib/data/puzzle-upsert.ts`). T209's review measured that the 365 chess-problem dailies alone add about 41 s to every production build on Neon, not just the first. T208's 365 anagram dailies and T206/T207's crosswords will add the same again. T205 set a 60 s budget for the seed's added cost. With two or three years of authored dailies the seed alone would pass it, and Vercel build minutes grow on every push to `main`.

## Scope

**In**

- Make the seed skip a content file whose stored puzzle already matches it. Compare against what is in the database, not a cache file or a build artefact, so a fresh database, a preview branch and production all stay correct. A file that changed, a new file, or a puzzle whose stored rows differ in any way is upserted as now.
- Pick the cheapest sound comparison and record why in the report. Options: one batched read per type that loads the stored rows a file would write and compares them in memory, or a content hash stored in an existing or new column. A new column needs a migration and must not break 3NF: a hash of the row's own columns is derived data, so check `.claude/rules/database.md` before choosing it.
- Keep the removal check (T079) and the authored-daily date moves (T205) exactly as they are.
- Print the skipped count per type in the seed summary.

**Out**

- Changing what `puzzles:verify` checks or how fast it runs.
- The generated daily top-up (`puzzles:top-up-dailies`), which already skips existing dates.

## Notes

- Seeding must stay idempotent. The `db` integrity tests that cover the seed (T072, T073, T079, T205) must pass unchanged.
- Measure on a scratch Neon branch copied from `main`, as T205 did (it expires on its own). Measure the production-sized content set before and after: first seed, then a re-seed with nothing changed, then a re-seed with one file changed.

## Acceptance criteria

- [ ] **AC1**: A re-seed with no content change writes no puzzle rows.
  - _Verify (db):_ a `db` test seeds twice and asserts the second run reports every file skipped and changes no row (compare `xmin` or a row snapshot).
- [ ] **AC2**: A changed field in one file updates exactly that puzzle on the next seed, for a field in the supertype, in a type's own table, and in a child table (for example a crossword clue).
  - _Verify (db):_ tests for each of the three.
- [ ] **AC3**: An unchanged re-seed on a Neon branch copied from `main` takes at least 30 s less than before, and the first seed is no slower.
  - _Verify (cli):_ timings before and after in the report, one run each on the same scratch branch.
- [ ] **AC4**: The PR's preview build log shows the seed summary with skip counts.
  - _Verify (deploy):_ `vercel inspect <preview-url> --logs` lines quoted in the report.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints PASS.
