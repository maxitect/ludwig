---
id: T236
title: "A new puzzle type, spot the difference in 3D: the type, its checker, its proof and its solver, on a plain test room"
milestone: M12
epic: E16
depends_on: [T229, T230, T231, T232, T233, T234, T235]
migrations: true
requires_human: false
preview: true
spec: ["SPEC §2.3", "SPEC §4", "SPEC §7.4.4", "docs/research/three-js-set-pieces.md"]
skills: ["/new-puzzle-type", "/db-trigger", "/zod4"]
---

# T236: Spot the difference in 3D: the type

## Context

User request (2026-12-03): turn the Christmas spot the difference (step 3 of the Snowed-In Case, `content/spot-difference/room-12.ts`, an edited Marot engraving) into a three.js scene. It starts a new kind of spot-the-difference puzzle: two modelled 3D scenes, before and after, where the player can zoom into the parts that look different and investigate them properly. That gives us far more control over the story than an edited print does.

The request is split in three so that the engine can be proven before any art is judged:

- **T236 (this ticket):** the type, end to end, on a plain test room. No art review.
- **T245:** Room 12 modelled in 3D, led by the art director.
- **T246:** the swap into step 3 of the trail, only if T245 merges in time.

**Priority: last.** Build this only after everything else open on the Desk is done (the depends_on list, plus the build tickets T232 and T235 file), and only if time and tokens allow. It must never hold up the trail. Step 3 ships on 22 December as the engraving, as built.

The decisions below were taken on 2026-12-04 after reading the 2D type (`src/puzzles/spot-difference/`). They close holes in the first draft of this ticket. **Do not reopen them**; if one turns out to be impossible, stop and report `BLOCKED` with the reason.

## Decisions

1. **Type key `scene-difference`.** The engraving type `spot-difference` is not touched. Mirror its files one for one (`tables.ts`, `schema.ts`, `regions.ts`, `check.ts`, `load.ts`, `load-solution.ts`, `module.ts`, `verify.ts`, `solver.tsx`, `preview.tsx`, plus `src/lib/actions/scene-difference.ts` and `src/lib/data/scene-difference.ts`). Read each 2D file before writing its 3D twin.

2. **Units.** Scene space is integer millimetres, y up, the floor at y = 0. Every stored coordinate is an `integer` column. A box is `{ min: {x,y,z}, max: {x,y,z} }` with `min < max` on each axis.

3. **The client sends a ray, never a hit point and never an object id.** A tap becomes `{ origin: {x,y,z}, direction: {x,y,z} }` in scene millimetres, computed from the shared camera and the tap's position in the pane. The server finds the first region the ray enters (the slab test; a ray that starts inside a region is in it) and that is the find. Nothing else is tested.
   - Why not the hit point: a removed object leaves nothing to hit, so the ray lands on the wall behind it, outside the region. And the fallback has no geometry to hit at all.
   - Known and accepted: a tap on something in front of a region still finds it, exactly as a tap anywhere inside a 2D rectangle does.
   - `regions.ts` exports the pure `findDifferenceAlong(differences, ray)`. `check.ts` uses it. No three.js import in either: write the slab test by hand.

4. **Tables** (class-table inheritance, as the 2D type):
   - `scene_difference_puzzles (puzzle_id PK, type_key generated, scene_key text, non-empty)`;
   - `scene_difference_differences (puzzle_id, difference_index 0..14, min_x, min_y, min_z, max_x, max_y, max_z integer (S), note text (S), non-empty)`, PK `(puzzle_id, difference_index)`, `CHECK` that each min is below its max;
   - `scene_difference_attempts` and `scene_difference_attempt_found`, copied from the 2D type, the found FK to differences without cascade.

   The region and the note both describe the difference, so they share its row. Every difference has a note.

5. **Payload:** `{ puzzleId, sceneKey, differenceCount }`, strict. No region, no note.

6. **Actions**, mirroring `tapScene` and `loadFoundRegions`:
   - `tapRay(puzzleId, ray)` returns `{ found: { index, region, note } | null }`;
   - `loadFound(puzzleId, found)` returns the regions and notes of the indexes the client says it has found.

   This is the 2D type's trust model, kept because signed-out progress lives in `localStorage`. Do not harden it here. The rule that holds is: a note is never in the payload, the page's HTML or any script chunk; it leaves the server only through these two actions.

7. **The final answer** is `{ rays: Ray[] }` (1 to 15), as the 2D type sends `taps`. When every difference is found, the client sends one ray per found region, from the opening camera's position to the region's centre. `check` is correct when the rays find every region.

