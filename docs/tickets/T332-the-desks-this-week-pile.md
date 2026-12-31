---
id: T332
title: "The Desk's This week pile holds the week's releases, not only the pair"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §3", "SPEC §4.4", "SPEC §6.3"]
skills: []
---

# T332: The Desk's This week pile

## Context

T297 made `/this-week` show everything released since Monday, and left the Desk's This week pile on the weekly pair alone. So the Desk still shows two puzzles under the same name (user, 2026-12-31).

The Desk already has a separate **Today** pile with every daily dated today (about ten). That stays as it is, and it is the answer to "a board for today". What is missing is the rest of the week.

## Scope

**In**

- **This week holds, in this order:**
  1. the week's pair, solved or not;
  2. puzzles new in the Collection since Monday (`added` from `getWeekReleases`);
  3. dailies from earlier days this week that the player has not solved, newest day first.
- **Today's dailies are not repeated in it.** They are in the Today pile. A puzzle appears once in the pile.
- **At most `MAX_SHEETS` (14) sheets.** By Sunday the week has about sixty earlier dailies, and each sheet's preview is rendered on the page and rasterised. The pair and the new puzzles are kept first; the dailies fill what is left.
- **The way to the rest:** a link to `/this-week` in the plain shelf's heading, as Continue has "Play anything", and in the hero's link list for the pile.
- The same pile in all three views: the desk, the easel's board (which pages its cards) and the plain shelves.
- An earlier daily shows its day where its title does not already carry a date.
- The empty line no longer speaks only of the pair.
- SPEC §3, §4.4 and §6.3 say what the pile holds.

**Out**

- The Today pile, `/this-week`, the print pack and `/api/week-set`.
- A fifth pile, or any change to how piles are laid out or drawn.
- The trail's steps: the case file on the Desk is their place.

## Notes

- Reuse `getWeekReleases` (`src/lib/data/this-week.ts`). It is cached until London midnight and returns nothing dated after today. Do not write a second query for the same rows.
- Choosing and ordering the sheets is a pure function with unit tests. The solved marks come from the `getSolvedPuzzleIds` call `getDesk` already makes, widened to the new ids.
- On a Monday there are no earlier dailies, so the pile is the pair and anything new.
- `ScenePreviews` renders every sheet's thumbnail. Compare the Desk's HTML size before and after on a full week, and put both in the report.

## Acceptance criteria

- [ ] **AC1**: The pile holds the pair, then new puzzles, then unsolved earlier dailies newest first, with no duplicates, none of today's dailies and at most 14 sheets.
  - _Verify (unit):_ tests on the pure function for a Monday, a Thursday and a Sunday, with some dailies solved and with a pair puzzle that is also new.
- [ ] **AC2**: Nothing unreleased or hidden appears.
  - _Verify (db):_ a test with a daily dated tomorrow and a hidden puzzle finds neither in the Desk's week.
- [ ] **AC3**: The desk, the easel and the plain shelves show the same puzzles in the same order, and each has a link to `/this-week`.
  - _Verify (browser):_ on a database seeded to midweek, screenshots of the pile on the desk at 1440x900, the board at 390x844 and the plain shelf at both sizes, in both themes. The easel pages through every card.
- [ ] **AC4**: The Today pile still holds every daily dated today.
  - _Verify (browser):_ the same run; its count matches `daily_puzzles` and the gear diagram for the day.
- [ ] **AC5**: SPEC describes the pile.
  - _Verify (code):_ §3, §4.4 and §6.3 agree with the code.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes, with the `desk-scene` and `desk-board` specs run.
