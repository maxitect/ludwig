---
id: T334
title: "A shelf of generated 3D rooms: eight curated rooms for spot the difference, made by the T329 generator and released a week apart"
milestone: M12
epic: E16
depends_on: [T329]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §2.3", "SPEC §6.3", "SPEC §7.4.4", "docs/research/three-js-set-pieces.md", "docs/tickets/ART-REVIEW.md"]
skills: []
---

# T334: A shelf of generated 3D rooms

## Context

T329 showed that a generator can make rooms for the 3D spot the difference that hold beside Room 12: the art director passed two of its three. It left the kit, the generator and the three draft rooms in the repository. Read "Generated rooms (T329)" in `docs/research/three-js-set-pieces.md` first: this ticket is what that note recommends. A player has one 3D room to open today, and it belongs to the trail. This gives them a shelf of eight.

## Decisions

1. **Eight rooms:** the two T329 rooms the art director passed (`hotel-bedroom-47` and `parlour-131`, once decision 7 is done), and six new ones, at least two of each type, the new dining room included. `study-26` did not pass: delete it with its renders and generate other studies.
2. **The plan stays in code and travels in the payload.** `load.ts` reads the plan by its scene key and the strict payload schema gains `plan: planSchema.optional()`; the solver derives the scene from it (`sceneOf`) and the live canvas draws it. The static map (`scenes/plans.ts`) is imported by server code and scripts only, so a new room adds nothing to the page's JavaScript. Four client files reach it today, through `scenes/index.ts` or `scenes/rooms.ts`: `solver.tsx`, `live-canvas.tsx`, `preview.tsx` and the dev route's `render-canvas.tsx`. The dev route is in the production build even though it answers 404 there, so it must be sent its plan too (a prop from the server, or the `scene-shot` event), or the chunk grep in AC2 fails. No table and no migration: the note says why, and holds the table shape for when plans are edited outside the repository. The plan is not **(S)**, as both rooms already reach the client; regions and notes stay **(S)**.
3. **Two rooms on the day it ships, then one each Monday** (`publishedAt`), so This Week has something new for six weeks.
4. **Curated.** Every note is read and rewritten where it could mean either of two things ("the picture on the wall" in a room with three), every title is a room of the Hollin Moor with its own name, and the difficulty is set by hand from the measured one. No room has two crooked pictures, and no two rooms next to each other in the release order share a type, a rug and a breast.
5. **A fourth grammar, and new pieces for it.** The three types are siblings. Add one that is not a hearth with seats round it: **a dining room** (a long table laid for a meal, chairs to both sides, a sideboard, the hearth on a side wall). It needs a dining table, a sideboard and a place setting in the kit.
6. **A third close view is allowed** where it raises the yield: four viewpoints, sixteen renders, and never more than 1.5 MB a room.
7. **Fix what the T329 art review found before generating anything** (`docs/tickets/reports/T329.md`, "Art review"), as rules of the generator, not of the proof:
   - **A difference shows in the view that gives it its tap.** In the study, the gap in the bookcase changed 41 pixels of a 358 px pane from the opening view and none at all in the close view chosen for it: the case stood edge-on and hid it. A region that is a tap wide only in a close view must show a change there, in both themes, and a change has a least size on a 358 px pane from the opening view. Set it so that Room 12's candle (12 pixels) is the faintest thing allowed, and prefer more.
   - **No close view is filled by the back of a chair.** The study's left view was filled for a third of its width by an armchair's back, cut by the frame. Reject a close view where something that is not a difference stands between the camera and the regions and is cut by the frame's edge.
   - **One hour a room.** The parlour and the study each had a longcase clock at 10:08 and a mantel clock at 4:40, which reads as a clue in a puzzle about differences. Every clock in a room tells the same time.
   - **The bedroom must not be Room 12's plan again.** Bed on the left, hearth in the middle, chair and window seat on the right is Room 12. Of the bedrooms published, at least one has the bed on the other side, or the hearth on a side wall.

## Scope

**In**

