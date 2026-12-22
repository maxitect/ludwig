---
id: T302
title: "The \"Board 1 of 2\" label never covers the easel: try the positions on real phone sizes and keep the one that fits"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6.3"]
skills: []
---

# T302: The board count off the easel

## Context

On a phone the easel shows a "Board 1 of 2" label when a pile has more than one board. T289 put it under the Plain view button, a fixed distance from the top of the scene on the right (`src/components/desk/desk-scene/board-hero.tsx`). It is not tied to where the easel is drawn, so on some screens it sits over the easel's top edge. The board arrows already follow the scene through published anchors (`board-left`, `board-right`); there is no anchor for the top of the board, and no test that the label clears the easel.

## Scope

**In**

- **Try the candidates on real sizes and choose by what fits.** Build each behind a throwaway switch, screenshot it at 360×780, 390×844, 412×915, 430×932 and 768×1024, in both themes, with a pile shown and with the toggles hidden (one pile), and put the grid of screenshots in the report:
  1. centred just above the Continue, Today, This Week, Recommended toggles;
  2. left-aligned under the "Your Desk" title;
  3. anything better that the screenshots suggest, never on the board itself: between the arrows is ruled out, since it would sit over the cards.
- Ship the one that never overlaps the easel, the title, the view switch, the arrows, the toggles, the drawer caption, the trail's case file or the plan chest at any of those sizes. No art review: the test is overlap and legibility.
- A guard: publish the easel's top as an anchor (or measure the drawn board) and assert in e2e that the label's box does not intersect the board, nor any control. Extend the hero-overlap check in `e2e/desk-board.spec.ts` and `desk-view-switch.spec.ts` to the label, which they skip today because it is a `<p>`.
- The label keeps its conditions (more than one board, nothing held, not at the chest) and its text; screen readers still hear the count through `data-board-status`, once.

**Out**

- The view switch and the title (T289).
- The arrows' behaviour (T288).

## Notes

- `e2e/desk-board-arrows.spec.ts` seeds seven puzzles to get two boards and asserts the label's text; reuse its seed.
- The drawer caption sits just above the toggles when the chest or a find is shown. The label's own conditions should keep the two apart; prove it.

## Acceptance criteria

- [ ] **AC1**: The report shows every candidate at the five sizes in both themes, and says which was chosen and why.
  - _Verify (browser):_ Screenshots in `.verification/T302/`, indexed in the report.
- [ ] **AC2**: At every portrait size from 360×780 to 1024×1366 the label intersects neither the easel's board nor any control or caption.
  - _Verify (browser):_ The extended specs assert zero intersection across the eight sizes `desk-board.spec.ts` already sweeps, with two boards seeded; they fail on `main`.
- [ ] **AC3**: The count is announced once, and the label is absent with one board, with a sheet held and at the chest.
  - _Verify (browser):_ The accessibility snapshot holds one status with the count; the three absent states are asserted.
- [ ] **AC4**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes with the `@visual` desk specs it selects.
