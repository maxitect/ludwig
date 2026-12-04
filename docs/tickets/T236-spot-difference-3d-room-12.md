---
id: T236
title: "A new puzzle type, spot the difference in 3D: two modelled scenes you zoom into to investigate, starting with Room 12"
milestone: M12
epic: E16
depends_on: [T229, T230, T231, T232, T233, T234, T235]
migrations: true
requires_human: false
preview: true
spec: ["SPEC §2.3", "SPEC §5.3", "SPEC §7.4.4", "docs/research/snowed-in-case.md", "docs/research/three-js-set-pieces.md"]
skills: ["/new-puzzle-type", "/db-trigger"]
---

# T236: Spot the difference in 3D, starting with Room 12

## Context

User request (2026-12-03): turn the Christmas spot the difference (step 3 of the Snowed-In Case, `content/spot-difference/room-12.ts`, an edited Marot engraving) into a three.js scene. It starts a new kind of spot-the-difference puzzle: two modelled 3D scenes, before and after, where the player can zoom into the parts that look different and investigate them properly. That gives us far more control over the story than an edited print does. In the print, for example, "the fire burned all night" is only John's reading of a heap of ash (`docs/research/snowed-in-case.md`, step 3).

**Priority: last.** Build this only after everything else open on the Desk is done (the depends_on list, plus the build tickets those spikes file), and only if time and tokens allow. It must never hold up the trail. Step 3 ships on 22 December as the engraving, as built.

## Scope

**In**

- **Design first.** Before any code, add a "Spot the difference in 3D (T236)" section to `docs/research/three-js-set-pieces.md` that settles each of the following.
  - **The type.** A new type key (for example `scene-difference`), scaffolded with `/new-puzzle-type`. The engraving type `spot-difference` stays as it is: its regions are 2D pixel rectangles proven by a pixel diff, and a 3D scene needs neither.
  - **The scene as data.** A modelled scene in code under the type, like the scene registry. The altered scene is the original plus a list of authored changes (an object moved, added, removed or swapped, or a material changed), so the differences exist by construction.
  - **The answer.** Each difference has a region: a 3D box in scene units, marked **(S)**, in its own table. The player presses a point in the altered view, and the client sends the ray's hit point (not an object id). The server checks the point against the regions, as the 2D type checks pixels. `puzzles:verify` proves the count: every change lies inside exactly one region, every region holds exactly one change, and no regions overlap.
  - **Investigating.** The two views share one camera. Zooming and panning in one moves the other. The camera's moves are limited to dolly, pan and a little orbit, and it never shows a side the scene was not built for. A found difference can be pressed to fly the camera to it and show a short authored note: a line of evidence, which is where the narrative control comes from. The note is (S) until that difference is found.
  - **Phones and touch.** The views stack, as the 2D type does on touch. Pinch zooms both views.
  - **Fallbacks.** The puzzle stays solvable without WebGL and with reduced motion. For example, build-time renders of both views from a fixed set of viewpoints, each with its regions projected to pixels. Pick one way and justify it.
  - **Budget.** Chunk size, triangles, textures and frame cost on a mid-range phone.
- **Room 12 in 3D.** A whole room, modelled, in a mid-century modern style, as if Frank Lloyd Wright had designed it: long horizontal lines, built-in joinery, walnut and ivory finishes, a low hearth that anchors the plan, leaded art glass in the window, and furniture that belongs to the architecture. A hint of art deco only if it earns its place: the art director decides. It no longer follows Marot's composition; what the facts and differences need (a bed, seating, the hearth, a window on a side wall, lamps, a rug, a wall panel) is redesigned in this style.
  - The seven differences of the step 3 design: the frosted window with unmarked snow, the night's ash with a thread of smoke, and the five ordinary ones.
  - The two fact-carrying differences each get a note that states what the player has found, which makes the fact stronger than the print could.
  - The design's rules still hold: no figure and no body, nothing that draws the eye to a weapon, and both facts findable at 390px.
