---
id: T249
title: "The Casebook as a book: /casebook opens on the book in three.js, its pages the Casebook's sections, turned by pointer, touch and keyboard"
milestone: M12
epic: E16
depends_on: [T248]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T249: The Casebook as a book

## Context

T235 (spike, "The Casebook (T235)" in `docs/research/three-js-set-pieces.md`) settled how `/casebook` becomes the book open in three.js; T248 is the user's sign-off. This ticket builds the route on its own, reached by a link or a reload. T250 adds the pick-up from the Desk and the hand-off.

The prototype is `/dev/kitchen-sink` → "Three.js set pieces" → `casebook-book`: `casebook-book.tsx` (the model and the leaf), `casebook-pages.tsx` (pages), `paint-page.ts` (the painter), `casebook-spike.tsx` (the controller). Stills: `docs/research/casebook-3d/`.

## Scope

**In**

- **The model** into `src/components/three/casebook-book.tsx`: boards with the label, the solved spine with its hull, the rounded back, page blocks with gutter curves, head and tail bands, the bending leaf (`poseLeaf`), the shadow-only light.
- **Pages.** Every Casebook section T234 shows becomes printed pages at the fixed page size (380 x 585 CSS px): a title page with contents, streaks and totals, the charts (each chart on a page, the activity heatmap on its own, axis labels at least 15 px on the page), by category, and the solved list paginated on the server (a constant rows per page). Pages are paper in both themes (the semantic tokens pinned inside a page).
- **Layout by CSS.** The same server-rendered pages are today's 2D Casebook in normal flow; the `scene:` variant lays them out as a book only where the scene shows. Reduced motion, no JavaScript and no WebGL keep the 2D page.
- **On the spread.** Each visible page is placed with a `matrix3d` from the projected corners of its flat area, at its home quad always, only its opacity changing. While a leaf or the book moves, the pages involved are textures painted from the same DOM (`paintPage`), painted when a spread settles, never at the start of a turn.
- **Turning.** Pointer drag from a page's outer 14 %, touch swipe anywhere, tap on a page's outer half, arrow keys and Page Up/Down on the focused book, and a visible Previous / Next pair. A drag released before 40 % falls back. Reduced motion is out of scope (2D).
- **No first-turn hitch.** The leaf and the printed surfaces stay mounted and toggle `visible` (never mount per turn), and once the book is open the leaf's material is compiled by drawing it once hidden under the recto (or `gl.compileAsync`) before the first turn can start. T235 measured the first turn's opening frame at 133 to 233 ms on `mobile-perf` without this; turns 2 to 4 at worst 33 to 50 ms.
- **Portrait** (the easel's aspect, `(aspect-ratio < 1/1)` as T231): one page in frame, the book slides by a page between a verso and its recto and turns from a recto to the next verso.
- **Deep links.** A hash per page (`#tiles`, `#charts`, `#activity`, `#categories`, `#recent`, …) opens the book at it; a settled turn replaces the hash.
- **Assistive technology.** Every page stays in the accessibility tree in reading order; focus or the virtual cursor entering a page off the spread turns the book to it. The book region has an accessible name and the keys in its description.
- **The scene** is its own lazy chunk on `/casebook`, the plain room behind the book (no desk), the Desk's camera and key light, `frameloop="demand"`.
- Update SPEC §3 (the Casebook) and §6.3 (the set piece), and the research note.

**Out**

- The book on the Desk and the easel, the pick-up, the hand-off and back (T250).
- Changing what the Casebook shows (T234).

## Notes

- **Art review: yes** (`docs/tickets/ART-REVIEW.md`), brutal art director: also NOT CLEAR if text is soft at rest, the DOM and the texture of a page differ visibly at the swap, or a page goes blank for a frame.
- **Three.js ticket: Opus implementer.** Scene-interaction specs are `@visual` (never in CI); the 2D fallback and the page markup are checked in CI.
- T235's findings to keep: the book publishes its own `Zoom` (the hull at the book's distance); never toggle `castShadow` on any part of the book while it or the leaf moves (the first pass did, and the cover board was not drawn for several frames); keep pages at their home quads and change only their opacity (moving them off-screen showed a page mid-relayout on Chromium's phone profile); the printed surfaces lie on their blocks' surface for the current opening step (with the open book's curve they poked out through the spine when shut); `react-hooks/refs` forbids reading the motion ref in render, so the turn's kind is state.
- Judge the art on a GPU too: SwiftShader (the headless default) draws a dotted hairline at the boards' hinge edge through the verso that a GPU does not.
- Budget from T235: about 4,000 triangles and 42 draw calls at rest, 6,600 and 49 mid-turn; four page textures at the on-screen size (2.9 MB each at 390 x 844 DPR 2); about 12 KB gzipped of code on top of `three` and r3f.

## Acceptance criteria

- [ ] **AC1**: `/casebook` shows the book open at the first spread in both themes at 1440x900, 1024x768 and 390x844, and every section is on its pages.
  - _Verify (browser):_ Screenshots of each spread (desktop) and each page (390), Paper and Ink.
- [ ] **AC2**: Pages turn by pointer drag, touch swipe, tap and keyboard, and a short drag falls back.
  - _Verify (browser):_ A `@visual` spec on the desktop and mobile projects.
- [ ] **AC3**: A page turn holds frame on the throttled phone: over four turns the median frame is at most 16.7 ms, and no frame of any turn, the first included, exceeds 50 ms.
  - _Verify (browser):_ The `@perf` test on `mobile-perf` (`--project mobile-perf --no-deps`, production build): median and worst frame per turn, two runs, recorded in the report.
- [ ] **AC4**: Text on the open spread is selectable and every page's content is in the accessibility tree; focusing a link on a page off the spread turns to it.
  - _Verify (browser):_ A DOM range selection of a figure, an axe audit of the open book, and a Tab into the next spread.
- [ ] **AC5**: `/casebook#categories` (and each page's hash) opens at that page; a turn replaces the hash and back leaves the Casebook.
  - _Verify (browser):_ A spec per hash at both sizes.
- [ ] **AC6**: Reduced motion, no JavaScript and no WebGL show today's 2D Casebook with no `three` request.
  - _Verify (browser):_ CI spec, the three cases.
- [ ] **AC7**: The art review is recorded as CLEAR.
  - _Verify (code):_ The verdict in the report.
- [ ] **AC8**: On the PR's preview, a signed-in test user's `/casebook` opens as the book and turns.
  - _Verify (deploy):_ Screenshots at 1440x900 and 390x844.
- [ ] **AC9**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
