---
id: T214
title: "Spike: a working Desk scene (previews on sheets, picking up and sifting a pile, props modelled properly)"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T214: Spike: the working desk

## Context

User request (2026-12-02): the three.js Desk hero looks crude and does nothing. It shows six grey boxes on a slab, one per category, and the only data it carries (solves per category) is in the charts below it. The decision is to keep three.js and rebuild the hero as the player's real desk: puzzles in progress and today's dailies lie on it in piles of sheets showing their actual previews; the player picks a pile up, sifts through it and opens a sheet (T215). Three things are unknown and this time-boxed spike settles them: how a puzzle's preview gets onto a sheet in the scene, how picking up and sifting should feel and read, and how good the props can look inside the flat, ink-outlined style.

## Scope

**In**

- **Preview on a sheet.** Prototype at least two ways and compare them on a crossword, a sudoku, a chess position and a gear daily, in Paper and Ink, at the size a sheet has in the scene:
  1. Rasterise the server-rendered preview SVG to a `CanvasTexture`: clone the node, inline the computed fills, strokes and fonts, serialise, draw to a canvas.
  2. `CSS3DRenderer` (in `three/addons`, no new dependency): the real preview DOM node placed in the scene's space above the WebGL canvas.
  For each: is it legible, do digits and letters keep their typeface (an SVG drawn as an image cannot load web fonts), does it sit correctly under props and shadows, what does it cost per sheet in milliseconds and memory, and does it survive a theme change.
- **Prop quality.** Model three props to the standard the build will be held to, and screenshot them beside the current ones: a chess piece turned with `LatheGeometry` from a profile (pawn, and one of rook, bishop or queen), a hexagonal pencil with a sharpened tip and a painted band, and a closed book with a cover, a page block and a spine. Toon material, ink outlines, one hard shadow, as the rules require. Decide how outlines are drawn on curved solids (`EdgesGeometry` with a threshold angle, or an inverted-hull outline) so a lathe-turned piece has a silhouette line and not a line per facet.
- **Pick up and sift.** Prototype the interaction T215 is built on with one pile of six sheets: press the pile and it rises to the camera as a hand with the front sheet readable; next and previous leaf through it; press the desk to put it back. Drive it from pointer, touch swipe and from focus moving through a list of DOM links. Find the held sheet's size and angle at which a title and a preview are readable at 1280px and 640px, the motion that reads as paper in the hard-edged style (about 200 ms, no blur), and confirm it all works with `frameloop="demand"`.
- All prototypes go in `/dev/kitchen-sink` under "Three.js set pieces", each behind its button, like T162's.
- **Write-up:** a new section in `docs/research/three-js-set-pieces.md` with the screenshots' findings, the numbers, the chosen preview method, the outline method, the held-hand geometry and timings, and the chunk size if anything is added. If neither preview method is good enough, say so and recommend the fallback (sheets carry the type's glyph and title only, previews stay in the cards).
- Update T215 in the same PR where the findings change its scope or notes.

**Out**

- Changing the live Desk (T215).
- New dependencies. `drei` stays out; use `three/addons` or write the small part needed.

## Notes

- Sheets are paper in both themes (`paper-sheet`), so the texture is the Paper rendering of the preview even on Ink.
- The knight cannot be turned on a lathe. If a knight is wanted in T215, it is an extrusion of the cburnett path with a turned base; say which pieces the build should use.
- `.claude/rules/design-system.md` says pieces are extruded from the cburnett paths. If lathe profiles win, change the rule in this PR.
- Frame-time method and caveats as in T162 (headless is vsync-locked; it proves the main thread keeps up, not GPU cost).

## Acceptance criteria

- [ ] **AC1**: Both preview methods are runnable on the kitchen sink for the four puzzle kinds.
  - _Verify (browser):_ on `/dev/kitchen-sink`, each button mounts its prototype with no console errors. Screenshots in Paper and Ink at 1280px, saved under `.verification/T214/`.
- [ ] **AC2**: The three props are on the kitchen sink beside the current pawn, pencil and notebook.
  - _Verify (browser):_ screenshot in both themes; each prop has a continuous silhouette outline and a hard shadow, and no rule in `design-system.md` §Three.js scenes is broken.
- [ ] **AC3**: The pick-up-and-sift prototype works by pointer and by keyboard on the kitchen sink.
  - _Verify (browser):_ click the pile, sift forward twice and back once, put it down; repeat with Tab, arrow keys and Escape. Screenshots of the held hand at 1280px and 640px in both themes, with the front sheet's title legible.
- [ ] **AC4**: The research document names the preview method, the outline method and the pieces to model, with the measurements behind each choice.
  - _Verify (cli):_ `docs/research/three-js-set-pieces.md` has a "Working desk (T214)" section with a results table and a recommendation.
- [ ] **AC5**: Nothing on a production route changes.
  - _Verify (cli):_ `git diff origin/main --stat` touches only `src/app/dev/`, `src/components/three/`, docs and rules.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