- **Where it goes.** The 3D Room 12 is a new puzzle (its own slug), published when built.
  - If it merges before step 3's release on 22 December and passes review on the preview, it replaces the engraving as step 3: same volume position, with the engraving moved out of the volume.
  - If it merges after that, the engraving stays as step 3, so players' attempts on it are untouched, and the 3D puzzle ships on its own, with a link from the trail's epilogue.
- **SPEC:** add the type to §2.3 and its tables to §7.4.4. Add §6.3 notes on the 3D scene, and update §5.3 if step 3 changes.

**Out**

- Changing the 2D engraving type or its other scenes.
- More 3D scenes beyond Room 12: file them as content tickets once the type exists.

## Notes

- **Three.js ticket: Opus implementer** (spawn `ticket-implementer` with `model: "opus"`).
- **Art review: yes** (`docs/tickets/ART-REVIEW.md`), and here the art director leads the ticket from the start, with a veto at each of these gates. The implementer hands back at every gate and does not pass it until the art director clears it.
  1. **Direction**, before any code: references, a plan and two elevations, the material and colour palette, the light, the furniture list, and the art deco decision with its reason.
  2. **Greybox:** massing, proportion and the opening camera.
  3. **Materials and light:** both themes, close up.
  4. **Differences and investigation:** the altered room, the zoom, the notes.
  5. **Final**, on the preview.
- Also NOT CLEAR: a room that reads as a game level or a furniture catalogue, pastiche in place of architecture, walnut that reads as brown plastic, differences obvious from the opening frame, a zoom that clips through geometry, notes that read like a tutorial.
- Walnut and ivory come from the design tokens. A colour or material the tokens lack is proposed at the direction gate as a design-system change for the user to approve.
- The difficulty should come from looking, not from hunting with the camera: each difference is visible from the opening view at 1440x900, and zooming confirms it.
- This is the first type with a 3D board. Reuse `src/components/three/` (palette, ink outline, rasterise, zoom) rather than starting again.
- Scene interaction specs are `@visual` (memory `three-js-specs-not-in-ci`). The checker and `verify` tests are unit tests and run in CI.

## Acceptance criteria

- [ ] **AC1**: The design section exists and settles every point in Scope.
  - _Verify (code):_ Read the section.
- [ ] **AC2**: The new type's tables are in 3NF with the regions and notes marked (S), and `load.ts` returns neither.
  - _Verify (db):_ `\d` of each table; _(code):_ `grep` showing `load.ts` selects no region or note column.
- [ ] **AC3**: `puzzles:verify` proves Room 12 has exactly seven differences, and fails a change outside every region, a region with no change, and overlapping regions.
  - _Verify (cli):_ Its output on Room 12 and on three broken copies.
- [ ] **AC4**: Pressing inside a difference's region in the altered view finds it, and pressing elsewhere does not. The check runs on the server from the hit point.
  - _Verify (unit):_ Checker tests; _(browser):_ find two differences and miss once, at 1440x900.
- [ ] **AC5**: Zoom and pan move both views together, by pointer, wheel, pinch and keyboard. A found difference can be investigated, and its note shows only once it is found.
  - _Verify (browser):_ Screenshots at 1440x900 and 390x844 in both themes; `curl` the page before finding anything and `grep` for a note's text: no match.
- [ ] **AC6**: Without WebGL, and with reduced motion, the puzzle can still be solved.
  - _Verify (browser):_ Solve it with WebGL disabled.
- [ ] **AC7**: The art review is recorded as CLEAR.
  - _Verify (code):_ The reviewer's verdict in the report.
- [ ] **AC8**: The behaviour holds on the PR's preview, and step 3 is in the state the Scope's rule gives for the merge date.
  - _Verify (deploy):_ The preview's puzzle and `/snowed-in` with a past `TRAIL_AIR_DATE`.
- [ ] **AC9**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
