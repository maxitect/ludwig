---
id: T247
title: "The easel's plan chest: the desk's drawers, the note under the pad and the case files on portrait screens"
milestone: M12
epic: E16
depends_on: [T232]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T247: The easel's plan chest

## Context

T232's spike recommends a low plan chest between the easel's legs as the easel's drawers (`docs/research/three-js-set-pieces.md`, "The easel's drawers (T232)", with stills in `docs/research/easel-drawers/`). Today a player on a phone or a portrait tablet cannot reach the hidden puzzles, the case files or the locked drawers, and cannot find the note under the calendar pad.

**Human step first.** The user confirms or changes the direction on T232's preview (`/dev/kitchen-sink`, "Three.js set pieces", `easel-drawers`; the plan chest, the portfolio and the board's back are all there). Do not start building before that answer is in this ticket's Notes. If the user picks another direction, rewrite the scope and criteria below for it first.

## Scope

**In**

- The chest from T232's prototype (`src/app/dev/kitchen-sink/three-spike/plan-chest.tsx`) moved into the board's scene: `src/components/three/` for the model (the chest, its drawers, the label holders), `src/components/desk/desk-scene/` for the dressing and interaction. Two banks of three drawers, the desk's escutcheon and key on the top two, label holders numbered 1 to 6.
- `easel.tsx`'s `EASEL` takes the raised ledge (+180 mm: the front legs and the rear prop grow at the top, the feet stay), and `EASEL_SHOT` frames the taller easel; every piece placed from `EASEL` (the name board, the holly, the file) follows.
- The calendar pad (the streak) on the chest top's front right, the note under it, as on the desk; the Snowed-In Case's file on the chest top while the trail is on, leaning back 32 degrees, set 100 mm in from the back (the prototype's `FILE_AT`) so a clear gap shows between its top edge and the name board. It keeps T231's rules for the file: its title and state line uncovered by any control, its `trail` anchor published, a tap opens `/snowed-in`. Its top stops short of the rear leg (no view shows the gap); give it a real support if the review can see one is missing.
- The board hero (`board-hero.tsx`) drives the same `drawersReducer` the desk uses: `view: "desk"` is the easel, `"drawers"` the chest, an open drawer the look into it, `under-pad` the look down on the top. A press on the chest from the easel lowers the camera to it; the band shows Back to the board there, and Open / Put back with a card in hand; a caption above the band says what a place holds or what opens it.
- The page's Your Desk heading fades out and takes no presses while the camera is at the chest, as the desk's does while a drawer is open (`desk-scene.spec.ts`, "while a drawer is open the faded heading takes no presses"): in the chest views the board's cards are behind it and the two sets of lettering collide.
- A drawer's box and contents are drawn only while it is open or moving (the prototype's `ChestDrawer`); shut, none of it can be seen.
- The board hero's Christmas line for screen readers (`board-hero.tsx`, "two parcels ... stand at its foot") says where the parcels now stand: on the floor beside the chest, to its left.
- A hidden puzzle is taken from its drawer (or from under the pad) into the hand as a board card is (T218's held card), and opened from there; a case file opens the existing `CaseFileDialog`.
- The "In the drawers" list (`DrawerList`) joins the board hero's link lists, focus driving the camera as the board's cards do.
- Anchors for the chest, the pad, each drawer and each thing in an open drawer in `data-anchors`.

**Out**

- New hidden puzzles, case files or locks (content is unchanged).
- The desk's out-tray, pencil, pawn and bishop on the easel (T218's "no extras on phones" stands).
- The Casebook at the easel: the user said yes in T248 (2026-12-04). The book stands on the floor beside the chest, outside its footprint, on the chest's right (the parcels take its left); T250 places it from the easel's constants, clear of the chest's drawers and the file. This ticket draws nothing for it, and leaves the floor beside the chest clear. (T235's prototype stood it at the right foot, x = 0.33 m, in front of the chest's right bank: that place is not free with the chest.)
- **The parcels at the easel** (user, 2026-12-04): T238's two parcels stand on the floor beside the chest, on its **left**, outside its footprint and the easel's left leg, in season only. They stay clear of the drawers' travel, the Snowed-In file and the controls band (T231's fit: nothing behind the controls). The Casebook (T250) takes the chest's **right**. Place them from `EASEL`'s and the chest's constants, not by eye.

