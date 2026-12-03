---
id: T206
title: "Daily Mini crossword: the authoring pipeline and the first 30, for the user to judge"
milestone: M11
epic: E15
depends_on: [T205]
migrations: false
requires_human: true
preview: false
spec: ["SPEC §2.3", "SPEC §4.6", "SPEC §10 decision 6", "docs/research/crossword-grids.md"]
skills: []
---

# T206: Daily Mini crossword: pipeline and first 30

## Context

The crossword is among the most visited types and the library has 13, five of them Minis. The user wants a daily crossword with a year written ahead. A year is 365 grids and about 7,000 clues, far more than has been hand-made so far, so this ticket builds the tooling that makes a Mini cheap to produce and proves the quality on 30 before T207 writes the rest. The user judges those 30.

## Scope

**In**

- **Filler**, `scripts/dev/fill-crossword.ts`: given a seed, fills a Mini grid (the 11x11 standard in `src/puzzles/crossword/standards.ts`) from `content/words.txt`, restricted to an allow-list of words a general solver knows. It emits a content file skeleton with empty clues. Deterministic for a seed.
- **The allow-list:** `content/words.txt` has 46,337 words, many obscure. Build a scored subset (source and licence stated in the file's header and `content/words.COPYRIGHT`) and fill from it. A Mini should have no word a keen solver would call unfair.
- **The repeat rule.** `pnpm content:audit-words` fails when two crosswords share an answer of four or more letters. A year of Minis cannot meet that against a general vocabulary. Replace it, for dailies only, with a window: no answer of four or more letters repeats within 60 days of dailies, nor between a daily and a curated crossword. Curated crosswords keep today's rule among themselves. Record the change in `docs/research/crossword-grids.md`.
- **Clues:** written by the implementer for each filled grid, original (SPEC §10 decision 6), in the plain Quick register the existing Minis use, British spelling, one clue per entry with its enumeration. No clue text reused between puzzles.
- **A clue lint** in `verifyCrossword` or the audit: a clue must not contain its answer or a word sharing its root, and no two clues in the library are identical.
- **30 Minis** in `content/crossword/`, each with `daily` (T205) on consecutive dates starting the Monday after this ticket is expected to merge, a title, and a difficulty of 1 to 3 that agrees with the grader where one applies.
- **Review sheet** `content/crossword/DAILIES-REVIEW.md`: per puzzle, the date, the grid as text, and every clue with its answer, so the user can read all 30 without opening the app.
- SPEC §2.3: the daily Mini.

**Out**

- The other 335 (T207).
- Daily Quick or Cryptic crosswords.
- Themed or dated content (a Christmas Mini). Plain puzzles only, so dates can be shuffled.
- Any model call at build or run time. The filler is a script; the clues are authored text in the files.

## Notes

- **Titles (user, 2026-12-03):** each daily gets its own short name in the house style of the hand-written puzzles, not "Daily <date>" (the shelf already shows the date). A title must not give away an entry; reuse the anagram hint-leak rule from T208 for titles.
- Read how the existing five Minis were made and judged: `docs/tickets/reports/T158.md`, `docs/tickets/done/T135-crossword-content-polish.md`, `scripts/dev/crossword-metrics.mts`, `scripts/audit-words.ts`.
- Clue quality is the risk, not the grid. Bad signs to hunt before handing over: a definition that fits several words equally, crosswordese, a clue that needs a proper noun the solver cannot be expected to know, an abbreviation not signalled.
- `requires_human`: the user reads the review sheet and either approves the standard for T207 or lists what to change. T207 does not start before that.

## Acceptance criteria

- [ ] **AC1**: The filler is deterministic and its output meets the Mini standard.
  - _Verify (unit + cli):_ a test fills two seeds twice and gets identical grids; `pnpm puzzles:verify` passes on every generated file.
- [ ] **AC2**: Every answer in the 30 is in the allow-list, and the allow-list's source and licence are recorded.
  - _Verify (cli + code):_ a script check prints zero answers outside the list; `content/words.COPYRIGHT` names the source.
- [ ] **AC3**: The windowed repeat rule is enforced and the old rule still holds between curated crosswords.
  - _Verify (unit + cli):_ audit tests cover: a repeat 59 days apart fails, 61 days apart passes, a daily sharing with a curated crossword fails, two curated sharing still fails. `pnpm content:audit-words` exits 0 on the tree.
- [ ] **AC4**: The clue lint catches an answer in its own clue and a duplicated clue.
  - _Verify (unit):_ tests for both, and for a clue sharing only a root with its answer.
- [ ] **AC5**: 30 Minis are dated on consecutive days and hidden until their dates.
  - _Verify (cli + db):_ after `pnpm db:seed`, `select count(*), min(d.date), max(d.date) from daily_puzzles d where d.type_key = 'crossword'` returns 30 and a 30-day span with no gap; a future one's URL returns 404.
- [ ] **AC6**: One Mini plays end to end from the daily shelf on a phone and on desktop.
  - _Verify (browser):_ with the date set so one is live, open it from the Daily shelf at 390px and 1280px, fill it from the review sheet, and reach the solved stamp. No console errors.
- [ ] **AC7**: The review sheet covers all 30 and the user has approved the standard.
  - _Verify (code + human):_ the sheet has 30 sections; the report records the user's verdict and any changes asked for.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
