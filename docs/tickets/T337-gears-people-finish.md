---
id: T337
title: "Gears people finish: find where a first-timer gets stuck, fix the first thing that stops them, and measure it"
milestone: M3
epic: E7
depends_on: [T292]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.5", "SPEC §5.2"]
skills: []
---

# T337: Gears people finish

## Context

The Gear Puzzle is one of the site's two flagships. Many people start one and few finish, on phones and desktop alike, and far fewer than for most other types (T285; the figures are private). The data cannot say why, because nothing records where a player stops. T292 rewrote the rules so that they say what the marks mean. Its author noted that finding the crank number still means stepping through and watching.

The user chose this from T285's plan (2026-12-31).

## Scope

**In**

1. **Play three as a stranger,** on a 390px phone and on desktop: `first-rehearsal`, `red-herring` and a recent daily. Use only what the page says. Write down, in order, each moment where the next thing to do is not clear, and what the player would try instead.
2. **Compare the one that people do finish.** One daily, 10 October 2026, is finished far more often than the rest. Say what is different about it: the number of gears, where the answer lies, how soon the count changes, how many crank numbers there are.
3. **One change, chosen from what 1 and 2 show.** Candidates:
   - a worked first step on the board, for a player who has never solved a gear puzzle: turn the crank once, slide once, see the count change;
   - feedback while searching that shows progress without giving the answer away;
   - "New to this? Start with an easy one" above the board, when the puzzle is of difficulty 3 or more and the player has solved none;
   - easier dailies, if the finished one is simply easier. The generator's stored dailies are frozen, so this means a new version for later dates.
4. **How it will be measured,** written in the report before the change ships: solves to starts for `gears`, for two weeks before and two weeks after, with the query. It needs enough starts to mean anything.

**Out**

- More than one change. Two at once could not be told apart.
- New tracking of what players do on the board.
- Sudoku and sightlines. They may have the same trouble, but on too few starts to be sure. The report says whether the finding would carry over.
- `gear-train`, which people do finish.

## Notes

- **The no-oracle rule holds (T059).** Nothing may tell a player that a crank number or moment is right before they press Accuse, beyond the count the board shows now.
- Read `docs/tickets/reports/T292.md` first, so as not to repeat what it tried.
- The trail's step and The Missing Moon use other words for some gear puzzles (`src/puzzles/gears/wording.ts`). A change must read correctly there, or stay off those puzzles.
- Figures stay out of the repository. The section on gears in `.private/T285-review.md` has them, in the main checkout.

## Acceptance criteria

- [ ] **AC1**: The report lists each place a first-timer gets stuck, in order, for three puzzles on a phone and on desktop.
  - _Verify (browser):_ a screenshot at each one.
- [ ] **AC2**: The report says why the finished daily is easier to finish, from the puzzles' own data.
  - _Verify (cli):_ the comparison and the command that made it.
- [ ] **AC3**: One change ships, and answers the first thing in AC1's list that stops a player, or the report says why another one was chosen.
  - _Verify (browser):_ a spec plays it as a new player. Screenshots in both themes at 1280px and 390px.
- [ ] **AC4**: A player who has solved a gear puzzle is not slowed down by it.
  - _Verify (browser):_ the same page for a returning player, signed in and signed out.
- [ ] **AC5**: Nothing new gives the answer away.
  - _Verify (unit):_ the payload leak test passes, and a test shows that the new part says the same for a right and a wrong crank number.
- [ ] **AC6**: The measurement is ready to run.
  - _Verify (code):_ the query is in the report, with the date to run it and no figures.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
