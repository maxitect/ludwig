---
id: T315
title: "The Missing Moon: five puzzles and the case file, held until a date is set"
milestone: M12
epic: E16
depends_on: [T314]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6.3"]
skills: ["zod4"]
---

# T315: The Missing Moon: five puzzles and the case file, held until a date is set

## Context

The second case's content. The design is [new-year-case.md](../../research/new-year-case.md). Read `.private/new-year-case-ending.md` in the main checkout first: it holds the report's text and the answers each puzzle must give. If that file is missing, stop and say so.

## Scope

**In**

- Hidden puzzles: the label (`anagram`, at `right-bottom`) and the case's four at positions 1 to 4: `keyword`, `logic-grid`, `cctv-maze`, `gears`.
- `content/desk.ts`: the case file with its five opening and four revealed paragraphs, word for word from the private file, the single stand-in closing paragraph, and the jam on `right-bottom` with its message.
- Every one takes `publishedAt` from `src/config/second-case.ts`, which stays `null` (type `publishedAt` as `Date | null`).
- A test that no unseen path reaches the maze's exit from the front hall square: `shortestUnseenPaths` with the start moved there gives a count of 0. The test also asserts that the hall square is itself unseen, since the function gives 0 for a start in view and would prove nothing.
- A test that fails if the committed date is not `null` while the stand-in paragraph is present.

**Out**

- The closing paragraphs and the date (T318). The drawings (T316, T317).

## Notes

- Puzzle answers in content files are accepted as public. The culprit, the motive and the hiding place are not: no `sourceNote`, `reviewNote`, `workings`, title, brief, test name, commit or report may state or hint at them. The report's paragraphs are published without comment on what they prove.
- The museum's and the four suspects' names were checked against real ones in Cambridge by T301. Check only names this ticket adds.
- Gears: generate with the gear generator at its easy preset. Keep the logic grid at four by three or smaller.
- The repository is public. Nothing from `.private/new-year-case-ending.md` except what this ticket is told to publish goes into a file, commit, pull request or report.

## Acceptance criteria

- [ ] **AC1**: Every file passes, with one solution each.
  - _Verify (cli):_ `pnpm puzzles:verify` passes for all five and the desk file.
- [ ] **AC2**: The answers are those the private file asks for, and the solution follows from the report and the answers alone, with every puzzle in the folder needed.
  - _Verify (code):_ A reviewer with the private file checks each in turn, and tries to make the case fit each of the other three. The report says PASS or FAIL without quoting it.
- [ ] **AC3**: With the date `null` nothing shows: no jam, no folder, no solve page.
  - _Verify (browser):_ Seed, open `/desk`: the bottom right drawer is an ordinary empty drawer; each new solve URL is a 404; the sitemap has none.
- [ ] **AC4**: With `SECOND_CASE_DATE` in the past the drawer is jammed, frees on the label's solve, and the report unfolds after each solve.
  - _Verify (browser):_ Walk it on a build seeded with the override, on the plain Desk's list.
- [ ] **AC5**: No held-back text is in the diff or the commits.
  - _Verify (cli):_ `git log -p origin/main..` searched for each phrase of the private file's solution and closing paragraphs finds none.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
