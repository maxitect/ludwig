---
id: T245
title: "Room 12 in 3D: a whole modelled room in the Wright manner, with the seven differences of step 3 and a note of evidence on each"
milestone: M12
epic: E16
depends_on: [T236]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §2.3", "SPEC §5.3", "SPEC §6.3", "docs/research/snowed-in-case.md", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T245: Room 12 in 3D

## Context

The second part of the user's request of 2026-12-03 (see T236): Room 12 as a `scene-difference` puzzle. The type, its checker, its proof and its solver exist (T236); this ticket is the room, the differences and the notes. It is an art ticket.

**Priority: last**, as T236. It never touches the trail: step 3 stays the engraving unless T246 swaps it.

## Scope

**In**

- **The room.** A whole room, modelled, in a mid-century modern style, as if Frank Lloyd Wright had designed it: long horizontal lines, built-in joinery, walnut and ivory finishes, a low hearth that anchors the plan, leaded art glass in the window, and furniture that belongs to the architecture. A hint of art deco only if it earns its place: the art director decides. It does not follow Marot's composition; what the facts and differences need (a bed, seating, the hearth, a window on a side wall, lamps, a rug, a wall panel) is redesigned in this style.
- **The scene**, as T236 decision 8: `src/puzzles/scene-difference/scenes/room-12/scene.ts` and `room.tsx`.
- **The seven differences** of the step 3 design (`docs/research/snowed-in-case.md`, "Step 3"): the frosted window with unmarked snow, the night's ash with a thread of smoke, and the five ordinary ones, redesigned for this room. Each is one change in `scene.ts` and one region in the content file.
  - The smoke is still: the two rooms must render the same on every frame, or the render proof fails.
- **The seven notes.** Each is one line of evidence, in the case's voice, stating what the player has found. The two fact-carrying notes state their halves of step 3's fact ("The window was frozen shut under unbroken snow, and the fire in Room 12 burned all night") more plainly than the print could. They must agree with the fact in `content/accusation/the-accusation.ts` and with no other step's fact. No note names a suspect.
- **The content file** `content/scene-difference/room-12-3d.ts`: title "Room 12 in 3D", difficulty 2, `publishedAt: stepPublishedAt(3)`, in no volume. It is listed like any puzzle, but never before step 3 opens, because its notes give away step 3's fact.
- **The fallback viewpoints** (at most five) and `pnpm scenes:render`, with the renders committed.
- **A link from the trail's epilogue** to the puzzle (the epilogue lines in `src/components/puzzle/solve-chrome.tsx`), one line.
- **The design's rules still hold:** no figure and no body, nothing that draws the eye to a weapon, and both facts findable on a phone.
- SPEC §6.3 (the room) and the research note: a "Room 12 in 3D (T245)" section with the direction sheet and final stills.

**Out**

- The type's code, beyond a bug the room exposes (fix it, with a test, and say so in the report).
- Step 3 of the trail, the engraving and the accusation (T246).
- More 3D scenes: file them as content tickets.

## Notes

- **Three.js ticket: Opus implementer. Art review: yes** (`docs/tickets/ART-REVIEW.md`), and stricter than usual. The work passes five gates **in order**. The implementer cannot hand back mid-ticket, so each gate is a commit and a section of the report: its stills, and the implementer's own critique of them against ART-REVIEW, written before the next gate is started. The reviewer then judges every gate's stills, not only the last, and can send the work back to any gate.
  1. **Direction**, before any scene code: references, a plan and two elevations (drawn, to scale, in millimetres), the material and colour palette, the light, the furniture list, the seven changes marked on the plan, and the art deco decision with its reason. Committed to the research note.
  2. **Greybox:** massing, proportion, the opening camera, the camera's limits and free-air volume. `verify`'s data checks pass from here on.
  3. **Materials and light:** both themes, close up.
  4. **Differences and investigation:** the altered room, the zoom, the notes. The render proof passes.
  5. **Final**, on the preview.
- Also NOT CLEAR: a room that reads as a game level or a furniture catalogue, pastiche in place of architecture, walnut that reads as brown plastic, differences obvious from the opening frame, a zoom that clips through geometry, notes that read like a tutorial.
- **Tokens only.** Walnut and ivory come from the design tokens and `src/components/three/wood.ts`. If the direction wants a colour or material the tokens lack, build with the nearest token and list the proposal in the report's follow-ups for the user. Do not add a token and do not wait.
- **Difficulty comes from looking, not from hunting with the camera.** `verify` already proves each difference is visible from the opening view and large enough in a close view. The art director judges the other side: none should be obvious from the opening frame.
- **Budget:** the ceilings T236's design section set. Measure on the `mobile-perf` project and put the numbers in the report.
- If a shadow or a reflection changes outside a region, `verify` fails by design. Grow the region or change the light; never loosen the check.
- Scene interaction specs are `@visual` (memory `three-js-specs-not-in-ci`). The static-mode solve and `verify` run in CI.

## Acceptance criteria

- [ ] **AC1**: The five gates are in the report in order, each with stills and a written critique, and the direction sheet is in the research note.
  - _Verify (code):_ The report's sections, the gate commits in `git log`, and the image paths.
- [ ] **AC2**: `puzzles:verify` proves Room 12 has exactly seven differences, on the data and on the renders.
  - _Verify (cli):_ `pnpm puzzles:verify`, its line for `scene-difference/room-12-3d`.
- [ ] **AC3**: The puzzle is solved from start to finish in live mode and in static mode, and each note shows only once its difference is found.
  - _Verify (browser):_ A live run at 1440x900 and 390x844 in both themes (`@visual`), and a static run in CI; `grep` the page and the built chunks for each note: no match.
- [ ] **AC4**: The two fact-carrying differences can be found and their notes read at 390x844, and their notes agree with the accusation's fact for step 3.
  - _Verify (browser + code):_ Screenshots of each, found and investigated, in both themes; the two texts side by side in the report.
- [ ] **AC5**: The room keeps the budget.
  - _Verify (browser):_ The `mobile-perf` numbers against T236's ceilings.
- [ ] **AC6**: The puzzle is not reachable before step 3's release, is listed after it, and the epilogue links to it.
  - _Verify (browser):_ A local build with `TRAIL_AIR_DATE` in the future (the solve page is a 404) and in the past (listed, and the link shows on a solved trail).
- [ ] **AC7**: The art review is recorded as CLEAR.
  - _Verify (code):_ The reviewer's verdict in the report, with a finding or a "clear" against each gate.
- [ ] **AC8**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ The preview's puzzle in live mode at 1440x900 and 390x844, and with WebGL disabled.
- [ ] **AC9**: Gates pass, with the scene specs in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
