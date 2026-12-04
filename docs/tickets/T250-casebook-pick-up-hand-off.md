---
id: T250
title: "Picking up the Casebook: the book on the Desk and the easel lifts, opens and hands over to /casebook in one motion, and back sets it down"
milestone: M12
epic: E16
depends_on: [T249]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T250: Picking up the Casebook

## Context

T235 recommends handing the open book from the Desk's canvas to `/casebook`'s own canvas by its last frame, with a View Transition over the change, rather than one canvas across both routes (they share only the root layout). T249 built `/casebook` as the book. This ticket replaces the Desk's closed `blood` book with the new model and joins the two routes into one motion.

## Scope

**In**

- **The book on the Desk** (T249's model, closed) in place of `Casebook` in `desk-props.tsx`, at today's place, published in `data-anchors` and the hero's link list as today.
- **The book at the easel, if T248 says so.** T247 (T232's plan chest) keeps the Casebook off the easel under T218's "no extras on phones"; T248 records whether the user wants it there. If yes: the book stands on the floor beside the chest (the prototype's place is the right foot, cover out), placed from `EASEL`'s constants of the easel on `main` (T247 raises the ledge 180 mm), clear of the chest's drawers, the Snowed-In Case's file and the parcels, tappable, in the board hero's link list. If no: the board hero keeps its link to `/casebook`, which opens as a direct visit. Start the easel part only once T247 is merged or dropped.
- **Pick up and open** in the Desk's or easel's canvas: lift, travel to the held pose, open (about 1.5 s; T235's timings), the first spread's print on the pages from the first frame of the opening. The first spread is painted before the book is pressable; the hero's link and a press before then go straight to `/casebook`.
- **Keep `castShadow` constant** on every part of the book through the lift, travel and opening (toggling it mid-motion dropped the cover board for several frames in T235).
- **The hand-off.** The last frame is the first at which the opening's clock has run out, the hull's zoom has settled and the committed opening step is 1 (the book's `open` state; capturing on the clock alone took the frame before it and differed by 1.5). On it the scene renders the frame and the frame without the book into module memory, then `router.push('/casebook#…', { transitionTypes: ['casebook'] })`. `/casebook` shows the held frame over its stage until its first frame, with the frame-without-the-book as the backdrop; its first frame poses the book identically, with the first spread's print as textures; the DOM pages are placed only on the frame after the one that matches the Desk's, then the textures go. The stage is a named `<ViewTransition>` (`casebook-stage`, `share="morph"`) on both pages, outside the session `Suspense` so the pair forms in the navigation's commit (Next 16 view transitions guide).
- **Back.** The Casebook's own back control closes the book and hands its frame back; the Desk starts with the book held shut and sets it down. On the browser's back (`popstate`), the Desk shows the Casebook's last frame until its first, then closes the book and sets it down.
- **Reduced motion and no WebGL** keep today's link to the 2D Casebook.
- Update SPEC §6.3 and the research note.

**Out**

- The Casebook's pages and turning (T249).

## Notes

- **Art review: yes** (`docs/tickets/ART-REVIEW.md`), brutal art director: the hand-off must not cut, pop or fade an object that should move; the book must sit on the desk with weight before and after.
- **Three.js ticket: Opus implementer.** Scene specs are `@visual`.
- T235 measured a 0.00 mean frame difference between the Desk's last frame and the new canvas's first only once both scenes used the same shadow-only light and the book's own zoom; placing the DOM pages before the matching frame was drawn gave 5.2 (the print went missing from the captured frame). Keep `compareFrames` as a spec.

## Acceptance criteria

- [ ] **AC1**: The new book sits on the Desk (and at the easel, clear of the plan chest, the file and the parcels, if T248 put it there) in both themes at 1440x900, 1024x768 and 390x844, and every existing Desk and board interaction still works.
  - _Verify (browser):_ Screenshots, and `desk-scene`, `desk-drawers` and `desk-board` specs pass.
- [ ] **AC2**: Pressing the book (pointer, touch, Enter on its link) lifts, opens and lands on `/casebook` with no visible seam.
  - _Verify (browser):_ A `@visual` spec: frames at the lift, travel, opening and hand-off, and the first `/casebook` frame against the Desk's last below 1 mean difference.
- [ ] **AC3**: Back from the Casebook (its control and the browser's) closes the book and sets it down on the Desk or easel.
  - _Verify (browser):_ A `@visual` spec with frames.
- [ ] **AC4**: Reduced motion and no WebGL still open the 2D Casebook from the Desk's link.
  - _Verify (browser):_ CI spec.
- [ ] **AC5**: The art review is recorded as CLEAR.
  - _Verify (code):_ The verdict in the report.
- [ ] **AC6**: On the PR's preview the pick-up and hand-off work for a signed-in test user.
  - _Verify (deploy):_ Frames at 1440x900 and 390x844.
- [ ] **AC7**: Gates pass, with the desk and board `@visual` specs in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
