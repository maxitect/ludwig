---
id: T250
title: "Picking up the Casebook: the book on the Desk and beside the easel's plan chest lifts and opens in the same canvas as the URL becomes /casebook, and back sets it down"
milestone: M12
epic: E16
depends_on: [T249, T247]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T250: Picking up the Casebook

## Context

T248 (the user, 2026-12-04): one continuous canvas, "the casebook tab simply opens the desk with casebook open basically". T249 built the stage the Desk and `/casebook` share, so one canvas lives through both URLs and the book's state follows the URL, cutting between closed and open. This ticket replaces the Desk's closed `blood` book with the new model, stands it beside the easel's plan chest (the user said yes to the book at the easel), and turns the cuts into the motion: the book lifts, comes to the camera and opens as the URL becomes `/casebook`, and closes and is set down as it leaves.

## Scope

**In**

- **The book on the Desk** (T249's model, closed) in place of `Casebook` in `desk-props.tsx`, at today's place, published in `data-anchors` and the hero's link list as today.
- **The book at the easel** (T248: yes). It stands on the floor beside the plan chest, cover out, leaning back on the easel's leg as T235's `restPose` does, outside the chest's footprint (the chest runs to x = ±0.31 m in T232's prototype; use the merged chest's constants), placed from `EASEL`'s constants of the raised easel (T247: the ledge 180 mm higher). It stays clear of the chest's drawers (an open drawer's travel does not reach it), the Snowed-In Case's file on the chest top and the calendar pad; it is tappable (at least 44 px) and in the board hero's link list. **Side:** the chest's right; the Christmas parcels take its left (T247, user 2026-12-04). Write the rest pose with the side as one sign so it can be mirrored, and check the fit on both sides. T231's fit holds with the book there: from 360 x 780 to 1024 x 1366 the easel, the chest and the book sit within the viewport under the header, uncropped, and nothing sits behind the controls; if the book reaches the frame's edge (T232 found a book outside the right leg's foot does at 390 x 844), stand it closer to the chest rather than crop it or widen the shot past T231's fit. T247 is merged first (the raised easel and the chest); if the parcels' side is still undecided in T247 then, ask before shipping the side.
- **The motion follows the URL.** A press on the book (pointer, touch, Enter on its link) or the header's Casebook link while on the Desk calls `router.push('/casebook#…', { scroll: false })` at once, with no `transitionTypes`. The stage sees the pathname change and, in the same canvas, lifts the book, brings it to the held pose and opens it (about 1.5 s: lift 0 to 300 ms, travel 220 to 900, open 820 to 1520, each eased; T235's timings), with the first spread's print on the pages from the first frame of the opening. The DOM pages are placed only on the frame after the opening's last (the opening step committed at 1 and the hull's zoom settled; T235 found that placing them earlier dropped the print for a frame), then the textures go.
- **The first spread is painted before the book can be pressed** (T249's pages are in the stage on the Desk). A press before then navigates at once and the book shows open with no motion, as T249's cut does.
- **From a scrolled Desk** (the header's link with the hero out of view), the page scrolls to the top before the book lifts; the book never moves off-screen.
- **Keep `castShadow` constant** on every part of the book through the lift, travel, opening and closing (toggling it mid-motion dropped the cover board for several frames in T235).
- **Back and forward.** The Casebook's own back control calls `router.back()` when the player came from the Desk in this tab, otherwise `router.push("/")`. Whenever the URL returns to the Desk's, by that control or the browser's back, the book closes (the opening reversed, 900 ms), returns and is set down at its place on the desk or beside the chest; the browser's forward to `/casebook` picks it up and opens it again. A URL change during a motion retargets from the current pose, with no jump; a press during a motion is ignored. The Desk's shelves come back as Activity kept them.
- **Reduced motion and no WebGL** keep today's link to the 2D Casebook.
- Update SPEC §6.3 and the research note.

**Out**

- The stage, the pages, turning and the direct visit (T249).
- The Christmas parcels at the easel: T247 places them on the chest's left.

## Notes

- **Art review: yes** (`docs/tickets/ART-REVIEW.md`), brutal art director: no object may cut, pop or fade that should move; the book must sit on the desk and stand at the chest with weight before and after; the book at the chest must read as a book put down there, not a sticker on the floor.
- **Three.js ticket: Opus implementer.** Scene specs are `@visual`.
- T218's "no extras on phones" does not apply to the Casebook: the user asked for it at the easel (T248).
- T235's last-frame hand-off is not built: no frame capture, no held frame or backdrop in module memory, no `compareFrames` seam test, no `casebook-stage` view transition. With one canvas the only seam left is the DOM pages taking over from the textures at the end of the opening, and the art review and AC2 check it.
- The route's commit lands during the lift: `casebook/page.tsx` renders almost nothing (the pages are in the stage), so it must not cost a long frame. AC5 measures it.

## Acceptance criteria

- [ ] **AC1**: The new book sits on the Desk, and at the easel stands on the floor beside the plan chest on the side T247 leaves free, clear of the drawers, the file and the pad, in both themes at 1440 x 900, 1024 x 768 and 390 x 844; every existing Desk and board interaction still works, and T231's fit holds with the book there.
  - _Verify (browser):_ Screenshots; stills of the easel with the book on each side at 360 x 780, 390 x 844, 768 x 1024 and 1024 x 1366; `desk-scene`, `desk-drawers`, `desk-board` and `desk-layout` specs pass, and an open drawer's box at the book's side does not meet the book.
- [ ] **AC2**: Pressing the book (pointer, touch, Enter on its link) on the Desk and at the easel lifts, opens and ends on `/casebook` in one motion, in the same canvas, with no pop.
  - _Verify (browser):_ A `@visual` spec: the AC0 canvas id from T249 unchanged; frames at the lift, travel, opening and the DOM pages taking over; no two consecutive frames differ by more than the opening's own largest step, and the frame after the DOM takes over differs from the one before by under 1 mean.
- [ ] **AC3**: The header's Casebook link from the Desk, scrolled to the top or not, runs the same motion.
  - _Verify (browser):_ The same spec from a Desk scrolled to its shelves.
- [ ] **AC4**: Back (the Casebook's control and the browser's) closes the book and sets it down on the Desk or beside the chest, and forward opens it again.
  - _Verify (browser):_ A `@visual` spec with frames, on the desktop and mobile projects.
- [ ] **AC5**: The pick-up holds frame on the throttled phone: median frame at most 16.7 ms and no frame over 50 ms, the route's commit included.
  - _Verify (browser):_ A `@perf` test on `mobile-perf` (production build), two runs, recorded in the report.
- [ ] **AC6**: Reduced motion and no WebGL still open the 2D Casebook from the Desk's link.
  - _Verify (browser):_ CI spec.
- [ ] **AC7**: The art review is recorded as CLEAR.
  - _Verify (code):_ The verdict in the report.
- [ ] **AC8**: On the PR's preview the pick-up and the set-down work for a signed-in test user on the Desk and at the easel.
  - _Verify (deploy):_ Frames at 1440 x 900 and 390 x 844.
- [ ] **AC9**: Gates pass, with the desk and board `@visual` specs in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