8. **The scene lives in code under the type**, in two parts per scene key:
   - `src/puzzles/scene-difference/scenes/<sceneKey>/scene.ts`: pure data, no React or three.js import. It holds the room's bounds, the pane's aspect ratio (fixed per scene, so the live view and the renders frame alike), the opening camera, the camera's limits and free-air volume (decision 11), the fallback viewpoints, and the list of **changes**. A change is `{ key, before: Box | null, after: Box | null }`: what the changed thing occupies in the original and in the altered room. An added thing has no `before`, a removed thing no `after`, a moved thing both, and a changed material the same box twice.
   - `.../room.tsx`: the r3f components that draw the room, taking `altered: boolean`. They position changed things from `scene.ts`, so the drawing and the data cannot drift on where a change is.

   The client receives both rooms, as it receives both pictures in the 2D type; that is the puzzle and is accepted. But `scene.ts` and `room.tsx` hold no region, no note and no difference index, and change keys are plain names. `verify` matches changes to regions by containment, never by key or order.

9. **Regions and notes are content**: `content/scene-difference/<slug>.ts`, typed by `contentSchema` (`{ sceneKey, differences: { region, note }[] }`, the array position is the stored index).

10. **`puzzles:verify` proves the count twice**, once on the data and once on what is actually drawn.
    - **On the data** (pure):
      - every region is inside the room's bounds and no two regions overlap;
      - every change's extent (the union of its `before` and `after` boxes) lies inside exactly one region, and every region holds exactly one change;
      - from the opening viewpoint, the regions' projected rectangles are inside the frame and do not overlap (this also makes decision 7's rays safe);
      - every region projects to at least 44 px on its short side, at a pane 358 px wide, in at least one fallback viewpoint.
    - **On the renders** (decision 12): for each viewpoint and theme, diff the original and altered renders with `changedBlocks` and `clusterBlocks` from `spot-difference/pixel-diff.ts` (they take one channel: pass luminance; move the file to `_shared/` now that a second type needs it). Every cluster lies inside one region's projection, and in the opening viewpoint every region holds a cluster. A shadow or reflection that changes outside a region therefore fails the build: grow the region or fix the light.
    - **Staleness:** the render script writes a hash of the scene's folder and content file beside the renders. `verify` recomputes it and fails with "run `pnpm scenes:render`" when it differs.

11. **One camera, one canvas.** Both panes are drawn by one WebGL context (two scissored viewports, or an equivalent that keeps one context), from one camera, so they cannot fall out of step and a phone holds one room's worth of memory. Not two canvases.
    - The camera's state is a pan, a dolly and a small orbit, each clamped to limits in `scene.ts`. Its position is also clamped to the scene's free-air volume (a box with no geometry in it), so it can never pass through a wall or a chair. The clamp is a pure function with a unit test over seeded random input.
    - Flying to a found difference frames its region with `fit`-style maths (`src/components/three/frontal.tsx`), through the same clamp, over 700 ms.

