---
id: T321
title: "Norinori: the region lines stay visible when squares are shaded, so a player can see which groups are done (player report)"
milestone: M6
epic: E11
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6.1"]
skills: []
---

# T321: Region lines show through the shading

## Context

A player reported on "Last Orders" (norinori, 23 December): shading a square hides the lines around the regions, which makes it hard to see which groups are finished and which still need attention. They suggested a different colour or shade for the squares or the outlines.

The rule is two shaded cells in every region, so the region is the thing the player counts. A shaded cell is filled in the same ink as the region border, and two shaded cells side by side in different regions run together into one block.

## Scope

**In**

- On the solver, a region's outline is readable with every cell of it and its neighbours shaded, in Paper and Ink, at phone and desktop sizes. A shaded cell must still read as shaded at a glance, and a wrong-count region must still be marked as it is now.
- The fix is in the drawing, not in new colours: tokens only, and red keeps its meaning (wrong). Try the shade inset from the cell's edge, or the border drawn over it in the paper colour, and choose by looking at full boards.
- The same check on every type that shades, fills or marks cells inside regions: star battle, fillomino, jigsaw and rainbow sudoku, killer cages, and any other that shares `_shared/region-mark-grid.tsx`. Fix those with the same fault, and list the ones that are fine.
- The previews and the printed sheet, where they show shaded cells.

**Out**

- A new feature that ticks off finished regions. If looking at the boards suggests it, say so in the report.

## Notes

- Judge with a full, correct board and a half-finished one, not an empty grid.
- The feedback row on production is marked resolved by the owner in `/admin/feedback` after the deploy.

## Acceptance criteria

- [ ] **AC1**: On a fully solved norinori board every region can be traced by eye.
  - _Verify (browser):_ before and after of "Last Orders", solved and half-finished, in both themes at 1280px and 390px. The reviewer traces every region from the picture alone.
- [ ] **AC2**: The line between two shaded cells in different regions has at least 3:1 contrast with the shade, and shaded against empty cells still has 3:1.
  - _Verify (browser):_ colours read from the rendered board in both themes.
- [ ] **AC3**: Every other region type is checked, with a picture, and fixed where it has the fault.
  - _Verify (browser):_ one filled board per type in the report.
- [ ] **AC4**: Cell sizes, tap targets and the wrong-region mark are unchanged.
  - _Verify (unit):_ the solvers' existing tests pass.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
