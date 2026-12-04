---
id: T249
title: "The Casebook as a book: /casebook is the Desk's own scene with the book open in hand, its pages the Casebook's sections, turned by pointer, touch and keyboard"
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

T235 (spike, "The Casebook (T235)" in `docs/research/three-js-set-pieces.md`) settled how the Casebook becomes a book in three.js. T248 is the user's sign-off (2026-12-04): **one continuous canvas** ("the casebook tab simply opens the desk with casebook open basically"), not the spike's last-frame hand-off; the pages stay real DOM laid over the spread, but a Firefox bug that blanks them after a turn must be fixed; the look and the portrait slide are approved as they are.

So `/casebook` is the Desk's scene with the book already picked up and open. This ticket builds the stage the Desk and the Casebook share (one layout, one canvas), the book open in it on `/casebook`, its pages and turning. T250 puts the closed book on the Desk and beside the easel's plan chest and animates between the two URLs in that same canvas.

The prototype is `/dev/kitchen-sink` → "Three.js set pieces" → `casebook-book`: `casebook-book.tsx` (the model and the leaf), `casebook-pages.tsx` (pages), `paint-page.ts` (the painter), `casebook-spike.tsx` (the controller). Stills: `docs/research/casebook-3d/`.

## Scope

**In**

- **One stage for two routes (decided).** A nested route group gives the Desk and the Casebook one layout: `src/app/(marketing)/(desk)/layout.tsx`, over `desk/` (moved from `(marketing)/desk/`) and `casebook/` (moved from `(app)/casebook/`). The URLs do not change (`/`, rewritten to `/desk` by the proxy, `/desk` and `/casebook`), and neither does the proxy. A layout is not re-rendered or remounted when the player moves between its children (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`), and route groups force a full load only between different root layouts (`route-groups.md`), so the stage and its `<Canvas>` live through `/` ⇄ `/casebook`. The layout renders the stage: the Desk hero (`DeskTitle`, `DeskHero`, `BoardHero`, out of `(marketing)/_components/desk.tsx`) and the Casebook's printed pages. `desk/page.tsx` keeps the Desk's shelves; `casebook/page.tsx` keeps the Casebook's metadata and its 2D heading. Layouts do not get the pathname, so a client component in the stage reads `usePathname()` and sets the scene's book from it: on `/casebook` open in hand, anywhere else on the desk.
  - Not chosen: a canvas in the Desk page (with Cache Components, Activity keeps a left page's DOM but hides it with `display: none`, `02-guides/preserving-ui-state.md`, so it cannot stay on screen on `/casebook`); a parallel route slot (gives nothing the layout does not); a canvas in the root layout (costs every page, T235's table).
  - The Casebook moving from `(app)` to `(marketing)` changes only the header's `collectionTransitionTypes` on `/casebook` (the bullet-hole tear into the Collection, as from the Desk).
- **Session reads stay behind `<Suspense>`** (Cache Components). The layout's static shell is the stage's frame; `getDesk` and `getCasebook` stream inside their own `<Suspense>` in the layout, as the Desk page's do today. A signed-out request (a stale cookie rewritten to `/desk`) renders no stage, and the Desk page shows the landing as today (`Desk()`'s check moves with the hero). No `use cache` on either read.
- **The pages are in the stage on both routes**, so the first spread can be painted while the Desk is idle (T250 needs it before the book can be pressed). On the Desk's URLs they are laid out but not shown, out of the accessibility tree and taking no presses (`inert`, `aria-hidden`); on `/casebook` they are the Casebook. On `/casebook` the Desk's "Your Desk" heading is not shown and not in the accessibility tree; the Casebook's heading is.
- **A direct visit to `/casebook`** (a reload, a typed URL, the header's Casebook link from any page outside the stage): the Desk's scene (the easel's where the screen is taller than wide) draws with the book already held open at the page the hash names, the desk or easel behind it, with no animation. T235's plain-room direct visit is not built.
- **The book's state follows the URL.** In this ticket a change from the Desk's URL to `/casebook` inside the stage (the hero's book link, the header's link) shows the book open at once, and back shows the Desk; T250 replaces both cuts with the motion. The Desk's `blood` book and its link stay until T250.
- **The 2D Casebook still works.** Reduced motion, no JavaScript, no WebGL and a lost context (T226) show today's 2D Casebook on `/casebook`: the same server-rendered pages in normal flow, under the Casebook's heading, with nothing of the Desk (no shelves, no Desk heading, no link lists). The Desk's URLs are unchanged without the scene (the pages stay `hidden` there). No `three` request where the scene is not shown.
- **The model** into `src/components/three/casebook-book.tsx`: boards with the label, the solved spine with its hull, the rounded back, page blocks with gutter curves, head and tail bands, the bending leaf (`poseLeaf`), the shadow-only light. The look is approved as the prototype has it (cover, label, red, the step at the gutter).
- **Pages.** Every Casebook section T234 shows becomes printed pages at the fixed page size (380 x 585 CSS px): a title page with contents, streaks and totals, the charts (each chart on a page, the activity heatmap on its own, axis labels at least 15 px on the page), by category, and the solved list paginated on the server (a constant rows per page). Pages are paper in both themes (the semantic tokens pinned inside a page). A player with no solves gets T234's empty state on the title page.
- **Layout by CSS.** The same server-rendered pages are the 2D Casebook in normal flow; the `scene:` and `board:` variants lay them out as a book only where the scene shows.
- **On the spread, always on top and visible.** Each visible page is placed with a `matrix3d` from the projected corners of its flat area, at its home quad always, only its opacity changing, in a layer stacked above the canvas in every browser. While a leaf or the book moves, the pages involved are textures painted from the same DOM (`paintPage`), painted when a spread settles, never at the start of a turn; when the turn settles the DOM pages are fully visible (opacity exactly 1, nothing left fractional) on the frame the textures go.
- **The Firefox bug (T248).** In Firefox, not Chrome, after a turn settles both pages lose their text and graphics: only the rule lines, a red underline and a few fragments of glyphs remain on screen, while a browser screenshot shows the pages whole. Reproduce it on the prototype first, find the cause, fix it in the build. Suspects to check, none proven: the page layer stacking or compositing under the WebGL canvas in Firefox (`z-index`, a `transform`, `will-change` or 3D transform creating or dropping a layer, `backface-visibility`, `mix-blend-mode`); opacity left at a fractional value after the turn; the painter taking the page's transform off and back for its read at the very moment of the settle (`paint-page.ts`, `page.style.transform = "none"` then restored); the texture-to-DOM swap not completing (the DOM shown before or after the frame the textures go). Write the cause in the report and the research note.
- **Turning.** Pointer drag from a page's outer 14 %, touch swipe anywhere, tap on a page's outer half, arrow keys and Page Up/Down on the focused book, and a visible Previous / Next pair. A drag released before 40 % falls back. Reduced motion is out of scope (2D).
- **No first-turn hitch.** The leaf and the printed surfaces stay mounted and toggle `visible` (never mount per turn), and once the book is open the leaf's material is compiled by drawing it once hidden under the recto (or `gl.compileAsync`) before the first turn can start. T235 measured the first turn's opening frame at 133 to 233 ms on `mobile-perf` without this; turns 2 to 4 at worst 33 to 50 ms.
- **Portrait** (the easel's aspect, `(aspect-ratio < 1/1)` as T231), approved as the prototype has it: one page in frame, the book slides by a page between a verso and its recto and turns from a recto to the next verso. The camera never moves sideways.
- **Deep links, back and forward.** A hash per page (`#tiles`, `#charts`, `#activity`, `#categories`, `#recent`, …) opens the book at it; a settled turn replaces the hash (`history.replaceState`), so back leaves the Casebook for wherever the player came from (the Desk, inside the stage, or any other page), and forward returns to `/casebook` at the hash it had.
- **Assistive technology.** On `/casebook` every page stays in the accessibility tree in reading order; focus or the virtual cursor entering a page off the spread turns the book to it. The book region has an accessible name and the keys in its description.
- **The scene.** The book is part of the Desk's scene and its chunk (about 12 KB gzipped on top, T235), the Desk's camera and key light, `frameloop="demand"`. When Activity hides the stage (the player leaves the group for another route and Next keeps it), the frame loop stops and the WebGL context is kept or released cleanly, never leaked.
- Update SPEC §3 (the Casebook) and §6.3 (the set piece), and the research note (the decided stage and the Firefox cause).

**Out**

- The closed book on the Desk and beside the easel's plan chest, and the motion between the two URLs: pick up, open, close, set down, on press, the header's link, back and forward (T250).
- Changing what the Casebook shows (T234).

## Notes

- **Art review: yes** (`docs/tickets/ART-REVIEW.md`), brutal art director: also NOT CLEAR if text is soft at rest, the DOM and the texture of a page differ visibly at the swap, a page goes blank for a frame, or any page is blank or partial on screen after a turn in any browser.
- **Three.js ticket: Opus implementer.** Scene-interaction specs are `@visual` (never in CI); the 2D fallback, the page markup and the routes are checked in CI.
- Read before building: Next 16's `layout.md`, `route-groups.md`, `02-guides/preserving-ui-state.md` (Activity keeps up to three routes, hidden; `useLayoutEffect` cleanups run when hidden) and `02-guides/view-transitions.md`. No `transitionTypes` on the Desk ⇄ Casebook navigations: a view transition would snapshot the canvas mid-motion.
- **Firefox on the dev Mac.** Try Playwright's bundled Firefox first; earlier tickets found it does not start on this Mac ("Could not find profile folder", T140, T198). The installed Firefox through Playwright's BiDi channel (`channel: "moz-firefox"`) did (T226, T227; locator clicks under BiDi scroll the target to the centre, so click by coordinates). If neither runs, stop and report; do not sign the fix off on Chrome alone.
- **Prove what the screen shows, not the DOM.** The user's own screenshot looked whole while the screen did not, so `page.screenshot` alone is no proof. Run headed and capture the window from the screen (macOS `screencapture -R` over the browser window's content area, or the OS window capture), and compare each visible page's region with a `page.screenshot` of the same moment.
- T235's findings to keep: the book publishes its own `Zoom` (the hull at the book's distance); never toggle `castShadow` on any part of the book while it or the leaf moves (the first pass did, and the cover board was not drawn for several frames); keep pages at their home quads and change only their opacity (moving them off-screen showed a page mid-relayout on Chromium's phone profile); the printed surfaces lie on their blocks' surface for the current opening step (with the open book's curve they poked out through the spine when shut); `react-hooks/refs` forbids reading the motion ref in render, so the turn's kind is state.
- T235's last-frame hand-off (capture, frame held in module memory, `compareFrames`, the `casebook-stage` view transition) is not built: one canvas has no seam to hide.
- Judge the art on a GPU too: SwiftShader (the headless default) draws a dotted hairline at the boards' hinge edge through the verso that a GPU does not.
- Budget from T235: about 4,000 triangles and 42 draw calls at rest for the book alone, 6,600 and 49 mid-turn; four page textures at the on-screen size (2.9 MB each at 390 x 844 DPR 2). On `/casebook` the desk is drawn behind the book, so the frame is the Desk's (83,500 and 413) plus the book's.
- A direct visit to `/casebook` now loads the Desk's data and scene as well as the Casebook's; `/` loads the Casebook's pages too (one more query, streamed in its own `Suspense`). Record both routes' time to first frame before and after in the report.

## Acceptance criteria

- [ ] **AC0**: Time-boxed proof (half a day), before anything else is built: with the shared layout, `/` (rewritten) → `/casebook` → back → forward, `/desk` → `/casebook`, and the header's Casebook link from the Desk keep the same `<canvas>` element and the same WebGL context, on `next dev` and on a production build; leaving the group for `/puzzles` and coming back leaves at most one live context. **Stop rule:** if the canvas remounts, the rewrite of `/` breaks the shared layout, or Activity tears the context down mid-route, stop and report what was tried before building further.
  - _Verify (browser):_ A spec stamps the canvas on mount (`data-stage-id`), listens for `webglcontextlost` and counts contexts created; the ids match and nothing is lost across every navigation above, in both builds.
- [ ] **AC1**: The Firefox bug is reproduced on the prototype, its cause found and fixed, and after a settled turn every visible page shows its text and graphics on screen in Firefox, Chrome and WebKit.
  - _Verify (browser):_ First the reproduction: a screen capture of the prototype in Firefox after one turn, showing the blank pages. Then, on the build at 1440 x 900 and 390 x 844, in Paper and Ink, after 1, 2 and 3 turns: a headed screen capture and a `page.screenshot` at the same moment in each browser; in each visible page's region the screen capture's share of ink pixels is at least 90 % of the DOM capture's. The captures and the cause are in the report.
- [ ] **AC2**: `/casebook` shows the Desk's scene with the book open at the first spread in both themes at 1440 x 900, 1024 x 768 and 390 x 844 (the easel behind it there), with no animation, and every section is on its pages.
  - _Verify (browser):_ Screenshots of each spread (desktop) and each page (390), Paper and Ink, from a reload of `/casebook`.
- [ ] **AC3**: Inside the stage the book follows the URL: from the Desk, the book link and the header's Casebook link show the book open on `/casebook`, and back shows the Desk with its shelves and scroll as they were.
  - _Verify (browser):_ A `@visual` spec on the desktop and mobile projects, with the AC0 canvas id unchanged.
- [ ] **AC4**: Pages turn by pointer drag, touch swipe, tap, keyboard and the Previous / Next pair, and a short drag falls back.
  - _Verify (browser):_ A `@visual` spec on the desktop and mobile projects.
- [ ] **AC5**: A page turn holds frame on the throttled phone: over four turns the median frame is at most 16.7 ms, and no frame of any turn, the first included, exceeds 50 ms.
  - _Verify (browser):_ The `@perf` test on `mobile-perf` (`--project mobile-perf --no-deps`, production build): median and worst frame per turn, two runs, recorded in the report.
- [ ] **AC6**: On `/casebook` text on the open spread is selectable and every page's content is in the accessibility tree; focusing a link on a page off the spread turns to it. On the Desk's URLs the pages are not in the accessibility tree.
  - _Verify (browser):_ A DOM range selection of a figure, an axe audit of the open book, a Tab into the next spread, and the accessibility snapshot of `/` showing no Casebook page.
- [ ] **AC7**: `/casebook#categories` (and each page's hash) opens at that page; a turn replaces the hash; back leaves the Casebook for the page the player came from, and forward returns to the same page of the book.
  - _Verify (browser):_ A spec per hash at both sizes, and a back and forward from the Desk and from `/puzzles`.
- [ ] **AC8**: Reduced motion, no JavaScript and no WebGL show today's 2D Casebook on `/casebook` with no `three` request and nothing of the Desk; the Desk's URLs are unchanged.
  - _Verify (browser):_ CI spec, the three cases on `/casebook` and on `/`.
- [ ] **AC9**: Session-dependent reads stay behind `<Suspense>`: the build reports no blocking-route error, and `/casebook`'s static shell has no player data.
  - _Verify (cli):_ `pnpm build` passes; the prerendered shell for the group contains neither the player's name nor a Casebook figure.
- [ ] **AC10**: The art review is recorded as CLEAR.
  - _Verify (code):_ The verdict in the report.
- [ ] **AC11**: On the PR's preview, a signed-in test user's `/casebook` opens as the Desk with the book open, turns, and stays visible after turns in Firefox.
  - _Verify (deploy):_ Screenshots at 1440 x 900 and 390 x 844, and a Firefox screen capture after a turn.
- [ ] **AC12**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
