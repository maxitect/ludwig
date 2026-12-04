---
id: T235
title: "Spike: the Casebook in three.js, picked up off the Desk and opened, its pages the Casebook's sections"
milestone: M12
epic: E16
depends_on: [T234]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T235: Spike: the 3D Casebook

## Context

User request (2026-12-03): the Casebook should get the Desk's treatment. Pressing the Casebook on the desk animates picking it up and opening it, and the `/casebook` route then shows the Casebook as a book in three.js, in more detail, each page one of the things the Casebook shows (after T234: streaks and totals, the charts, per-category stats, the solved list).

Today the Casebook on the desk is a closed `blood` book with a paper label (`desk-props.tsx`), and a link to `/casebook`, a 2D page. This spike settles how to build the 3D book before anything is built.

## Scope

**In**

- **The book.** A modelled casebook worthy of a close-up: board covers in `blood` with the label, a spine, page block, head and tail bands, the house ink outline. Stills open and closed, both themes, 1440x900 and 390x844.
- **The hand-off from the Desk.** Pressing the book on the desk lifts it towards the camera and opens it, then `/casebook` takes over with the book in the same place, so it reads as one motion. Compare at least two ways and recommend one, for example:
  - animate on the Desk, then navigate, with the Casebook's scene starting from the matching frame (a View Transition over the hand-off; read `node_modules/next/dist/docs/` for what Next.js 16 supports);
  - one persistent canvas in a shared layout that survives the route change.
  Back from the Casebook closes the book and sets it down. A direct visit or reload of `/casebook` opens on the book already open.
- **The pages.** How a page is drawn: DOM content rasterised to a texture (as `rasterise.ts` does for sheets), canvas drawing, or real DOM laid over the page. The D3 charts must stay sharp. Turning a page: a curl or a hinge, pointer drag, tap, swipe and keyboard, 60 fps on a mid-range phone. Say how a page longer than one spread (the solved list) is handled.
- **Text stays text.** T230's rule: what a reader would select or copy (figures, puzzle names) must be selectable, and every page's content is in the DOM for assistive technology and search. Say how.
- **Where there is no desk.** The easel (T231) has no Casebook prop today; say how a portrait player reaches it and what they see. Reduced motion, no JavaScript and no WebGL get today's 2D Casebook.
- **Deep links:** a URL per page (for example `/casebook#charts`) that opens the book at it.
- **Budget:** chunk size, textures, frame cost.
- **Prototype** in the kitchen sink: the pick-up and open from a desk mock, and turning between two real pages (the tiles and one chart).
- **Write-up:** a "The Casebook (T235)" section in `docs/research/three-js-set-pieces.md`, then the build tickets as **T248 to T250** (reserved; use as many as the work needs) with acceptance criteria, in the README. The first is `requires_human: true`: the user confirms the hand-off and the page method on this spike's preview before anything is built.

**Out**

- Building it.
- Changing what the Casebook shows (T234).

## Notes

- **Three.js spike: Opus implementer, brutal art-director review.** A book that is a box with a texture, a page turn that pops or tears, or a hand-off that cuts is NOT CLEAR.
- Visual sign-off is the agent's own; the user reviews the prototype on the preview.
- The desk mock in the kitchen sink has no session. Feed the two real pages (the tiles and one chart) a fixed value of the shape the Casebook's data functions return (`src/lib/data/casebook.ts`, `casebook-charts.ts`); do not call the data layer from it.
- A persistent canvas in a shared layout would have to span the `(marketing)` Desk route and the `/casebook` route. Check which layouts the two share before costing that option; if they share only the root layout, say what moving the canvas there costs every other page.

## Acceptance criteria

- [ ] **AC1**: Stills of the book open and closed, both themes, both sizes, are in the write-up.
  - _Verify (code):_ The image paths exist.
- [ ] **AC2**: The prototype picks the book up off a desk mock, opens it and turns between two real pages by pointer, touch and keyboard.
  - _Verify (browser):_ A Playwright run against the kitchen sink at 1440x900 and 390x844 with screenshots. Frame times for the page turn are recorded on the `mobile-perf` project (the throttled phone the landing's `@perf` test uses), not on an unthrottled desktop: the median and the worst frame, against 16.7 ms.
- [ ] **AC3**: The write-up compares the hand-off methods, recommends one, and covers pages, selectable text, the easel, fallbacks, deep links and the budget.
  - _Verify (code):_ Read the section.
- [ ] **AC4**: The build tickets are filed and listed in the README.
  - _Verify (code):_ The files and README rows exist.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
