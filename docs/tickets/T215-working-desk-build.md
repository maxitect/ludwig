---
id: T215
title: "The working Desk: the hero becomes the way into your puzzles"
milestone: M12
epic: E16
depends_on: [T213, T214, T217]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T215: The working Desk

## Context

The Desk hero is decoration (T214's context). This ticket rebuilds it as the thing the page is for: the player's desk, with their puzzles on it. The papers on it are the puzzle cards: the player picks up a pile, leafs through it and opens a sheet. T214 chose how previews are drawn on sheets and how props are modelled; T217 chose the desk itself (a mid-century walnut writing desk after the user's reference), the frontal camera and the wood. Build to both.

## Scope

**In**

- **Piles of paper, and each sheet is a puzzle card.** Every shelf of puzzles becomes a pile on the desk, labelled by a tab or a paperweight: Continue, Today, This week, Recommended. A sheet carries what T213's card carries: the preview, the title, the type, the difficulty, and a red tick when solved. Favourites are type cards and stay a shelf.
- **Pick up and sift.** Pressing a pile picks it up: its sheets rise off the desk and come to the camera as a hand of paper, the top sheet facing the player and readable, the rest fanned behind it. Next sets the front sheet aside on a second pile to the left of the hand and the sheet behind it becomes the front; previous brings the last sheet set aside back to the front. Leafing stops at the first and the last sheet: it does not wrap. So the player leafs through the pile one sheet at a time. Pressing the front sheet opens that puzzle. Pressing the desk, or Escape, puts the pile back. One pile is held at a time.
  - Pointer: click a pile to pick up, click the front sheet to open, click a sheet behind it or drag sideways to sift, wheel sifts while a pile is held.
  - Touch (tablet): tap, and swipe sideways to sift.
  - Keyboard: see "Real links" below.
- **The desk and the camera (T217).** The mid-century desk model, wood-textured (walnut on Paper, the light wood T217 chose on Ink), seen frontally from T217's camera: on the desk's centre line, raised and looking down, no yaw and no roll. Replace T162's orbit: the only camera move is a small vertical (pitch) change. The drawers are closed and modelled with their keyholes; opening them is T219.
- **The rest of the desk.**
  - The casebook: a closed book. Pressing it opens `/casebook`.
  - The solved pile: an out-tray whose stack grows with the player's solved count (capped, as `MAX_SHEETS` is now). Not pressable.
  - The streak: a tear-off calendar pad showing the current streak number.
  - Dressing that carries no link: a pencil, and one or two chess pieces, modelled to T214's standard.
  - An empty pile is not drawn. A desk with no piles at all has one blank sheet with the pencil on it, leading to `/play` if T203 has landed, otherwise `/puzzles`.
- **Real links.** The hero renders one labelled list per pile, of ordinary `<Link>`s named by the puzzle's title and type. The canvas is their presentation. Tab moves through every link in pile order; focusing a link picks up its pile and brings that sheet to the front, so sifting by keyboard is Tab and Shift+Tab, and Enter opens. Arrow keys also sift within the held pile; Escape puts it down and returns focus to the pile's first link. There is no orbit.
- **Fallback is the shelves.** With reduced motion, without WebGL, without JavaScript, and under the `sm` breakpoint, the hero is not rendered and the four shelves show as T213's cards. When the scene is showing, those shelves are hidden. With reduced motion allowed but the user mid-sift, nothing animates on its own: sheets move only in answer to input. Delete `desk-static.tsx` and its SVG twin of the scene; `iso.ts` goes if nothing else uses it.
- **Model.** Replace `deskStacks` in `desk-scene/model.ts` with a pure function from `DeskData` to the desk's piles, sheets and positions, and a pure reducer for the held pile (pick up, next, previous, put down), both unit-tested. `describeDesk` and the per-category stacks go.
- **Docs.** SPEC §3 (the Desk), §6.3, `design-system.md` §Three.js scenes (the fallback rule changes from "a static SVG of the same composition" to "the shelves"), and the research document's "Shipped piece" section.
- **Tests.** Rewrite `e2e/desk-scene.spec.ts`: pick up, sift, open and put down work by pointer and by keyboard; the fallback cases show the shelves; no `three` request before hydration.

**Out**

- Favourites, the trail card and the stats stay below the hero.
- Sound, dragging sheets to rearrange the desk, saving the desk's layout, physics.
- The phone drawing board (T218): under `sm` this ticket keeps the shelves.
- Drawer contents, hidden puzzles and locks (T219).

## Notes

- **Implementer model: Opus** (user, 2026-12-02); **review: brutal art-director review** (memory `brutal-art-review-for-3d`): render, screenshot sizes, themes and motion, compare with T217's stills and the reference desk; crude is NOT CLEAR.
- T217's numbers (`docs/research/three-js-set-pieces.md`, "Desk and drawing board (T217)"; prototypes `desk-model.tsx`, `frontal.tsx`, `wood.ts`, `desk-study.tsx` in the kitchen sink):
  - **Camera:** perspective, on the desk's centre line, pitch 40 degrees, 50 mm full-frame lens (vertical FOV 27 degrees), no yaw or roll ever; framed to the whole desk at 0.86 of the frame (`fit()` moves the camera only along its view and up axes). At 1280 x 800 the desk is about 1080 px wide and an A4 sheet about 215 px. Hull widths come from pixels per metre at the framed distance (stepped, so hulls are not rebuilt every frame). The orthographic iso camera, `place()` and the T214 hand maths go: hold sheets at a fixed distance in front of the perspective camera, sized from its field of view (as `heldPose` in `drawing-board.tsx`).
  - **Desk:** `DESK` in `desk-model.tsx`: top 1400 x 700 x 32 mm over a 30 mm shadow gap; pedestals 420 x 280 x 600 mm, three inset drawers each with 3 mm gaps over an ink cavity (the gaps are the line), routed stadium pulls 120 x 24 mm, `paper-shade` escutcheons on the inner side of each top drawer; modesty panel 45 mm back; legs 82 to 40 mm square, raked 7 and splayed 2.5 degrees, with stretchers. Legs do not receive shadows. Props at real size through `Scaled` (T214 unit = 0.124 m), knolled square to the desk.
  - **Wood:** CC0 ambientCG maps, walnut (`Wood026`) on Paper and birch (`Wood022`) on Ink (walnut on Ink loses its silhouette), 1024 x 2048 mozjpeg q78, about 200 to 240 KB per page, 11.2 MB GPU each; one species per theme, loaded lazily. UVs from desk-space position by grain direction per part (`grainUV`), drawer fronts vertical and continuous across a pedestal; generated end grain. Treatment: toon with the five-texel wood ramp (50, 50, 120, 175, 255) under a frontal key light at (0, 2.5, 1.3), ambient 0.95, directional 2.3, plus the 2 px hull and hairline creases.
  - **Room:** wall `--card` (palette `room`), floor `--muted`, a skirting board in `--border` with its own shadow catcher; the room's cast is `--cast` at 0.45 of its opacity; `shadow-normalBias` 0.002 in metres; the canvas is `flat` so the wall matches the page.
  - **Frame loop:** clamp `delta` in any `useFrame` ease and `invalidate()` when a target changes (the demand loop's first frame after a rest snapped the drawer open); key geometry memos on numbers and dispose them (T217 review measured a leak of about 150 GPU buffers per drawer toggle).
  - The drawer view (pitch 8 degrees, framed on the pedestal fronts, 700 ms) is T219's; T215 keeps the camera still.
- The scene stays a lazy chunk loaded after hydration (`desk-hero.tsx` does this now). The shelves are server-rendered first, so the page is usable before the chunk arrives; swap to the scene only when its first frame is drawn, and do not shift the layout when it swaps (reserve the hero's height, `e2e/footer-layout-shift.spec.ts`).
- Under `sm` the chunk must not be requested at all.
- Piles need a hit area of at least 44px at 640px wide. The held front sheet must be large enough to read its title and see its preview at 640px; size the held hand to the canvas, not to the desk.
- Sift motion is short (about 200 ms) and hard-edged: a sheet slides and drops, no blur or fade. Animate only while moving, then stop requesting frames (`frameloop="demand"`).
- A pile draws at most `MAX_SHEETS` sheets on the desk however many it holds; the held hand shows the front sheet and up to four behind it.
- Sheets keep their T162 jitter so a pile looks handled, seeded so it is stable between renders.
- Paper sheets stay paper on Ink; the desk is wood (T217), the room is the `card` colour; the cast is the `--cast` token.
- Remove the palette's `book` entry and the blue notebook: the casebook's cover is `blood`.
- T214's findings (`docs/research/three-js-set-pieces.md`, "Working desk (T214)") decide the build, and the kitchen-sink prototypes in `src/app/dev/kitchen-sink/three-spike/` are the starting code:
  - Previews: rasterise the server-rendered `PuzzleThumbnail` SVGs to `CanvasTexture`s (`rasterise.ts`, `sheet-art.tsx`) with embedded fonts; 512 x 384 on the desk, redraw the front sheets at 1024 x 768 (1280 x 960 on a 2x display) on pick-up. Render those previews off-screen on the server; do not import `previews` into the client. About 1 ms and 1 MB per sheet. Sheets use the paper ramp (200, 228, 255), not the Desk's.
  - Props: `Pencil`, `Book`, `Pawn`, `Bishop` and the outline helper (`Inked`, `hullGeometry`) are in `props.tsx`; move them into `src/components/three/`. Every prop gets the 2 px mitred hull silhouette as well as hairline creases, with its `floor` set so the line runs along its foot; paper and the mat keep hairlines. Model the new props (casebook, out-tray, calendar pad, paperweights) to that standard: curved profiles, real parts (boards, page block, label), no bare boxes. Turned pieces use the deeper ramp and do not receive shadows. Add `shadow-normalBias={0.02}` to the Desk light.
  - Hand: 0.8 of min(canvas width, 4/3 canvas height), tilt 8 degrees, roll 1.5 degrees, three sheets behind at +14/-10 px, 0.08 units and 0.9 degrees of fan each, the fan centred as a whole, each held sheet throwing a 3 px hard offset shadow in `--cast` on the next, leafed sheets one width to the left, 200 ms ease-out cubic with a 16 ms stagger per sheet (front first up, front last down) (`working-desk.tsx`, `HAND`). The hand shows the front sheet and up to three behind it, not four. Sheets are 0.016 units thick. A pile put down keeps the sheet that was at the front on top. Sheets cast real shadows only at rest.
  - Not settled by T214, and the build must judge it from its own screenshots: on the desk a sheet is about 230 px wide, where only the crossword's preview reads; the chess board, the gears and the sudoku givens are a grey texture and the title does the work. If that is not good enough, draw desk-size textures with heavier strokes or frame the camera tighter on the piles. The toon bands are faint on flat-faced solids under the Desk's ambient light of 1.1. The hard shadow map shows 1 px stair-steps on shadow edges at 2x.
  - Gotchas: set the `Line` raycast threshold to 0.01 on the `Canvas`; ignore `click` after a drag (`event.delta > 6`); at 640 the held sheet leaves no desk to press, so add a visible "Put down" control.
  - The design rule for pieces changed in T214 (lathe, knight extruded); the Desk's toppled pawns become lathe pawns.
- Visual sign-off is the agent's own, from screenshots, then the user reviews the preview. No human-approval criterion.

## Acceptance criteria

- [ ] **AC1**: Each shelf's puzzles are a pile on the desk, and a pile can be picked up, sifted and put down by pointer.
  - _Verify (browser):_ as a user with two puzzles in progress on a day with dailies, at 1280px: clicking the Continue pile raises it and the front sheet shows the most recent puzzle's preview and title; clicking the sheet behind brings it to the front; clicking the desk puts the pile back. Clicking the front sheet navigates to that puzzle's solve page. Repeat for Today, This week and Recommended. Screenshots of the desk at rest and with a pile held, in Paper and Ink at 1280px and 768px.
- [ ] **AC2**: The same works by keyboard alone, and by touch.
  - _Verify (browser):_ Tab to a pile's first link picks the pile up (screenshot); Tab and the arrow keys sift; Enter opens; Escape puts it down and focus is on the pile's first link. With touch emulation at 768px, tap picks up and a sideways swipe sifts. `e2e/a11y.spec.ts` passes on `/desk`.
- [ ] **AC3**: The casebook, solved pile and streak pad reflect the account.
  - _Verify (browser):_ a fresh account shows an empty tray and a pad reading 0; after one solve the tray holds one sheet and the pad reads 1. The casebook's link is `/casebook`.
- [ ] **AC4**: Reduced motion, no WebGL, no JavaScript and 390px all show the four shelves as cards and never request the three.js chunk.
  - _Verify (browser):_ in each case the shelves are visible, `[data-desk-scene]` is absent or `static`, and the network log has no chunk containing `three`.
- [ ] **AC5**: With the scene showing, each puzzle appears once, not twice.
  - _Verify (browser):_ at 1280px with the scene ready, the four shelves are not visible and are not in the accessibility tree; the hero's links are.
- [ ] **AC6**: The props meet T214's standard and the scene keeps the rules.
  - _Verify (browser):_ screenshots beside T214's kitchen-sink props; `src/config/raw-tokens.test.ts` passes; no hex in `src/components/desk/desk-scene/` or `src/components/three/`.
- [ ] **AC7**: The Desk is not slower and does not shift.
  - _Verify (cli):_ `pnpm perf:lighthouse` on the signed-in Desk within noise of `main` (median of five, devtools throttling as in T162); `e2e/footer-layout-shift.spec.ts` passes.
- [ ] **AC8**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ a share link to the preview's `/desk` with an `@e2e.test` account holding an attempt; screenshots in both themes; one pile picked up, sifted and a sheet opened.
- [ ] **AC9**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`, with `pnpm test:e2e:visual` run if the gate selects it.
