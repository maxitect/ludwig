---
id: T211
title: "Classic gear train generator, and a generated daily gear train"
milestone: M11
epic: E15
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.2", "SPEC §4.6", "docs/research/generators.md"]
skills: []
---

# T211: Gear train generator and daily

## Context

The Classic Gear Puzzle (gear train, T082 and T083) is among the most played types and has seven puzzles. Its engine already has a uniqueness search. This ticket adds a generator on the T100 pipeline so the type gets a daily without hand-made content. The Gear Puzzle itself already has a daily (`gear_daily`).

## Scope

**In**

- A generator registered under `gear-train`: from a seed and a difficulty it builds a board (driver, target, pegs, tray) with exactly one solution, proven by the existing uniqueness search in `src/puzzles/gear-train/engine.ts`.
- **Difficulty** from the number of cogs to place, decoys in the tray and board size; mapping stated in `docs/research/generators.md`. Stay inside the board sizes the solver UI already lays out at 390px and in the desktop panel.
- `gear-train` added to `dailyTypes` after measuring a 400-day window (as T149), with the per-type daily wiring.
- Regeneration tests, and a property test that generated boards have one solution.

**Out**

- New mechanics or board shapes.
- Changing `gear_daily` or the Gear Puzzle's generator.
- Performance work on the gear board beyond confirming generated boards stay inside the budget T119 guards, if that guard covers this type.

## Notes

- The uniqueness search can be slow on large trays; the generator's rejection loop must be bounded and the time per puzzle measured at each difficulty before registering the daily.
- The trail's step 4 is a gear train (`the-hall-clock`); it is curated and unaffected.

## Acceptance criteria

- [ ] **AC1**: The generator is deterministic and every board has exactly one solution.
  - _Verify (unit):_ same seed, same board; a property test over seeds at each difficulty runs the uniqueness search and finds one solution.
- [ ] **AC2**: A 400-day window generates inside the top-up budget.
  - _Verify (cli):_ wall time of `pnpm puzzles:top-up-dailies` on an empty local database before and after, in the report, with time per puzzle by difficulty.
- [ ] **AC3**: Today's gear train is on the Daily shelf and the Desk, fits the layouts and plays.
  - _Verify (browser):_ solve today's at 390px and 1280×650; screenshots of a difficulty 5 board in both themes at both widths show nothing clipped. No console errors.
- [ ] **AC4**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
