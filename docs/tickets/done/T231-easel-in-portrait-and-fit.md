---
id: T231
title: "The easel shows wherever the screen is taller than wide, with no banner, a nameplate under the board, and the whole scene and its buttons on one screen"
milestone: M12
epic: E16
depends_on: [T230]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T231: The easel in portrait, fitted to the screen

## Context

User notes (2026-12-03), after T227 fitted the desk under the header:

1. **The easel needs the same treatment.** No banner above it. A small "Your Desk" heading at the top, not centred as it is now, set over the scene as real text (T230's rule). The player's name on a nameplate under the drawing board, as the desk has one. The scene and its buttons fill the screen under the header, so the player never scrolls to find a button or to see the rest of the scene.
2. **Choose by shape, not width.** The easel shows whenever the screen is taller than it is wide, not under a fixed width. Today a portrait iPad (768x1024 or 820x1180) gets the desk, and the easel would suit it better.

Today the switch is `max-width: 39.999rem` / `min-width: 40rem` in the `board` and `scene` variants (`src/app/globals.css`) and the matching chunk choice in `src/components/desk/desk-scene/lazy-scene.tsx`. On phones the heading and name sit in a banner above the board (`DeskTitle`, `src/app/(marketing)/_components/desk.tsx`). The easel is `src/components/three/easel.tsx` and the board scene `src/components/desk/desk-scene/board-*.tsx`.

## Scope

**In**

- **Portrait gets the easel, landscape the desk.** Replace the width query in `scene`, `board` and the chunk choice with an aspect query: the easel when the viewport's height is greater than its width, the desk otherwise. A square viewport gets the desk.
  - Rotating the device or resizing the window across the line swaps the hero live, without a reload. A held card or an open drawer is dropped cleanly; no console errors. The other scene's chunk is fetched only when it is first needed.
  - Landscape phones (844x390, 667x375, 932x430) now get the desk. It must work there: the whole desk, its drawers and its buttons on one screen under the header, with tap targets at least 44px. The hero's height today is `clamp(22rem, 62.5vw, 100svh - var(--site-header))` (`desk-hero.tsx`), and its 22rem floor is taller than the 320px or so a landscape phone has under the header, so the floor must go or shrink there. There is no size or device check that withholds the desk: every landscape viewport gets it, and the shelves appear only through the hero's existing failure path (no WebGL, a failed chunk or texture, a lost context, reduced motion), the same on a phone as anywhere. If the desk cannot be made usable at those heights, report `BLOCKED` on AC5 with screenshots rather than shipping a broken desk or a phone-only fallback.
- **No banner on the easel.** "Your Desk" sits small at the top-left of the hero, over the scene, as selectable text (T230). The page still has one `h1`. The name line under it goes.
- **A nameplate under the board.** The player's display name on a nameplate fixed to the easel under the drawing board (on the ledge, or a plate on the easel's frame), in the same nickel-and-walnut language and engraving as the desk's nameplate (`nameplate.ts`, T227): one line, or two for a long name, shrunk to fit, never cut. Readable at 360px wide in both themes.
- **The hero fills the screen under the header.** Its height is `100svh` minus `--site-header`. The easel, the group toggles, Previous board and Next board, and the held card's Put back all sit inside it on first load, with no scroll, at 360x780, 375x667, 390x844, 412x915, 430x932, 768x1024, 820x1180 and 1024x1366. Reframe the camera to the space it has (tablets give the board more room; it may grow, never crop). Content below the hero (favourites, the trail card, stats) stays reachable by scrolling.
- **Nothing at the easel's foot is hidden by the buttons.** User report (2026-12-04, Pixel 8, 412x915): the group toggle ("BOARD") and the Previous and Next board arrows cover the Christmas parcels (T238), so the name tag on them can't be seen. The Snowed-In Case file (T239) stands on the floor between the easel's front legs and is likely covered the same way. Frame the camera and place the buttons so that the parcels with their tag and the case file, with its title and state line, are visible and pressable at every portrait size, in and out of the Christmas season. If the props have to move instead, keep the cross rail at or above the file's top edge (T239 raised it to 450 mm for that), or move the file with it.
- **The safe areas** on notched phones are respected; nothing sits under the home indicator.
- Update SPEC §3 (the Desk route: easel by shape), SPEC §6.3 (the drawing board) and the research note.

