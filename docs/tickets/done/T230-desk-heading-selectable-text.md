---
id: T230
title: "The Desk's heading is real text over the scene: selectable and copyable, with the scene still pressable around it"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.3"]
skills: []
---

# T230: The Desk's heading is real text over the scene

## Context

User note (2026-12-03): "Your Desk" over the 3D Desk cannot be highlighted or copied. It should behave like ordinary text sitting in front of the three.js canvas, as on the Tandem website.

The heading is already DOM text (`DeskTitle` in `src/app/(marketing)/_components/desk.tsx`), but its `hgroup` carries `scene:pointer-events-none` and spans the full width of the hero (`scene:inset-x-0`), so every press goes through to the canvas and no selection can start on it.

## Scope

**In**

- The heading takes pointer events on its own text box only: shrink the box to the text (not the hero's full width) and drop `pointer-events-none` from it, so the canvas around the heading still takes presses, drags and wheel.
- The text can be selected by drag, double-click and triple-click, and copied. Check that nothing above it in the hero (`user-select: none`, a pointer handler that calls `preventDefault` on `pointerdown`, the canvas's drag-to-sift) stops a selection that starts on the heading, and that a selection drag ending over the canvas does not sift a pile.
- The cursor is the text cursor over the heading.
- While a drawer is open the heading fades out (T227). While it is hidden it must not catch presses meant for the scene behind it: take pointer events off it in that state only.
- Any other text set over the scene (captions, the drawer caption) follows the same rule where it is read as text; note in SPEC §6.3 which overlays are text and which are controls.

**Out**

- The easel's heading (T231, which follows this rule).
- Moving or restyling the heading.

## Notes

- Desk interaction specs are `@visual` and run through `pnpm ticket:gates`. A check that needs no WebGL (the heading's computed `pointer-events`, `user-select` and box width) can run in CI.

## Acceptance criteria

- [ ] **AC1**: Dragging across "Your Desk" selects it, and copying puts "Your Desk" on the clipboard.
  - _Verify (browser):_ Playwright at 1440x900: drag across the heading, read `window.getSelection().toString()`; then copy and read the clipboard (Chromium with clipboard permissions). Screenshot the selection in both themes.
- [ ] **AC2**: Pressing the scene just beside the heading, and on a pile under its row, still works as before.
  - _Verify (browser):_ Press a pile and the wall area left and right of the heading: the pile is picked up; no selection starts.
- [ ] **AC3**: With a drawer open, the faded heading does not take presses.
  - _Verify (browser):_ Open the right-top drawer; `elementFromPoint` at the heading's centre is not the heading.
- [ ] **AC4**: Gates pass, with the desk `@visual` specs in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
