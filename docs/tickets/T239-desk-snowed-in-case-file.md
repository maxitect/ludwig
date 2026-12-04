---
id: T239
title: "The Snowed-In Case on the Desk: the case's own file, tied with red cord, its boxes ticked as steps are solved"
milestone: M12
epic: E16
depends_on: [T233, T242]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §5.3", "SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T239: The Snowed-In Case on the Desk

## Context

T233 (spike, "Christmas on the Desk (T233)" in `docs/research/three-js-set-pieces.md`) recommends that the trail lives on the Desk as one object: the case's own manila file, tied with red cord, on the desk's front right corner and on the floor at the easel's foot, its cover showing the trail's state, and opening `/snowed-in` when pressed. **Time-critical: merge by 15 December**, so it is up in its teaser state before step 1 opens on 20 December. If it slips, the trail's card (T186) still carries the trail on the Desk.

The prototype is on `/dev/kitchen-sink` → "Three.js set pieces" → `christmas-desk` (`christmas-props.tsx`: `TrailFile`, `drawTrailCover`, `Tied`; `christmas-desk.tsx`: placement and the moved pencil, pawn and bishop). Stills of every state: `docs/research/christmas-desk/`.

## Scope

**In**

- **Data.** `getDesk` (or the Desk's server component) adds `trail: { released: number; solved: number; closed: boolean } | null`: null when `isTrailTeaserOpen()` is false or `isTrailCardOver()` is true; otherwise `released` from `getTrailSteps`, `solved` from `getSolvedPuzzleIds` over the seven step ids, and `closed` when step 7 is among them. Nothing else of the trail enters the payload: no titles, no slugs of unreleased steps, no facts, never `CASE_CLOSED` or the summing-up (SPEC §5.3).
- **The file (desk, from `sm`).** On the top's front right corner (x 0.525, z 0.155), a manila wallet (320 x 240 mm) with papers that thicken a sheet per solved step and a cover drawn like the case files (`sheet-art.ts`): HOLLIN MOOR HOTEL · ROOM 12, THE SNOWED-IN CASE, seven ruled boxes (ruled diagonal: not out; empty: out, unsolved; red tick: solved) and one line: FIRST CLUE 20 DECEMBER (from `stepReleaseDate(1)`, never the air date), N OF 7 CLUES ARE IN, N OF 7 SOLVED, or the red CLOSED stamp. Red cord tied once, front to back, over the bare manila right of the label, with a bow halfway down, until closed; off once closed. While the file shows, the pencil lies at the front edge below it and the pawn and bishop stand between the nameplate and the tray; otherwise they keep T227's places.
- **The file (easel, under `sm`).** Standing on the floor between the front legs, leaning back on the cross rail, cover square to the camera; placed from `EASEL`'s constants so it follows T231 if that lands first.
- **Opening it.** Pressing or tapping the file goes to `/snowed-in`. It is a link in the hero's link list (keyboard: "The Snowed-In Case, 3 of 7 solved", or the state's words), published in `data-anchors` like the Casebook, and the hidden description names it.
- **Shelves, reduced motion, no WebGL:** unchanged; the trail's card (T186) is the trail's place there.
- Update SPEC §5.3 (the cards and the Desk), SPEC §6.3 and the research note.

**Out**

- The Christmas dressing (T238).
- Picking the file up into a hand of step sheets, a pile of steps, or a telegram before 20 December (all considered and not recommended in T233).
- Any change to the trail's puzzles, dates, release or rules (M9).

## Notes

- **Art review: yes** (`docs/tickets/ART-REVIEW.md`).
- It is the same object as the file on `/snowed-in` (T242): reuse its cover design, so pressing the file on the Desk lands on that file.
- Also NOT CLEAR: a cover that cannot be read at 1024x768 on the desk or 360px wide on the easel.
- **Three.js ticket: built by an Opus implementer, reviewed by a brutal art director** (memory `brutal-art-review-for-3d`). The cover must be legible at 1024 x 768 on the desk and 360 px wide on the easel; the cord must read as cord, not a red line glitch.
- Test every state with `TRAIL_AIR_DATE` (T179): a future date for teaser, one that releases three steps for "open", and the playthrough fixtures for part solved and closed. Signed-in only (the Desk is).
- `Tied` (the cord) is shared with T238: whichever ticket lands second imports the first one's copy rather than moving the prototype's again.
- Budget from T233: about +1,700 triangles and +20 draw calls; the cover is 640 x 480, redrawn only when the state changes.
- The file's cord and cover are static: no animation, so the frame loop is unchanged.
- Scene specs are `@visual` (never in CI). The payload check runs in CI.

## Acceptance criteria

- [ ] **AC1**: The Desk's payload carries only `{ released, solved, closed }` for the trail, and none of `CASE_CLOSED`, the summing-up, a fact, an elimination or an unreleased step's title or slug.
  - _Verify (code):_ A DB test of the Desk read with three steps released and one solved; a grep of the signed-in Desk's HTML and RSC payload for each forbidden string returns nothing.
- [ ] **AC2**: The file shows in each state (teaser, open, part solved, closed) on the desk and the easel, in both themes, and not at all before the teaser's date or after the card's window.
  - _Verify (browser):_ Screenshots at 1440x900, 1024x768 and 390x844, Paper and Ink, for the four states and for "gone" (a `TRAIL_AIR_DATE` long past).
- [ ] **AC3**: Pressing the file on the desk, tapping it on the easel, and Enter on its link each open `/snowed-in`.
  - _Verify (browser):_ A `@visual` spec through `data-anchors` (pointer and touch) and the link list (keyboard).
- [ ] **AC4**: The file covers no pile, tab, drawer or button; every existing desk and board interaction still works with it there.
  - _Verify (browser):_ `e2e/desk-scene.spec.ts`, `desk-drawers.spec.ts` and `desk-board.spec.ts` pass with the trail open.
- [ ] **AC5**: The art review is recorded as CLEAR.
  - _Verify (code):_ The reviewer's verdict in the report.
- [ ] **AC6**: On the PR's preview the file shows in its teaser state (default air date) and opens `/snowed-in`.
  - _Verify (deploy):_ Screenshots of the preview at 1440x900 and 390x844 and the URL after a click.
- [ ] **AC7**: Gates pass, with the desk and board `@visual` specs in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
