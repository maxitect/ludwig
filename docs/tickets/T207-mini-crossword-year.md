---
id: T207
title: "Daily Mini crossword: the rest of the year (335 more), in reviewed batches"
milestone: M11
epic: E15
depends_on: [T206]
migrations: false
requires_human: true
preview: false
spec: ["SPEC §2.3", "SPEC §4.6", "docs/research/crossword-grids.md"]
skills: []
---

# T207: Daily Mini crossword: the rest of the year

## Context

T206 built the pipeline and 30 Minis, and the user approved the standard. This ticket writes the remaining 335 so the daily Mini runs for a year from its first date.

## Scope

**In**

- 335 Minis in `content/crossword/`, dated on the days after T206's last, made with T206's filler, allow-list, repeat window and clue lint, to the standard the user approved (including every change they asked for, applied to these and noted in the report).
- Written in batches of about 50, one commit per batch, each batch passing `puzzles:verify` and `content:audit-words` before the next starts.
- `content/crossword/DAILIES-REVIEW.md` extended to all 365.
- **A sample for the user:** 20 puzzles chosen at random by a seeded script from the 335, listed at the top of the report for the user to read.

**Out**

- Changing the pipeline or the rules. If a rule cannot be met at this volume (the allow-list runs dry inside the repeat window), stop, report BLOCKED with the numbers, and do not loosen it alone.
- Quick or Cryptic dailies.

## Notes

- **Titles (user, 2026-12-03):** each daily gets its own short name in the house style of the hand-written puzzles, not "Daily <date>" (the shelf already shows the date). A title must not give away an entry; reuse the anagram hint-leak rule from T208 for titles.
- Push once, at the end: each push costs a full CI run (INSTRUCTIONS §3.1).
- If T205 reported that the seed step needs work before a year of dailies lands, that work must be merged first.
- Vary the grids: no two dailies within 14 days share a block pattern.

## Acceptance criteria

- [ ] **AC1**: The daily Mini has 365 consecutive dates.
  - _Verify (db):_ after `pnpm db:seed`, the crossword rows of `daily_puzzles` number 365 and `max(date) - min(date)` is 364.
- [ ] **AC2**: Every puzzle passes the standard, the repeat window and the clue lint.
  - _Verify (cli):_ `pnpm puzzles:verify` and `pnpm content:audit-words` exit 0.
- [ ] **AC3**: No block pattern repeats within 14 days.
  - _Verify (cli):_ a script check over the content files prints zero violations.
- [ ] **AC4**: The user has read the 20-puzzle sample and accepted it.
  - _Verify (human):_ the report lists the 20 slugs, the seed that chose them and the user's verdict.
- [ ] **AC5**: Build and CI time stay inside what T205 measured as acceptable.
  - _Verify (cli):_ the report gives `db:seed` and `puzzles:verify` wall times after the content lands.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