12. **Two modes, one checker.**
    - **Live:** WebGL is there and the chunk loaded.
    - **Static:** no WebGL, a failed chunk, or a lost context (follow the Desk's detection and `ContextGuard`). The player picks a viewpoint (the opening one, then the close ones) and sees its two committed renders, side by side or stacked. A tap becomes a ray through that viewpoint's camera, by the same pure maths, and goes to the same action. Found marks are the regions' projections. Pressing a found mark switches to the viewpoint that shows it best and shows its note.
    - **Reduced motion** (the OS or the account) stays in live mode; every camera move cuts (0 ms).
    - The solver root carries `data-scene-mode="live" | "static"`.
    - Renders: `pnpm scenes:render` (`scripts/dev/render-scenes.mts`) drives Playwright against a dev-only route (404 in production, as `src/app/dev/kitchen-sink/page.tsx`) and writes lossless WebP at device pixel ratio 1 to `public/scene-difference/<sceneKey>/<viewpoint>-<theme>-<original|altered>.webp`. At most five viewpoints a scene. The renders are committed.

13. **Input.**
    - A tap is a pointer that goes up within 10 px of where it went down, with no second pointer. Anything else is a camera move.
    - Wheel and pinch dolly towards the pointer. Drag pans. At the opening zoom on touch, a vertical one-finger drag scrolls the page (`touch-action: pan-y`, as the Desk hero); once zoomed in, it pans.
    - Keyboard: the 2D solver's cursor (`solver.tsx`, arrows move it, Enter taps), plus `+` and `-` to zoom, Shift with the arrows to pan and `0` to reset. The status line speaks as the 2D one does.
    - Found differences are also a DOM list beside the panes: each entry is a button that flies to the difference, and its note is real text under it (T230: text stays text). This list is the keyboard and screen-reader route to investigating.

14. **The test room.** `content/scene-difference/fixture-box-room.ts`, `hidden: true`, scene `fixture-box-room`: a plain room of a few `Solid` boxes in token colours with three changes, one moved, one removed and one recoloured. The removed thing stands clear of the wall behind it, so that decision 3 is exercised. It is a test fixture and is judged only for function.

## Scope

**In**

- The design section "Spot the difference in 3D (T236)" in `docs/research/three-js-set-pieces.md`: the decisions above in brief, plus the two things left open. **Budget:** chunk size, triangles, textures and frame cost, measured on the test room with the `mobile-perf` project, and the ceilings T245 must keep. **The one-context method** chosen for decision 11 and why.
- The type, scaffolded with `/new-puzzle-type`, to the decisions above, with every test that skill requires (tables, payload leak, checker, verify).
- The solver in both modes, the preview (a small static SVG of the room's elevation drawn from `scene.ts` boxes, under 300 nodes), the render script and the test room's committed renders.
- SPEC: the type in §2.3, its tables in §7.4.4 with (S) marks, and a §6.3 note on the 3D board.
- E2E:
  - `e2e/scene-difference-static.spec.ts`, with WebGL off, runs in CI: find all three, miss once, reload and see the finds and notes return, solve.
  - `e2e/scene-difference-live.spec.ts`, tagged `@visual`, with a `visualGuards` entry in `scripts/ci-changes.mts`.

**Out**

- Room 12 and any art (T245). The trail (T246).
- Changing the 2D type, beyond moving `pixel-diff.ts` to `_shared/`.

## Notes

- **Three.js ticket: Opus implementer** (spawn `ticket-implementer` with `model: "opus"`). **Art review: no.** The test room is a greybox.
- **Merge with T245 as a stack** (`gh-stack`), so that production never lists a type whose only puzzle is hidden.
- Order of work: tables and schema, then `regions.ts`, `check.ts` and their tests, then `verify.ts` on the data, then the static mode (it needs no WebGL and proves the whole loop), then the render script, then live mode. Write the pure tests first (`.claude/rules/puzzles.md`).
- Reuse `src/components/three/` (palette, `Solid`, ink outline, `fit`). The projection used by `verify`, the static mode and the found marks is one pure function in the type's `derive.ts`; three.js's own camera must agree with it, and a unit test compares the two on the opening viewpoint.
- The solver is registered in `src/puzzles/solvers.tsx` and the preview in `src/puzzles/previews.ts`. Neither `module.ts` nor `scene.ts` may import React or three.js (`registry-imports.test.ts`).

## Acceptance criteria

- [ ] **AC1**: The design section exists, records the decisions, and states the measured budget and the one-context method.
  - _Verify (code):_ Read the section.
- [ ] **AC2**: The tables are in 3NF with the regions and notes marked (S); `load.ts` selects neither, and the strict payload rejects both.
  - _Verify (db):_ `\d` of each table, and a negative insert for each `CHECK`; _(unit):_ the payload leak test; _(code):_ `grep` of `load.ts`.
- [ ] **AC3**: A ray through a region finds it, the nearer of two regions on one ray wins, a ray that misses every region finds nothing, and a ray at a removed thing finds its region.
  - _Verify (unit):_ `regions.test.ts` and `check.test.ts`, with hand-computed boxes.
- [ ] **AC4**: `puzzles:verify` passes the test room with exactly three differences. It fails each of: a change outside every region, a region with no change, overlapping regions, a moved thing whose `before` box lies outside its region, regions whose projections overlap from the opening viewpoint, a render cluster outside every region, and a stale hash.
  - _Verify (cli):_ `pnpm puzzles:verify`; _(unit):_ `verify.test.ts`, one test per failure.
- [ ] **AC5**: In static mode the puzzle is solved from start to finish, and finds and notes come back after a reload.
  - _Verify (browser):_ `scene-difference-static.spec.ts` on desktop and mobile, in CI.
- [ ] **AC6**: In live mode, zoom and pan move both panes together by pointer, wheel, pinch and keyboard; a tap finds, a drag does not; a found difference can be flown to and its note read; with reduced motion the moves cut. The camera never leaves the free-air volume.
  - _Verify (browser):_ `scene-difference-live.spec.ts` at 1440x900 and 390x844, both themes, with screenshots; _(unit):_ the clamp test.
- [ ] **AC7**: No note reaches the client before its difference is found.
  - _Verify (api + code):_ `curl` the solve page and `grep` for each note: no match; `grep` the built chunks under `.next/static` for each note: no match.
- [ ] **AC8**: One WebGL context serves both panes.
  - _Verify (browser):_ Count the canvases and contexts in the live spec: one.
- [ ] **AC9**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ Solve the test room on the preview in live mode, and with WebGL disabled.
- [ ] **AC10**: Gates pass, with both specs in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