- The plan in the payload (decision 2), for the live and the static mode, and offline (`src/puzzles/offline-pictures.ts` lists a generated room's renders).
- The dining room grammar and its pieces, with unit tests, and its yield over 200 seeds added to the note's table.
- Eight content files with `publishedAt`, their plans and renders, and a card still for each (`cardCrops`, `scripts/dev/make-og.ts`, from the `original` render only).
- A regeneration test beside `verify-regeneration.test.ts`: each committed plan and its regions are what its seed, count and generator version produce, up to the data proof. A curated change of notes, title or difficulty does not fail it; a change of a plan does. Nothing generated is published yet, so finish every change to the generator first and generate all eight from the one version that results; do not keep a frozen copy of version 1. A change after they are published adds a version and leaves the old one frozen (`GeneratorVersions`).
- `scene-difference-live.spec.ts` plays one generated room to the end, live and static. It is not on the trail, so it runs without `TRAIL_AIR_DATE`.
- `public/scene-difference/` selects that spec in `scripts/ci-changes.mts`.
- A ceiling on the repository's growth, tested: at most 1.5 MB of renders a room.
- SPEC: §2.3 and §6.3 (generated rooms, the kit, the plan), and the payload in §7.4.4.

**Out**

- Dailies: the Vercel build cannot render.
- Differences hidden from the opening view. They need a change to the proof.
- A room editor, and tables for the plan.
- Any loosening of `verifyData` or `verifyRenders`.

## Notes

- **Art review: yes**, for every room, at the three sizes and in both themes. The art director's CLEAR is enough to merge (user, 2026-12-31). A room that is NOT CLEAR is not published: generate another. If a type still has no second CLEAR room after three rounds, ship the rooms that are CLEAR, as long as there are four or more, and list the shortfall in the report.
- `hotel-bedroom-47` and `parlour-131` keep their CLEAR only if they come out of the finished generator the same but for the clocks. If a rule lays them out differently, they are new rooms and are judged again.
- A change to the kit makes every room's renders stale, Room 12's included. Finish the kit work first, then render, and compare Room 12 with `pnpm tsx scripts/dev/compare-scene-renders.mts room-12`: 0 changed blocks.
- `GENERATOR_VERSION` is part of the seed, so raising it lays out every seed afresh. A rule that only rejects more leaves the layouts of the seeds it keeps as they were: do not raise the version for one before anything is published.
- A draft's renders are static files, so they can be fetched on production by their path. Nothing links to them.
- `yield-scenes.mts` takes about five minutes for 600 seeds with three workers, against a dev server.
- The difficulty formula is a first guess (rank correlation 0.61 with one hand ranking). Once a room has a month of plays, compare it with which differences players find last.

## Acceptance criteria

- [ ] **AC1**: Eight generated rooms are in the content, at least two of each of the four types, and pass the unchanged proof.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0; `git diff origin/main -- src/puzzles/scene-difference/verify.ts` shows no loosened check; `ls content/scene-difference` lists them.
- [ ] **AC2**: The plan reaches the client in the payload, and no plan is in the page's JavaScript.
  - _Verify (unit):_ The payload leak test: the strict schema accepts a payload with a plan and rejects one with a region or a note.
  - _Verify (cli):_ After `pnpm build`, a `grep -rl` for a generated scene's key in `.next/static/chunks` finds nothing.
- [ ] **AC3**: A generated room is solved to the end, live and without WebGL.
  - _Verify (browser):_ `e2e/scene-difference-live.spec.ts` on the desktop and mobile projects.
- [ ] **AC4**: Every committed plan is what its seed produces.
  - _Verify (unit):_ The regeneration test passes, and fails when one placement in one plan is moved by a millimetre (show both).
- [ ] **AC5**: Every room keeps the budget.
  - _Verify (browser):_ Each version of each room is under 60,000 triangles and 150 draw calls, its shadow pass included (`parlour-131` is at 57,788), the live page's `data-triangles` and `data-calls` are under 250,000 and 600 for both, texture memory is under 24 MB a page, and the `@perf` fly on the heaviest room has a median of 16.7 ms.
  - _Verify (cli):_ No render over 150 KB and no room over 1.5 MB.
- [ ] **AC6**: The camera of every room stays in free air.
  - _Verify (unit):_ The seeded 2,000-move test in `derive.test.ts` passes for every scene.
- [ ] **AC7**: The rooms are found where players look: on the type's shelf and in This Week from their day, and not before it.
  - _Verify (browser):_ Screenshots of the shelf and This Week at 1280px and 390px in both themes, with each published room's own still; a room whose day has not come answers 404 and is not listed.
- [ ] **AC8**: The art director has passed each published room.
  - _Verify (browser):_ The report holds each room's opening view and close views at 1440x900, 1024x768 and 390x844 in Paper and Ink, and a CLEAR for each.
- [ ] **AC9**: Room 12 is unchanged.
  - _Verify (cli):_ `compare-scene-renders.mts room-12` prints 0 changed blocks for all twenty renders.
- [ ] **AC10**: It works on the preview.
  - _Verify (deploy):_ Open the first two rooms' solve pages through a share link; each draws, and a tap on a difference is found.
- [ ] **AC11**: The generator keeps decision 7's rules.
  - _Verify (unit):_ A test for each: a difference that does not show in its close view is rejected (the T329 study's bookcase gap is the case), a close view blocked by a chair is rejected, and all the clocks in a layout tell one hour.
  - _Verify (cli):_ For every published room, the report lists the changed pixels of each difference on a 358 px pane, in the opening view and in the view that gives it its tap, in both themes. None is 0.
- [ ] **AC12**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
