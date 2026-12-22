---
id: T292
title: "Rules a first-timer can follow: the nonogram says what its numbers mean, the gears say what the player is meant to do, and every type explains itself, well-known games included (player report)"
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.5", "SPEC §2.3"]
skills: []
---

# T292: Rules a first-timer can follow

## Context

A player opened the nonogram Lamplight and reported that they could not find the clues: the page showed a grid and "1 of 30 clues met", and nothing told them that the small numbers along the top and left edges are the clues, or how to read one. The rules line says "runs of the lengths its clue lists", which assumes the reader already knows the puzzle. The play data agrees with the report for several logic types: players start them and do not finish.

The player could see the numbers. What nothing says is what a number is a clue to: "clue" suggests a sentence to read somewhere, and there is none. The number itself is the whole clue, and the page has to say so. The same holds for other games we treat as known: knowing the name sudoku or kakuro is not knowing the rules, so a well-known game is explained as fully as an invented one.

**The Gear Puzzle is the worst case.** Almost nobody who starts a gears puzzle finishes it, the daily included. The user's reading: it is not clear what the player is supposed to do, so they change gear positions until something clicks, which needs no thought and gives no satisfaction. The fix here is explanation, not a redesign.

Reading every solver's prompt shows the same gap elsewhere. Some types show no rules at all on the page and keep them only for print (`src/config/printable.ts`): sudoku, futoshiki, kakuro, fillomino. Some show only keyboard instructions (detective scene, spot the difference). Some use a word they never define (the nonogram's "runs", sightlines' "alcove", reflections' "lettered camera").

## Scope

**In**

- **Nonogram first** (`src/puzzles/nonogram/solver.tsx`):
  - The rules say what a number is: each number beside a row or above a column is itself the clue, and it counts a block of shaded cells in that line. There is no other clue to look for. Then: the blocks come in the order given, with at least one empty cell between them. One worked example, drawn as a short row of cells beside its numbers ("3 1": a block of three, a gap, a block of one), not in words alone.
  - Say what the puzzle is for: the shaded cells make a picture.
  - The clue numbers are legible on a phone. Measure them on Lamplight (15 by 15) at 360px and 390px; they are 0.7rem and fade to 35% when met. Set a floor and keep a met clue readable.
  - "n of 30 clues met" becomes wording that does not need the word "clue" explained, or sits beside the explanation.
- **The Gear Puzzle** (`src/puzzles/gears/solver.tsx`, SPEC §5.2), classic and Fix the Diagram:
  - Before the first move the page says, in plain words, what the diagram is, what state the player must reach, what they may change, and how they will know they are there. Today the brief is a quotation and the controls.
  - It says what to reason about, so the puzzle can be thought through and not only tried: what turning the crank does to each gear, what a sightline is and when one is open, and why a given starting position can or cannot work. A short worked step on the puzzle's own diagram, if words do not carry it.
  - The daily diagram and the `/gears` hub say the same thing, briefly.
  - No change to the engine, the generator or the content. If the audit finds that the puzzle cannot be reasoned about even when explained, say so in the report with the evidence; that is a design ticket for the user, not work to do here.
- **Audit every type in the registry.** For each, write down in the report: what a first-time player is told on the solve page, at 390px under `touch` (solve mode) and at 1280px (panel), before they touch the board. Judge it against one test: could someone who has never seen this kind of puzzle make a correct first move from what is on screen?
- **Known games get no pass.** Sudoku, kakuro, futoshiki, fillomino, the crossword and the word search state their rules as fully as the rest. For each type whose board carries numbers, letters or marks (kakuro's sums, futoshiki's signs, the railroad's edge counts, star battle's regions), the rules say what each of those is and what it tells the player.
- **Check that each can be finished on a phone.** Play one easy puzzle of every type to the end at 390px with touch. Sudoku in particular: no phone player has finished one. Report any type that cannot be completed there as a bug, and fix it if the fix is small.
- **Fix every type that fails the test.** One or two sentences of rules, in the panel head on desktop and visible in solve mode on a phone without opening a menu. Reuse the print rules line from `src/config/printable.ts` where it is good, so the page and the print-out say the same thing from one source. Define or drop every term of art.
- **Controls are not rules.** Where a type shows only how to move and type, add what the goal is. Keep keyboard help where it is (mostly `sr-only`).
- Sightlines and the CCTV maze get their wording from T293; leave them to it.
- Update SPEC §4.5 with the rule: every type shows its goal and rules on the solve page, in both layouts.

**Out**

- Tutorials, walkthroughs, animated demos or a first-run overlay.
- Changing any puzzle's rules or content.
- What "visible" means in sightlines and the CCTV maze (T293).

## Notes

- Solve mode is exactly `100dvh` and does not scroll (SPEC §4.5), so a rules line costs board height on a phone. Keep it to two lines at 360px, or fold it behind a visible "How to play" control that is open on a player's first visit to the type and closed after their first move; say which in the report and apply it the same way to every type.
- Desktop panels fold instead of scrolling; a rules line that pushes Check off a 1280×650 panel is a failure.
- A met-clue style that relies on opacity alone fails contrast in Ink; check both themes.
- Mark the feedback row resolved only after the fix is on production (the user does this in `/admin/feedback`).

## Acceptance criteria

- [ ] **AC1**: On Lamplight a first-time player is told where the clues are and how to read one, and the numbers are legible.
  - _Verify (browser):_ Open `/puzzles/nonogram/lamplight` at 390px with touch emulation and at 1280px. The rules text names the numbers on the top and left edges and gives the worked example; computed font size of a clue number is at or above the floor chosen; a met clue passes 4.5:1 in both themes. Screenshots in both themes at both widths.
- [ ] **AC1b**: A gears puzzle states the goal, what may be changed and how to reason about it, before the first move, on the classic, Fix the Diagram and daily pages and on the hub.
  - _Verify (browser):_ `/puzzles/gears/first-rehearsal`, a Fix the Diagram puzzle and today's daily at 390px (touch) and 1280×650, both themes: the explanation is on screen without scrolling the document, and Check is visible. The report quotes the text.
- [ ] **AC2**: The report holds the audit: one row per registry type, with what is shown at each width and a pass or fail against the first-move test.
  - _Verify (cli):_ The table in `docs/tickets/reports/T292.md` has as many rows as `Object.keys` of the registry; a unit test fails when a type has no rules line.
  - _Verify (unit):_ A test over the registry asserts every type exposes a non-empty rules line and that the solve page and the print header read the same source.
- [ ] **AC3**: Every type that failed now shows its goal and rules before the first move, in both layouts, without scrolling the document.
  - _Verify (browser):_ For each fixed type, screenshots at 390px (touch) and 1280×650 in both themes; `document.documentElement.scrollHeight <= innerHeight` in solve mode and in the panel layout; Check is on screen.
- [ ] **AC3b**: One easy puzzle of every type has been solved to the end on a phone layout.
  - _Verify (browser):_ A headless run at 390px with touch per type, from content answers, ends on the solved footer; the report lists each type and any that could not be finished.
- [ ] **AC4**: No rules line uses an undefined term of art.
  - _Verify (code):_ The report lists each term checked ("run", "alcove", "region", "cage", "rung") and where it is defined or what replaced it.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes, including `desktop-layout` if selected.