## Notes

- **Direction confirmed (2026-12-04).** The user reviewed T232's preview and confirmed the plan chest ("easel drawers look good"). The user also chose (2026-12-04) where the Christmas parcels go: on the floor beside the chest, on the left, opposite the Casebook on the right.
- Three.js ticket: Opus implementer, brutal art-director review (`docs/tickets/ART-REVIEW.md`). Scene-interaction specs are `@visual` (never in CI); `e2e/easel-drawers-spike.spec.ts` is the prototype's and becomes the hero's.
- Data: nothing new. The board hero already receives the Desk's `drawers` (`getDeskDrawers`), so a drawer opened on the desk is open on the easel and the reverse.
- T232 found that the first `useFrame` can run before passive effects, so a publish timer cleared in an effect's cleanup is cleared by strict mode's replay and the anchors never appear in development. Clear and re-arm on a change of view, as `desk-canvas.tsx`'s `Anchors` does, rather than only on unmount.
- Budget measured in the prototype (T232): see the research note's table.

## Acceptance criteria

- [x] **AC0**: The user has confirmed the direction on T232's preview, and the answer is recorded in Notes.
  - _Verify (code):_ The Notes line exists.
- [ ] **AC1**: On a portrait screen the easel shows the chest between its legs with six drawers; the two top drawers carry the desk's lock, the key left in an opened one; from 360 x 780 to 1024 x 1366 the easel, the chest and the controls fit one screen under the header. T231's checks still hold on the raised easel: a 40-character name reads on the name board at 360 x 780, and with the trail on the file's title is not covered by the name board or any control and a tap on it opens `/snowed-in`.
  - _Verify (browser):_ Stills in Paper and Ink at 360 x 780, 390 x 844, 768 x 1024 and 1024 x 1366; the CI fit spec (`desk-layout.spec.ts`), `desk-board.spec.ts`'s check that no control covers the `trail` anchor, and `desk-trail.spec.ts`'s tap at the easel still pass.
- [ ] **AC2**: By touch and by keyboard at 390 x 844, a player finds the note under the pad and takes it, tries a locked drawer (it rattles and the caption gives its message), opens an unlocked one, takes a hidden puzzle into the hand and opens it, and opens a case file.
  - _Verify (browser):_ A `@visual` Playwright spec on the signed-in Desk, with screenshots.
- [ ] **AC3**: A drawer opened by solving on the desk is open on the easel and the reverse: both read the same `getDeskDrawers` result.
  - _Verify (browser):_ Unlock the left top drawer (solve the note's anagram), then rotate the viewport: the drawer is open in both heroes.
- [ ] **AC4**: The art-director review is CLEAR.
  - _Verify (browser):_ Per `docs/tickets/ART-REVIEW.md`, at 390 x 844 and 768 x 1024 in both themes, every state above.
- [ ] **AC5**: The board's chunk grows by no more than 6 KB gzipped. With shut drawers' boxes not drawn, the easel's resting frame at 390 x 844 (trail on, shadow pass included) stays under 52,000 triangles and 290 draw calls, and a drawer's open view under 50,000 and 300 (the prototype measured 49,298 and 272, and 46,796 and 287).
  - _Verify (cli):_ The build's chunk sizes before and after; `gl.info` at rest at the easel and with the left top drawer open.
- [ ] **AC5b**: On a throttled phone the chest's moves keep frame: lowering to the chest, opening a drawer and taking a card into the hand drop no more frames than the easel's own card pick-up does today.
  - _Verify (browser):_ A `@perf` spec in the `mobile-perf` project (390 x 844, 4x CPU throttle, production build), as `landing-walls.spec.ts` measures its scrub: median and worst frame for each move, against the board's pick-up measured the same way on `main`.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
