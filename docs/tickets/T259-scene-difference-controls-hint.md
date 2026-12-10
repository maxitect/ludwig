---
id: T259
title: 3D spot the difference shows how its controls work, with on-screen buttons for every camera move; the teaser's Exhibit A becomes the 3D room
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §2.3", "SPEC §6.3"]
skills: []
---

# T259: Show the 3D room's controls, and give every camera move a button

**Art review: yes** (docs/tickets/ART-REVIEW.md). Aim to merge before 22 December, when Room 12 in 3D opens as step 3 of the trail.

## Context

User feedback after passing Room 12 on the preview (2026-12-09): nothing on the page shows how to move the camera. The live solver (`src/puzzles/scene-difference/solver.tsx`) handles:

- drag to pan;
- right-drag or Alt-drag to orbit;
- scroll or pinch to zoom;
- tap to try a spot;
- on the keyboard, arrows to move the highlighted square, Enter to try it, plus and minus to zoom, Shift and an arrow key to pan, and 0 to go back to the whole room.

The only description is an `sr-only` paragraph, which also leaves orbit out. The keyboard has no way to orbit, and a pointer user with no right button or wheel has no way to orbit or zoom except pinch. The "Back to the whole room" button (T246) is the only visible camera control.

## Scope

**In**

- **A visible controls hint** on the live board, in the house style (design tokens, no rounded corners). It uses small drawn pictograms (mouse with the active button, wheel, two-finger pinch, keys), not emoji. It shows the controls for the input in use: mouse and keyboard on a fine pointer, touch gestures under `touch`. It must not cover the panes' hit areas or the notes. It may be shown on arrival and then fold to a "Controls" toggle once the player has moved the camera; the implementer and the art director choose, and the report says why.
- **On-screen camera buttons**, all keyboard-reachable with accessible names: zoom in, zoom out, orbit left and right (and up and down if the camera allows it), pan in four directions, and Back to the whole room (move the T246 button into this group). Each button does what its gesture does, within the camera limits, and announces the move in the existing status line ("Zoomed in.", "Turned left.").
- **Keyboard orbit**, so every camera move has a key: pick keys that don't clash with the existing map (for example Alt and an arrow key), and add them to the hint.
- The `sr-only` description is rewritten to match, orbit included. Reduced motion: button moves cut, not fly, like the `0` key.
- SPEC §2.3 (the `scene-difference` row, if needed) and §6.3 ("The 3D board") describe the hint and the controls.
- **Exhibit A on `/snowed-in` shows the 3D Room 12.** T246 kept the engraving's picture on the teaser by design (`SCENE_KEY` in `src/components/trail/trail-teaser.tsx`). The user asked on 2026-12-10 for the teaser to show the room that is now step 3. Exhibit A, both small and held, becomes a still render of the 3D room as it was at ten (the "before" state, so it gives no difference away). It is a committed image, not a live three.js canvas. `ROOM_LABEL` describes the 3D room. The caption and the held card's credit drop The Met and credit the 3D room and its CC0 textures (`room-12/maps.ts`). The share card (`scripts/dev/make-og.ts`, which reads `public/spot-difference/room-12/original.webp`) is regenerated from the same still, so the teaser and its share image match.

**Out**

- The static (no-WebGL) mode's viewpoint picker, beyond giving it the same hint style if that is cheap.
- Changing what the gestures do, or the camera limits (T257).
- The engraving as an ordinary `spot-difference` puzzle: its page, picture and credit stay.

## Notes

- Camera maths is pure in `src/puzzles/scene-difference/` (`orbitBy`, `dollyToward`, the pan helpers, the free-air box). Buttons should call the same functions as the gestures, with fixed steps.
- The board's touch behaviour sets `touch-action` by whether the camera is at rest; buttons must not change it.
- Room 12 is 404 until 22 December. Use a trail-released build to see it (as T257 and T246 did), and leave the local DB seeded with the real air date.
- Scene-interaction specs are `@visual` (never in CI). The button-to-camera logic should also have a unit test if it is pure.
- The teaser render: take it from the real scene (for example a Playwright capture of the board with the overlay hidden, at the overview pose), so it matches what step 3 shows. Keep the file small enough for the teaser's LCP; the Lighthouse URL list includes `/snowed-in`. `trail-teaser.test.tsx` may assert on the engraving's `SceneArt`; update it.

## Acceptance criteria

- [ ] **AC1**: A first-time player sees how to pan, orbit, zoom and try a spot without reading any text elsewhere.
  - _Verify (browser):_ Stills of the live board on arrival at 1440x900 and 390x844 in both themes show the hint with pictograms for the input in use. Mouse and keyboard show on desktop, touch gestures on the phone.
- [ ] **AC2**: Every camera move has an on-screen button and a key, and each moves the camera as its gesture does.
  - _Verify (browser):_ A `@visual` spec presses each button and each key and asserts the camera pose changed in the expected direction and stayed within the limits. With reduced motion it asserts a cut. The keyboard alone (Tab to the group, Enter or Space) reaches and runs every button.
- [ ] **AC3**: The hint and the buttons cover no hit area or note, and the page doesn't scroll sideways at 360px.
  - _Verify (browser):_ The spec checks the controls' boxes against both panes and the notes list at 1440, 1024, 390 and 360 widths.
- [ ] **AC4**: Screen readers hear the full controls, orbit included, and each button press is announced.
  - _Verify (browser):_ The accessible names and the status line text are asserted in the spec; axe reports no new violations on the page.
- [ ] **AC5**: The art director clears the hint and the button group.
  - _Verify (browser):_ The `## Review` section of the report, with stills, records CLEAR.
- [ ] **AC6**: The behaviour holds on the PR's preview with Room 12 released on its Neon branch.
  - _Verify (deploy):_ On the preview, the hint shows and every button moves the camera, desktop and phone. Room 12 is set back to 2026-12-22 afterwards.
- [ ] **AC7**: Exhibit A on `/snowed-in`, small and held, and the page's share image show the 3D Room 12 in its "before" state, with alt text and credit for the 3D room and no engraving credit.
  - _Verify (browser):_ Stills of `/snowed-in` at 1440x900 and 390x844 in both themes, closed and with Exhibit A held; the art director clears them in `## Review`. `grep -n "room-12/original" scripts/dev/make-og.ts` finds nothing, and the regenerated `opengraph-image.png` is in the stills.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