**Out**

- Drawers and extras on the easel (T232 spikes them).
- The Christmas dressing (T233).

## Notes

- **Three.js ticket: built by an Opus implementer, reviewed by a brutal art director** (memory `brutal-art-review-for-3d`). The reviewer judges the nameplate on the easel and the new framing at every size above, in both themes, as a professional 3D artist would. A plate that floats, reads as a sticker or crowds the board is NOT CLEAR.
- The implementer looks at their own renders before handing back and attaches them to the report.
- `(orientation: portrait)` and `(max-aspect-ratio: 1/1)` are both true for a square viewport, which should get the desk. Use the range query `(aspect-ratio < 1/1)`, and the same query in the JS chunk choice (`matchMedia`), so the CSS and the scene never disagree. Keep the query string in one place (`src/config/`) for the JS, with a test that the CSS variants use the same text. Check the range syntax in WebKit; if it fails there, `(max-aspect-ratio: 999/1000)` is the fallback.
- The `scene` variant has other conditions today (from `sm`, scripting on, motion allowed, no `[data-desk-failed]`). Only the width condition is replaced; the rest stay, for the easel too.
- The swap is driven by the layout viewport. Check on the mobile project that focusing a text field (the on-screen keyboard) does not swap the hero.
- Board specs are `@visual` and run through `pnpm ticket:gates`. The fit check (hero bottom at or above the viewport bottom, every control inside it) needs no WebGL for the layout box and can run in CI.

## Acceptance criteria

- [ ] **AC1**: At 768x1024 and 820x1180 the easel shows; at 1024x768 and 1180x820 the desk shows; rotating swaps them with no reload and no console error.
  - _Verify (browser):_ Playwright: load at each size, read `data-desk-scene` / the board's marker; resize across the line and read again; console clean.
- [ ] **AC2**: On the easel there is no banner; "Your Desk" is small, top-left, over the scene, the page's only `h1`, and selectable.
  - _Verify (browser):_ Screenshots in both themes at 390x844 and 768x1024; DOM check of the `h1`; select its text.
- [ ] **AC3**: The easel carries a nameplate under the board with the player's name, and a 40-character name fits.
  - _Verify (browser):_ Renders with a short and a 40-character name, both themes, at 360x780 and 768x1024, attached to the report.
- [ ] **AC4**: At every portrait size in Scope, the easel and all its buttons are inside the viewport under the header on first load, with no scroll.
  - _Verify (browser):_ A spec asserts the hero's top is the header's bottom, its bottom is at most the viewport's, and every hero button's box is inside it, at each size.
- [ ] **AC4b**: In season, with the trail's file showing, the parcels' name tag and the case file's title are not covered by any hero button at any portrait size in Scope, and the file opens `/snowed-in` on a tap.
  - _Verify (browser):_ Screenshots at 360x780, 412x915 and 768x1024 in both themes with `DESK_SEASON` on and the trail in its teaser state; a check that no hero button's box overlaps the file's anchor in `data-anchors`.
- [ ] **AC5**: At 844x390, 667x375 and 932x430 the desk shows whole, with its drawers and buttons, on one screen, and a pile can be picked up and a drawer opened by touch.
  - _Verify (browser):_ The mobile project at those sizes; screenshots attached.
- [ ] **AC6**: The art review is recorded as CLEAR.
  - _Verify (code):_ The reviewer's verdict in the report.
- [ ] **AC7**: The behaviour holds on the PR's preview, on a real portrait tablet size.
  - _Verify (deploy):_ The preview at 820x1180 and 390x844 in WebKit and Chromium matches AC1 to AC4.
- [ ] **AC8**: Gates pass, with the board and desk `@visual` specs in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
