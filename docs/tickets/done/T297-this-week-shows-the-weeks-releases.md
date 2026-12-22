---
id: T297
title: "This Week shows everything that came out this week: the pair, the dailies, new puzzles in the Collection, the trail and the print pack"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.4"]
skills: []
---

# T297: This Week shows the week's releases

## Context

`/this-week` shows only the weekly pair from `content/weekly.ts` (`getWeeklySchedule`, `src/lib/data/weekly.ts`). Every week from the end of September to the end of December draws that pair from three types, crossword, spot the difference and anagram, and the puzzles in it were all published on 1 October, though the page promises "two new puzzles every Monday". Meanwhile the things that really are released each week appear nowhere on it: eight kinds of daily and the daily gear diagram, new library puzzles (the ones that carry a New marker), the trail's steps in season, and the weekly print pack. The page was also the most-visited page after the home page and the Collection before the trail opened, and visits to it have fallen since.

## Scope

**In**

- The page becomes the week's releases, in sections, each shown only when it has something:
  - **This week's pair**, as now.
  - **Today's dailies**, every kind, with a way back through the week's earlier days (Monday to today; never a future day).
  - **New in the Collection:** puzzles whose `publishedAt` falls in the week, by the same rule as the New marker (`src/config/new-puzzles.ts`), never a hidden, drawer or case-file puzzle, never a locked trail step.
  - **The Snowed-In Case** while it runs: the steps open so far and a link to `/snowed-in`. The section reads its dates from `src/config/trail.ts` and goes when the Desk's file goes.
  - **The print pack:** a link to `/print`.
- Solved and in-progress marks on every entry, as the Collection shows them, behind `<Suspense>` for the session.
- Earlier weeks stay reachable as now, showing their pair.
- **The schedule itself.** Rewrite the pairs from the current week to the end of March so no type appears twice in three weeks, drawing on every type that has published puzzles a newcomer can start, and so that no puzzle repeats one already used. Leave past weeks as they are. Where a week has a puzzle that is truly new that week, prefer it.
- The page's title, description and intro say what it now is; they no longer promise that the pair is new unless it is.
- SPEC §4.4 is updated to match.

**Out**

- A new table: the sections are reads over `puzzles`, the daily tables and the trail config. `weekly_puzzles` keeps its shape.
- The Desk's This Week pile and the print pack's contents, which read the same pair and keep doing so.
- Authoring new puzzles.

## Notes

- Session-independent sections use `use cache` with the tags the Collection and the dailies already use, so a midnight release shows without a deploy (T223).
- The page must show nothing dated after today in London, in any section. That is the one way this can leak an unreleased puzzle.
- `pnpm puzzles:verify` after the schedule change.

## Acceptance criteria

- [ ] **AC1**: On a seeded database with a pair, dailies, a puzzle published this week and the trail in season, the page shows all five sections; with none of the last three, it shows only the pair and the dailies.
  - _Verify (browser):_ Screenshots in both themes at 1280px and 390px for both states; no section heading without entries.
- [ ] **AC2**: Nothing unreleased appears: no future daily, no puzzle with a later `publishedAt`, no hidden or drawer puzzle, no locked trail step.
  - _Verify (unit):_ A `db` test on the data-access function with rows dated tomorrow, a hidden puzzle and a locked step asserts none is returned; with the clock at 23:59 and 00:01 London the day's daily flips.
- [ ] **AC3**: From the current week to the end of March no type repeats within three weeks and no puzzle is scheduled twice.
  - _Verify (unit):_ A test over `content/weekly.ts` asserts both, and that every scheduled puzzle exists and is listed.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0.
- [ ] **AC4**: The Desk's This Week pile and `/print` show what they showed before, for the new schedule's pair.
  - _Verify (browser):_ Both render the current week's pair; `e2e` specs for the print pack and the Desk pass.
- [ ] **AC5**: The page's wording and SPEC §4.4 describe what it shows.
  - _Verify (code):_ No "two new puzzles" claim remains unless true; the SPEC section lists the sections.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
