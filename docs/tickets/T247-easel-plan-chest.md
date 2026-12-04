---
id: T247
title: "The easel's plan chest: the desk's drawers, the note under the pad and the case files on portrait screens"
milestone: M12
epic: E16
depends_on: [T232]
migrations: false
requires_human: true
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
- The calendar pad (the streak) on the chest top's front right, the note under it, as on the desk; the Snowed-In Case's file on the chest top against the rear leg while the trail is on.
- The board hero (`board-hero.tsx`) drives the same `drawersReducer` the desk uses: `view: "desk"` is the easel, `"drawers"` the chest, an open drawer the look into it, `under-pad` the look down on the top. A press on the chest from the easel lowers the camera to it; the band shows Back to the board there, and Open / Put back with a card in hand; a caption above the band says what a place holds or what opens it.
- A hidden puzzle is taken from its drawer (or from under the pad) into the hand as a board card is (T218's held card), and opened from there; a case file opens the existing `CaseFileDialog`.
- The "In the drawers" list (`DrawerList`) joins the board hero's link lists, focus driving the camera as the board's cards do.
- Anchors for the chest, the pad, each drawer and each thing in an open drawer in `data-anchors`.

**Out**

- New hidden puzzles, case files or locks (content is unchanged).
- The desk's Casebook, out-tray, pencil, pawn and bishop on the easel (T218's "no extras on phones" stands).
- The parcels at the easel's foot: with the chest there, T238's parcels are not drawn at the easel; the holly on the board carries the season.

## Notes

- Three.js ticket: Opus implementer, brutal art-director review (`docs/tickets/ART-REVIEW.md`). Scene-interaction specs are `@visual` (never in CI); `e2e/easel-drawers-spike.spec.ts` is the prototype's and becomes the hero's.
- Data: nothing new. The board hero already receives the Desk's `drawers` (`getDeskDrawers`), so a drawer opened on the desk is open on the easel and the reverse.
- T232 found that the first `useFrame` can run before passive effects, so a publish timer cleared in an effect's cleanup is cleared by strict mode's replay and the anchors never appear in development. Clear and re-arm on a change of view, as `desk-canvas.tsx`'s `Anchors` does, rather than only on unmount.
- Budget measured in the prototype (T232): see the research note's table.

## Acceptance criteria

- [ ] **AC0**: The user has confirmed the direction on T232's preview, and the answer is recorded in Notes.
  - _Verify (code):_ The Notes line exists.
- [ ] **AC1**: On a portrait screen the easel shows the chest between its legs with six drawers; the two top drawers carry the desk's lock, the key left in an opened one; from 360 x 780 to 1024 x 1366 the easel, the chest and the controls fit one screen under the header.
  - _Verify (browser):_ Stills in Paper and Ink at 360 x 780, 390 x 844, 768 x 1024 and 1024 x 1366; the CI fit spec (`desk-layout.spec.ts`) still passes.
- [ ] **AC2**: By touch and by keyboard at 390 x 844, a player finds the note under the pad and takes it, tries a locked drawer (it rattles and the caption gives its message), opens an unlocked one, takes a hidden puzzle into the hand and opens it, and opens a case file.
  - _Verify (browser):_ A `@visual` Playwright spec on the signed-in Desk, with screenshots.
- [ ] **AC3**: A drawer opened by solving on the desk is open on the easel and the reverse: both read the same `getDeskDrawers` result.
  - _Verify (browser):_ Unlock the left top drawer (solve the note's anagram), then rotate the viewport: the drawer is open in both heroes.
- [ ] **AC4**: The art-director review is CLEAR.
  - _Verify (browser):_ Per `docs/tickets/ART-REVIEW.md`, at 390 x 844 and 768 x 1024 in both themes, every state above.
- [ ] **AC5**: The board's chunk grows by no more than 6 KB gzipped, and the easel's resting frame stays under 75,000 triangles and 420 draw calls.
  - _Verify (cli):_ The build's chunk sizes before and after; `gl.info` at rest.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
