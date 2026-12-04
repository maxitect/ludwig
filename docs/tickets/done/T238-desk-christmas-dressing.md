---
id: T238
title: "Christmas on the Desk: holly by the nameplate and crossword-wrapped parcels, 1 December to 6 January"
milestone: M12
epic: E16
depends_on: [T233]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T238: Christmas on the Desk

## Context

T233 (spike, "Christmas on the Desk (T233)" in `docs/research/three-js-set-pieces.md`) recommends a dressing of two things in the house's own materials, on from 1 December to 6 January (London) and off otherwise. **Time-critical: merge by 10 December.** The season has already started, so it shows the moment it deploys. It ships alone, before the trail's file (T239).

The prototype is on `/dev/kitchen-sink` → "Three.js set pieces" → `christmas-desk` (`src/app/dev/kitchen-sink/three-spike/christmas-props.tsx`: `Holly`, `Parcel`, `drawWrapping`, `drawTag`, `Tied`). Stills: `docs/research/christmas-desk/`.

## Scope

**In**

- **The window.** `src/config/season.ts`: `CHRISTMAS = { from: "12-01", to: "01-06" }`, inclusive, London's date, and `isChristmas(today: string)` that wraps the year (unit-tested on 30 November, 1 December, 31 December, 1 January, 6 January, 7 January). An override `DESK_SEASON` (`christmas` | `none`), validated in `src/env.ts` like `TRAIL_AIR_DATE`, for previews and development; production does not set it.
- **Where it is decided.** The Desk reads the date per request where it already reads the session (behind its `<Suspense>`; read `node_modules/next/dist/docs/` on dates in Cache Components) and passes `season: "christmas" | null` to the hero. No shared cached read gains a variant.
- **The desk (from `sm`):** a sprig of holly on the top, left of the nameplate (three ink leaves fanned from one node, with a `paper-shade` hairline edge and midrib, three `ludwig-red` turned berries with the 2 px hull), and two parcels on the floor in the kneehole, wrapped in a newspaper's crossword page (a blocked 15 x 15 grid with clue numbers and clue columns, box-projected so every face has square cells; the clues are neutral, never the trail's), hulled, tied with red cord and a bow, a paper tag on the lower one. Move the prototype's parts into `src/components/desk/desk-scene/` (or `src/components/three/` if the board needs them too) and refine them: a cleaner bow, and the holly checked at 1024 x 768.
- **The easel (under `sm`):** the sprig pinned at the board's top right corner, the parcels on the floor in front of the left leg's foot. Placed from `EASEL`'s constants, so it follows T231 if that lands first.
- **The hidden description** of each scene says it is Christmas (one sentence). The dressing has no link, button or focus stop.
- **Out of season** nothing of it is mounted, and the wrapping texture is not drawn.
- Update SPEC §6.3 (the working Desk and the drawing board) and the research note.

**Out**

- The trail's file on the Desk (T239).
- Anything on the shelves, the reduced-motion page or other pages: the dressing lives only in the scene.
- New chunks: the parts live in the desk and board chunks (4.2 KB gzipped for this and T239 together, measured in T233).

## Notes

- **Three.js ticket: built by an Opus implementer, reviewed by a brutal art director** (memory `brutal-art-review-for-3d`). Clip-art Christmas is NOT CLEAR: no green, no gradients, no glitter, no snow, no lights, nothing that moves. Ink, paper, the one red, the walnut. The holly must read as holly at 1024 x 768, not as a black blot.
- Nothing may hide a pile, a tab, a drawer, a button or the nameplate's name, in the desk view, the drawer view or the open-drawer view.
- Budget from T233: about +7,400 triangles and +50 draw calls; the wrapping is 1024 x 1024.
- `Tied` (the cord) is shared with T239: whichever ticket lands second imports the first one's copy rather than moving the prototype's again.
- Scene specs are `@visual` (never in CI). The date logic is unit-tested in CI.

## Acceptance criteria

- [ ] **AC1**: `isChristmas` is true from 1 December to 6 January inclusive by London's date and false otherwise; `DESK_SEASON` overrides it outside production.
  - _Verify (code):_ Vitest unit tests for the six dates in Scope and both override values.
- [ ] **AC2**: In season the desk shows the holly and the parcels, and the easel shows the pinned sprig and the parcels, in both themes; out of season neither shows and the scene is pixel-identical to `main`'s.
  - _Verify (browser):_ Screenshots at 1440x900, 1024x768 and 390x844, Paper and Ink, with `DESK_SEASON=christmas` and `none`; the out-of-season ones compared with `main`'s.
- [ ] **AC3**: Nothing of the dressing covers a pile, a tab, a drawer front, a drawer's contents, a button or the name; every existing desk and board interaction still works.
  - _Verify (browser):_ `e2e/desk-scene.spec.ts`, `desk-drawers.spec.ts` and `desk-board.spec.ts` pass with `DESK_SEASON=christmas`; drawer view and open-drawer screenshots attached.
- [ ] **AC4**: Idle, the scene draws no frames.
  - _Verify (browser):_ A frame counter over 3 s idle in season reads at most 1.
- [ ] **AC5**: The art review is recorded as CLEAR.
  - _Verify (code):_ The reviewer's verdict in the report.
- [ ] **AC6**: On the PR's preview (with `DESK_SEASON=christmas` set for the preview, or on its date) the dressing shows on the desk and the easel.
  - _Verify (deploy):_ Screenshots of the preview at 1440x900 and 390x844.
- [ ] **AC7**: Gates pass, with the desk and board `@visual` specs in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
