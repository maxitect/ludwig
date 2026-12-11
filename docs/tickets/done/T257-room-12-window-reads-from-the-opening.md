---
id: T257
title: "Room 12 in 3D: the window reads from the opening view, its frost and snow plain, and faces the player after the fly"
milestone: M12
epic: E16
depends_on: [T245]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.3", "docs/research/snowed-in-case.md", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T257: Room 12's window reads from the opening view

## Context

T245's art review cleared Room 12 with two residual notes on the right-wall window. From the 1440 opening frame the window reads small and almost black: it is night, and the snowy hillside T245 added shows only in the lower panes of the static views. After the live fly to the window, it is still seen at a slant. The window carries half of step 3's fact ("The window was frozen shut under unbroken snow"), through two differences: the frosted glass and the unmarked drift outside. If the player can't see snow through the glass, the fact isn't fair. That matters most if T246 makes this room step 3 of the trail.

Stills for reference: `docs/research/room-12-3d/review-1440-paper-opening.jpg`, `review-1440-ink-opening.jpg` and `review-390-paper-found-window.jpg`. The model is `src/puzzles/scene-difference/scenes/room-12/model.ts`. Three.js art ticket: Opus implementer, brutal art review.

## Scope

**In**

- **Light outside.** A night that still reads as snow: moonlight or a lit balcony on the snow, so the drift, the rail and the firs read through every pane in both themes. Keep it identical in both rooms, so the render proof still passes.
- **Glass and frost.** The frost crust and its fern crystals read against the lit snow without a fly. The window's two differences stay hard enough to need comparing, never visible as an odd patch from the opening frame.
- **The window's live view.** The fly to the window ends facing it, square on, with the frost and the drift filling most of the pane at 1440x900 and 390x844.
- **Renders.** Regenerate the window's static views with `pnpm scenes:render` and commit them. `puzzles:verify` passes.
- **Construction.** Keep T245's fixes: the window sits in its opening in the 260 mm wall, flush with the plaster, and the walnut band runs unbroken round the room as the window's head trim.

**Out**

- The trail swap (T246).
- The rest of the room, unless a change here needs it (say so in the report).

## Notes

- Budget, from the research note: per page, 60k triangles and 150 draw calls per room, one 1024² shadow map, 24 MB of textures, and a fly median of 16.7 ms on `mobile-perf`. T245 left about 78k triangles and 180 draws a frame for both rooms.
- The design rules' "3D rooms" section (`.claude/rules/design-system.md`) allows warm point lights and tinted CC0 maps. A cool light for the moon is within it. Don't add a glow or bloom pass.
- `scene.ts` holds no region or note. A note leaves the server only through `tapRay` or `loadFound`.

## Acceptance criteria

- [ ] **AC1**: From the opening frame at 1440x900, snow, the balcony rail and firs read through the window panes in both themes. On a phone, the window's two differences are found and their notes read.
  - _Verify (browser):_ live screenshots at 1440x900 and 390x844 in Paper and Ink, on a hardware GPU, in the report and `docs/research/room-12-3d/`.
- [ ] **AC2**: After the fly to the window, the camera faces it square on, and the frost and the drift fill most of the pane at both sizes.
  - _Verify (browser):_ the live spec's window fly at both sizes, with screenshots.
- [ ] **AC3**: Neither window difference is visible from the opening frame without comparing.
  - _Verify (browser):_ the reviewer's verdict, with the opening stills of both rooms side by side.
- [ ] **AC4**: Both rooms still render the same everywhere outside the seven regions. Every content file verifies.
  - _Verify (cli):_ `pnpm puzzles:verify` reports every file ok.
- [ ] **AC5**: The budget holds.
  - _Verify (cli):_ the `@perf` fly on `mobile-perf` reports triangles, draw calls and a median of 16.7 ms or less, in the report.
- [ ] **AC6**: The art reviewer's verdict is CLEAR.
  - _Verify (browser):_ the review section of the report.
- [ ] **AC7**: The window reads on the PR's preview, with Room 12 released on the preview's Neon branch for the check and set back afterwards.
  - _Verify (deploy):_ preview screenshots in the report.
- [ ] **AC8**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
