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

T329 proved that a generator can make rooms for the 3D spot the difference that hold beside Room 12, and left the kit, the generator and three draft rooms in the repository. Read "Generated rooms (T329)" in `docs/research/three-js-set-pieces.md` first: this ticket is what that note recommends. A player has one 3D room to open today, and it belongs to the trail. This gives them a shelf of eight.

## Decisions

1. **Eight rooms:** the T329 rooms the art director passed, and enough new ones to make eight, at least two of each type.
2. **The plan stays in code and travels in the payload.** `load.ts` reads the plan by its scene key and the strict payload schema gains `plan: planSchema.optional()`; the solver derives the scene from it (`sceneOf`) and the live canvas draws it. The static map is imported by server code and scripts only, so a new room adds nothing to the page's JavaScript. No table and no migration: the note says why, and holds the table shape for when plans are edited outside the repository. The plan is not **(S)**, as both rooms already reach the client; regions and notes stay **(S)**.
3. **Two rooms on the day it ships, then one each Monday** (`publishedAt`), so This Week has something new for six weeks.
4. **Curated.** Every note is read and rewritten where it could mean either of two things ("the picture on the wall" in a room with three), every title is a room of the Hollin Moor with its own name, and the difficulty is set by hand from the measured one. No room has two crooked pictures, and no two rooms next to each other in the release order share a type, a rug and a breast.
5. **A fourth grammar, and new pieces for it.** The three types are siblings. Add one that is not a hearth with seats round it: **a dining room** (a long table laid for a meal, chairs to both sides, a sideboard, the hearth on a side wall). It needs a dining table, a sideboard and a place setting in the kit.
6. **A third close view is allowed** where it raises the yield: four viewpoints, sixteen renders, and never more than 1.5 MB a room.

## Scope

**In**

- The plan in the payload (decision 2), for the live and the static mode, and offline (`src/puzzles/offline-pictures.ts` lists a generated room's renders).
- The dining room grammar and its pieces, with unit tests, and its yield over 200 seeds added to the note's table.
- Eight content files with `publishedAt`, their plans and renders, and a card still for each (`cardCrops`, `scripts/dev/make-og.ts`, from the `original` render only).
- A regeneration test beside `verify-regeneration.test.ts`: each committed plan and its regions are what its seed, count and generator version produce, up to the data proof. A curated change of notes, title or difficulty does not fail it; a change of a plan does. A later change to the generator adds a version and leaves the old one frozen (`GeneratorVersions`).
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

- **Art review: yes**, for every room, at the three sizes and in both themes. A room that is NOT CLEAR is not published: generate another.
- A change to the kit makes every room's renders stale, Room 12's included. Finish the kit work first, then render, and compare Room 12 with `pnpm tsx scripts/dev/compare-scene-renders.mts room-12`: 0 changed blocks.
- Changing the generator changes what a seed lays out. If a grammar or a rule changes, the three T329 rooms have to be generated again or frozen under version 1.
- `yield-scenes.mts` takes about five minutes for 600 seeds with three workers, against a dev server.
- The difficulty formula is a first guess (rank correlation 0.61 with one hand ranking). Once a room has a month of plays, compare it with which differences players find last.

## Acceptance criteria

- [ ] **AC1**: Eight generated rooms are in the content, at least two of each type and one or more dining rooms, and pass the unchanged proof.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0; `git diff origin/main -- src/puzzles/scene-difference/verify.ts` shows no loosened check; `ls content/scene-difference` lists them.
- [ ] **AC2**: The plan reaches the client in the payload, and no plan is in the page's JavaScript.
  - _Verify (unit):_ The payload leak test: the strict schema accepts a payload with a plan and rejects one with a region or a note.
  - _Verify (cli):_ After `pnpm build`, a `grep -rl` for a generated scene's key in `.next/static/chunks` finds nothing.
- [ ] **AC3**: A generated room is solved to the end, live and without WebGL.
  - _Verify (browser):_ `e2e/scene-difference-live.spec.ts` on the desktop and mobile projects.
- [ ] **AC4**: Every committed plan is what its seed produces.
  - _Verify (unit):_ The regeneration test passes, and fails when one placement in one plan is moved by a millimetre (show both).
- [ ] **AC5**: Every room keeps the budget.
  - _Verify (browser):_ `data-triangles` and `data-calls` for each room under 250,000 and 600 for both rooms together, and the `@perf` fly on the heaviest one with a median of 16.7 ms.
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
- [ ] **AC11**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
