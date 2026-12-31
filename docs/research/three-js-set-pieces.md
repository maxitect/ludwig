# Three.js set pieces: spike and recommendation (T162)

Pinned: `three` 0.186.1, `@react-three/fiber` 9.8.2, `@types/three` 0.186.0 (all more than two weeks old; no `drei`). Three candidates were prototyped with one shared toolkit (`src/components/three/`): `MeshToonMaterial` with a three-band `NearestFilter` gradient map, ink `EdgesGeometry` outlines, one directional light with a `BasicShadowMap` shadow, a `ShadowMaterial` ground shadow in the `--cast` token, colours read from the CSS variables, `frameloop="demand"`. The prototypes are on `/dev/kitchen-sink` under "Three.js set pieces" (`data-dev="three-spike"`, dev-only like the rest of the page). Each mounts only when its button is pressed.

## Method

- Look: screenshots in Paper and Ink at 1280 px and 390 px, `.verification/T162/spike-<candidate>-<theme>-<width>.png` (not committed).
- Chunk: gzipped JS fetched after pressing the candidate's button, from a production build, in a fresh page per candidate.
- Frame time: headless Chromium (SwiftShader software GL), 390 px, CPU throttled 4x through CDP, a `requestAnimationFrame` delta log while driving the candidate's interaction for about 3 s.
- Caveat: headless rAF is vsync-locked at 16.7 ms, so these numbers prove the main thread keeps up with 4x throttling; they do not measure GPU cost on a phone. On-demand rendering means no frames are drawn while nothing moves.

## Results

| | 1. Desk hero | 2. Board room | 3. Gear daily |
|---|---|---|---|
| What it is | Stack of paper per category (a sheet per solve), a marker object on each, toppled extruded cburnett pawns, hard blue-grey shadows | Landing chess room as geometry (checker floor, wall, table), perspective camera walk driven by a slider and pointer parallax | Three extruded meshing gears, pointer cranks an integer tick, rotation derived from the tick |
| Look | Reads as Ludwig: flat paper, ink outlines, one red (pencil), hard shadow. Best of the three because the subject is objects on paper | Works as a room but the CSS landing already does this with the title sequence; 3D adds depth, not new content | Face-on gears are nearly flat; the extrusion and outline add little over the existing SVG gears |
| Gzipped chunk | +249 KB (three, r3f, `SVGLoader` ~9 KB) | +240 KB | +240 KB |
| Frame p95, 390 px, 4x CPU | 16.8 ms (p50 16.7) | 16.8 ms | 16.7 ms |
| Reduced-motion / no-JS fallback | Static SVG of the same stacks, same camera maths (`iso.ts`) | Would need a static still of the room: new art | Existing SVG gears (the Gears hub already draws them) |
| Data it can show | Real: solves per category | None (decor) | Real: the daily's state, but the SVG already shows it |
| Cost to ship | Done in this ticket | Re-do T140 and T156 walks in 3D, keep CSS fallback | Re-wire the engine's integer state into a second renderer on the Gears hub |

Both three.js dependencies together are about 240 KB gzipped regardless of the candidate: r3f imports the whole `three` namespace, so tree-shaking does not help. Only the first scene on a page pays it; it is a separate lazy chunk and no other route imports it.

## Recommendation

Ship candidate 1, the Desk hero, as the ticket specified. It is the only candidate where 3D carries information (a visible record of the player's solves) rather than re-presenting something the site already draws well, it needs no new fallback art (the SVG is the same composition), and it lives on the one page where a recurring visitor will see it.

Candidate 2 is the strongest future piece for spectacle, but it replaces a working CSS sequence and needs its own static fallback; it should wait for a ticket that owns T140 and T156 together. Candidate 3 gains too little face-on to justify a second renderer for the gear engine.

If the 240 KB gz ever matters, drop `@react-three/fiber` and drive `three` directly (a `WebGLRenderer`, one camera, the same `Solid` meshes): the scene is small enough, and it would save roughly the r3f reconciler and event system. Not done here because the ticket asks for r3f.

## Shipped piece: the working Desk (T215)

T162's hero (below, kept for its measurements) was replaced by T215: the player's desk. `src/components/desk/desk-scene/` holds the hero (`desk-hero.tsx`: link lists, hold state, keyboard, wheel and swipe), the model (`model.ts`: `deskLayout` from the Desk's data to piles and positions, and `holdReducer`, both unit-tested), the lazy scene (`desk-canvas.tsx`), the sheet art (`sheet-art.ts`) and the new props (`desk-props.tsx`: index tabs, the Casebook, the out-tray, the calendar pad). T214's and T217's prototypes moved into `src/components/three/` (`desk-model.tsx`, `frontal.tsx`, `wood.ts`, `room.tsx`, `props.tsx`, `rasterise.ts`, `zoom.ts`); the kitchen-sink spike imports them from there. `desk-static.tsx`, its SVG and `iso.ts` are gone, and so is `pine.jpg`.

Decisions made in the build (the owner was asleep; each is the recommended option):

- **Fallback is CSS, not a swap.** The `scene:` variant (from `sm`, `scripting: enabled`, motion allowed by the OS and the account, and no `[data-desk-failed]` on the page) shows the hero and hides the four shelves from first paint, so the scene's arrival never shifts the layout. Until the first frame the hero shows its link lists as four paper index cards, so the page is usable before the chunk arrives. If WebGL is missing (checked before the chunk is fetched), the chunk fails, the wood texture or the sheet art fails to load (thrown to the hero's error boundary) or the context is lost and not restored, the hero marks itself failed and the shelves return. A lost context is kept for 4 s (`ContextGuard`, T226): three.js asks for it back and re-uploads every texture and render target from what it still holds, so the restored frame is identical to the first; a context not back within 4 s, or lost a third time in one visit, gives the shelves (`data-desk-failed="context-lost"`).
- **The hero is full-bleed**, a band of room across the page between 2 px rules, `clamp(22rem, 62.5vw, 100svh - 7rem)` tall. Inside the 1024 px column the desk was 826 px wide; full-bleed it is about 1000 px at 1280 x 800.
- **Piles are labelled by index tabs** (paper-shade card under the pile, printed with its name in the display face), not paperweights: a tab is readable from the camera and stays on the desk when its pile is held. The review widened the tab to 250 mm, most of the sheet's width, and its print to match: at the first size (150 mm) the names were about 4 px tall at 768 and the back row's tabs were half under the front row's sheets, so the rows moved 72 mm apart.
- **Composition:** the piles are a knolled 2 x 2 block in the middle of the top (one row for two, two plus one centred for three); the Casebook and the streak pad on the left, the out-tray, the pencil and the two pieces on the right.
- **Shadow on Ink is ink.** T217 left open that `--cast` on Ink is lighter than the floor; under the whole desk it read as a pool of light. In the room on Ink the shadow catchers use the ink colour at 0.55 of the room strength. On Paper nothing changed.
- **Props' shadows.** Under the frontal key light the props' shadows fall behind them and are mostly hidden. A side light would break the symmetry, so it stays; the props sit by their ink hulls and the tabs and folders give the piles a base.
- **Previews at desk size** are drawn with strokes 1.6 times as heavy (`rasterise`'s `weight`). At 1280 the crossword, anagram, star battle and gears read; the sudoku is a grid of small digits and its title does the work. The desk copy's title is set larger than the held copy's (23 against 18 CSS px of a 256 px sheet) for that reason. The held sheets are redrawn sharp (1024 x 768, 1280 x 960 at 2x) for the front sheet and its neighbours, and freed when they leave that window.
- **Hand:** T214's numbers, with the fan widened to 24 px right and 14 px down (at 14 px the sheet behind showed only 5 px under perspective, too little to click) and the hand at 0.78 of the canvas, lifted 3 %, so the Put down / Previous / Next bar fits below it at 640. T222 brought the hand down to 0.54, lifted 5 %: at 0.78 the front sheet filled 80 % of the hero's height and, with the hero starting below the page title, ran off the bottom of a desktop window. At 0.54 the hand and its fan sit inside the hero with about 15 % above and 25 % below at 1024 x 768, 1280 x 800 and 1440 x 900, and the title prints at about 36 px.
- **Fonts for the sheet art.** `document.fonts.load()` is given only a family's own face. `next/font`'s fallback faces are `local("Arial")`, and on a machine without Arial (Linux, Android, the CI runner) loading the whole family list rejects with `NetworkError`; the first build swallowed that and the scene never drew there. A face that does not load is drawn in the fallback.
- **Shadow bias** -0.0005 with normal bias 0.001 (m): the hairline between a foot and its cast is down to a pixel at 2x.

Tests: `model.test.ts` (layout, jitter, reducer), `e2e/desk-scene.spec.ts` (pointer through the published `data-anchors`, keyboard, touch with CDP, Casebook, out-tray and streak, no `three` in the first scripts, fallbacks without a `three` request), and a held-pile axe audit in `e2e/a11y.spec.ts`.

## Shipped piece: the drawing board on phones (T218)

Under `sm` the Desk's hero is T217's drawing board. `board-hero.tsx` holds the link lists, the group toggles, the board turn, the Previous / Put back / Next bar, the swipe, the keys and the history entry; `board-model.ts` the state (`boardReducer`: a group, a board of six, a held card; unit-tested); `board-canvas.tsx` the lazy scene. The easel, the pin, the card slots and the camera moved from the kitchen-sink spike to `src/components/three/easel.tsx`, and the spike imports them. `lazy-scene.tsx` is the fetch-when-displayed hook and the error boundary both heroes now share. The `board:` variant in `globals.css` is `scene:` under `sm`.

Decisions made in the build (the owner was asleep; each is the recommended option):

- **Groups by toggle, boards of six.** One group is on the board at a time, chosen by a toggle row at the foot of the band (where the held card's bar goes), so the easel keeps T217's framing and its cards their size. A group of more than six (Continue holds up to eight) shows a board of six at a time with Previous board / Next board above the toggles; browsing the held card past the sixth turns the board. Cards are centred on the board (two to a row, a lone last card centred), so the two cards of This week sit mid-board, not stranded at the top.
- **A band as tall as the screen** under the 70 px sticky header (`max(34rem, 100svh - 4.5rem)`), full-bleed like the desk's. Scrolled to, the easel fills the phone; the easel's width sets the framing at these sizes, so a card on the board is still about 130 px wide at 390 x 844 (120 at 360, 143 at 430).
- **Card meshes persist across boards** (keyed by slot): only their faces change. Faces are drawn on demand for the board on show at 512 x 384 and freed when it goes; the held card is redrawn at 1024 x 768. A card appears as its face is ready; on a board that has just come up it drops on in 200 ms, 50 ms apart, and its pin shows when it lands. The first board appears whole, with no drop.
- **The back gesture.** Taking a card from rest pushes one history entry (same URL); back puts the card away. Put back, Escape, a group change and opening the puzzle drop that entry first, so back from a puzzle lands on the Desk once.
- **No extras on phones** (owner, 2026-12-02): no Casebook, tray, pad or props; the stats and the Casebook link stay below as on any Desk.

Measured on a production build on the development machine, headless Chromium at 390 x 844 and DPR 3, with Chromium's CPU throttling (no real phone was to hand):

| CPU | Board ready after load | Take, next, put back | First switch to a group |
|---|---|---|---|
| 1x | 1.36 s | every frame 16.7 ms | every frame 16.7 ms |
| 4x | 1.49 s | median 16.7 ms, one 33 ms frame | median 16.7 ms, one 133 ms frame |
| 6x | 1.65 s | median 16.7 ms, one 67 ms frame (the held card's sharp face) | median 16.7 ms, one 217 ms frame |

The one long frame on a group switch is a card face being drawn (`rasterise`: computed styles of the preview's SVG, then the image decode); it happens before that card appears, so its drop is not cut short. Lighthouse (mobile, signed-in Desk, median of 5, same account and machine): branch perf 90, LCP 3534 ms, TBT 111 ms, CLS 0; `main` perf 91, LCP 3526 ms, TBT 2 ms, CLS 0. The load is unchanged; the blocking time is the board's chunk and its first faces after hydration.

Tests: `board-model.test.ts`, `e2e/desk-board.spec.ts` (touch: tap, swipe, Next / Previous, Put back, the back gesture, a group toggle, tap to open and back; keyboard: focus takes, arrows browse, Escape, Enter; the board's chunk loads and the desk's never; reduced motion, no WebGL and a failed wood texture keep the shelves) and a held-card axe audit in `e2e/a11y.spec.ts`.

## The easel in portrait, fitted to the screen (T231)

The easel replaced the `sm` width switch: the hero is chosen by shape, the easel where the viewport is taller than wide (`(aspect-ratio < 1/1)`) and the desk otherwise, a square included. `DESK_SHAPE` (`src/config/desk-shape.ts`) holds both query strings; the `board` and `scene` variants in `globals.css` use the same text (a unit test reads the CSS), and `useDeskShape()` (`matchMedia`) tells each hero whether it may fetch its chunk and when to drop its state, so a portrait iPad now gets the easel and a landscape phone the desk. The range syntax works in Chromium and WebKit (Safari 16.4+), so the `max-aspect-ratio` fallback was not needed.

- **The band fills the screen under the header** (`100svh - --site-header`), with no banner: YOUR DESK sits small at its top left (T230's text-over-the-scene rule) and the easel and every control show on first load from 360 x 780 to 1024 x 1366.
- **Framed above the controls.** `FrontalRig` takes `clear`, the pixels at the canvas's foot the controls use: it fits the shot to the canvas above them and runs the view on below with a view offset (`setViewOffset`), so the room and floor stay continuous while the easel's foot, the parcels and the file always stand above the toggles. The held card is sized and centred in the same framed area. At 360 x 780 the easel is about 300 px per metre (a card about 105 px wide); on a portrait tablet it grows with the band.
- **Board arrows beside the board.** Previous board and Next board left the toggle row (two rows of controls pushed the floor off screen) and stand beside the board's edges at its middle, placed from the `board-left` / `board-right` anchors the scene publishes; Board 1 of 2 moved to the top right. The toggles' labels wrap (THIS / WEEK) so four groups fit 360 px.
- **The nameplate is a name board.** A walnut board 680 x 110 mm hangs from the ledge across the front legs, its back on the legs where they come furthest forward, with a 500 x 84 mm nickel plate engraved by `drawNameplate` (the desk's engraving, its rule, screws and lettering grown with the plate's height). A plate on the ledge would have covered the bottom row of cards, and at the desk's size (298 x 52 mm) the name was about 4 px tall at 360. The board also does the cross rail's job, so the separate rail at 450 mm went: with both, the rail read as a second dark plank just under the name board.
- **Landscape phones get the desk.** The desk hero's 22rem floor gave way to the space under the header (`min(max(22rem, 62.5vw), 100svh - --site-header)`), the heading shrinks with the screen's height (`min(2.6vw, 5.5svh)`), and its buttons take 44 px under a coarse pointer at any size. The desk at 844 x 390 keeps every pile, the drawers and Look at the drawers on one screen.

## The easel's drawers (T232)

User question (2026-12-03): with the easel on every portrait screen (T231), tablets included, how do the desk's drawers and bonuses carry over? Until now the easel had none of them, so a player on a phone or a portrait tablet could not reach the hidden puzzles, the case files or the locked drawers, and could not find the note under the calendar pad.

Prototype: `/dev/kitchen-sink`, "Three.js set pieces", `easel-drawers` (`src/app/dev/kitchen-sink/three-spike/`: `easel-drawers.tsx` the page, `plan-chest.tsx` the chest and its interaction, `easel-directions.tsx` the other two directions, `easel-frame.tsx` the easel with a raisable ledge, `easel-drawers-fixture.ts` the data). Choose a direction (`none` is the easel as T231 shipped it), the trail on or off, and "Stage" to fill the screen under the header as the hero does, with the hero's 4rem control band at the foot. The kitchen sink has no session, so the chest is fed `SPIKE_DRAWERS`, a fixed value of `getDeskDrawers`'s shape: the left top drawer opened by the note's key (the key left in its lock) holding the Pawnbroker's Window with one lead solved, Odds and Ends in the left middle drawer, the right top drawer locked at 12 of 20 solves, and the note under the pad. The stills are in `docs/research/easel-drawers/`, made by `.verification/T232/stills.mjs` (not committed) on a development build in headless Chromium at DPR 2.

### Recommendation: a plan chest between the easel's legs

A low walnut plan chest, 620 mm wide, 360 mm tall and 420 mm deep, stands on the floor between the easel's legs, its front just behind the front legs' feet: two banks of three shallow drawers, the desk's two pedestals side by side. Each drawer has a plan chest's nickel label holder, a card in a frame with a lip below it to pull by, its card typed 1 to 6. The two top drawers carry the desk's escutcheon, its keyhole empty while locked and the desk's key left in it once opened (the same parts, exported from `desk-model.tsx`). The calendar pad, with the streak, stands on the chest's top at the front right with the note under it; the Snowed-In Case's file stands on the top behind them, leaning back as it leans on the floor today. It reads as one piece of studio furniture, the easel and the chest it stands over, not as a menu: the drawers are the desk's drawers, in the same walnut, with the same lock and key.

| | Paper | Ink |
|---|---|---|
| Plan chest, 390 x 844 | ![](easel-drawers/chest-390-paper.jpg) | ![](easel-drawers/chest-390-ink.jpg) |
| Plan chest, 768 x 1024 | ![](easel-drawers/chest-768-paper.jpg) | ![](easel-drawers/chest-768-ink.jpg) |
| Today's easel (T231), 390 x 844 | ![](easel-drawers/none-390-paper.jpg) | ![](easel-drawers/none-390-ink.jpg) |
| Today's easel (T231), 768 x 1024 | ![](easel-drawers/none-768-paper.jpg) | ![](easel-drawers/none-768-ink.jpg) |

**How it works.** The board hero takes the desk's `drawersReducer` unchanged: its `desk` view is the easel, `drawers` the chest. A press on the chest from the easel lowers the camera to it (8 degrees, framed up to the ledge so the chest sits in the lower half under the name board rather than over an empty floor), the band's group toggles give way to Back to the board, and the page's Your Desk heading fades out as the desk's does while a drawer is open (the board's card titles are behind it there). A press on a drawer opens it: it slides out 300 mm and the camera rises to 56 degrees to look in. A locked drawer rattles (the desk's 400 ms, 6 mm) and the caption over the band gives its message. What lies in a drawer is drawn at 0.72 of the desk's size (an index card and a smaller file, to fit a 245 mm drawer), case files under cards, each offset so it shows an edge to press. A case file opens the desk's `CaseFileDialog`. A hidden puzzle's card is taken into the hand as a board card is (T218's held card, 260 ms to the camera, square to it) with Open and Put back in the band; a press on it opens the puzzle. A press on the pad slides it 130 mm towards the middle and the camera looks down on the top (40 degrees) at the note, which is taken into the hand the same way. Every move is the rig's 700 ms ease.

| | Paper | Ink |
|---|---|---|
| The chest, lowered to | ![](easel-drawers/chest-drawers-390-paper.jpg) | ![](easel-drawers/chest-drawers-390-ink.jpg) |
| A locked drawer tried | ![](easel-drawers/chest-locked-390-paper.jpg) | ![](easel-drawers/chest-locked-390-ink.jpg) |
| The left top drawer open, its case file | ![](easel-drawers/chest-open-390-paper.jpg) | ![](easel-drawers/chest-open-390-ink.jpg) |
| The left middle drawer open, a hidden card | ![](easel-drawers/chest-card-390-paper.jpg) | ![](easel-drawers/chest-card-390-ink.jpg) |
| The hidden card in the hand | ![](easel-drawers/chest-held-390-paper.jpg) | ![](easel-drawers/chest-held-390-ink.jpg) |
| The pad slid aside, the note | ![](easel-drawers/chest-pad-390-paper.jpg) | ![](easel-drawers/chest-pad-390-ink.jpg) |

**The rules stay one.** The board hero already receives the Desk's whole payload, `drawers` included (`getDeskDrawers`, derived from the player's solves on each read, with `content/desk.ts`'s locks and case files), so the chest needs no new data, no new content and no new derivation: a drawer opened on the desk is open on the easel and the reverse, and a locked one sends no contents to either. Each place maps to one thing:

| Desk place | On the easel |
|---|---|
| `left-top` | Left bank, top drawer (card 1), with the lock and, once opened, the key |
| `left-middle` | Left bank, middle drawer (card 2) |
| `left-bottom` | Left bank, bottom drawer (card 3) |
| `right-top` | Right bank, top drawer (card 4), with the lock and, once opened, the key |
| `right-middle` | Right bank, middle drawer (card 5) |
| `right-bottom` | Right bank, bottom drawer (card 6) |
| `under-pad` | Under the calendar pad on the chest's top |

`PLACE_NAMES` stay as they are ("Left top drawer"): the banks are left and right, the drawers top, middle and bottom, so the list's words are true of the chest too.

**Fit: what moves.** T231's rule holds: the easel, the chest and the band fit one screen under the header at 390 x 844 and 768 x 1024 (the stills are the whole stage). To make room:

- **The ledge rises 180 mm** (0.6 to 0.78 m; the front legs and the rear prop grow 180 mm at the top, the feet stay), and the board and the name board go up with it. The name board's foot is then 636 mm off the floor, so the file on the chest top clears it. The framed easel grows from 1.9 to 2.08 m, and on a portrait phone, where the height sets the framing, the easel draws at 1.9 / 2.08 = 0.91 of its size: a card about 96 px wide at 360 x 780 instead of 105, about 114 px at 390 x 844 instead of 124. The cards still read (the stills are at 390).
- **The Snowed-In Case's file moves** from the floor to the chest top, leaning back 32 degrees, set 100 mm in from the back so its top edge shows a clear gap under the name board (at the back edge the name board hid its top line; 12 mm in, its top touched the board's foot at 390). Its cover reads as before. Its top stops about 150 mm short of the rear leg, which none of the camera's looks can show.
- **T238's parcels go** at the easel: the floor between the legs is the chest's. The holly on the board's corner carries the season there.
- **The band** keeps its 4rem: the group toggles at the easel, Back to the board at the chest, Open and Put back with a card in hand. The caption sits on the scene just above the band, as the desk's does.

**Accessibility.** The easel gets the desk's equivalent, not a visible list: the same "In the drawers" `DrawerList` joins the board hero's link lists, invisible until focused like the board's own, and focus drives the camera (a drawer's button lowers it to the chest, Enter opens or tries it, Tab reaches what is inside, and focus on a hidden puzzle's link takes it into the hand, as focus on a card's link takes the card). The status line says what a place holds or what opens it. Where the scene does not show (reduced motion, no WebGL), the shelves already carry the visible drawer list (T219).

**Budget.** Measured in the prototype at 390 x 844 (`gl.info` of the resting frame, shadow pass included; `.verification/T232/budget.txt`):

| | Triangles | Draw calls |
|---|---|---|
| Today's easel (T231), trail on | 22,364 | 109 |
| Plan chest, every drawer's box drawn, trail on | 69,750 | 402 |
| Plan chest, shut drawers' boxes not drawn, trail on | 49,298 | 272 |
| Plan chest, shut drawers' boxes not drawn, trail off | 45,272 | 258 |
| Plan chest, left top drawer open (its view), trail on | 46,796 | 287 |
| Portfolio, trail on | 30,914 | 178 |
| Board's back, trail on | 28,102 | 180 |

Drawn whole, the chest adds about 47,000 triangles and 290 draw calls. Most of it is the drawer boxes and their contents, which cannot be seen while shut, so the prototype draws a drawer's box and contents only while it is open or moving: that takes 20,452 triangles and 130 draw calls out, and the chest then adds about 27,000 and 163, well under the desk's own frame (117,150 and 508, T233), which landscape phones already draw. T247 caps the resting frame at 52,000 and 290 and asks for a throttled-phone frame check of the chest's moves. Textures are drawn at load, so nothing more goes over the wire: six label cards at 248 x 88, the case file covers and the note as on the desk, a hidden card at 512 x 384 in the drawer and 1024 x 768 in the hand. Code: the chest, its drawers and its interaction are 10.2 KB minified, 4.1 KB gzipped (esbuild, `three`, React and the house's modules external), under 2 % of a scene chunk (about 240 KB, T233); it belongs in the board's chunk, not a second one.

**Art notes for the build.** The key, at 390, reads as a ring under the escutcheon rather than a key; it is the desk's key at the desk's size, and the chest views are closer than the desk's drawer view, so it should be judged there. The drawer's front hides the near part of what lies in it from the 56 degree look; the contents are set 56 mm back for that. At 390 the open drawer's look leaves the lower third of the screen as bare floor above the caption: the camera only pitches on the centre line, so it cannot close in on one bank, and the frame has to hold the chest's width. T247's review: on the centre line the drawer and the note stayed a third of a phone's width, their lettering unreadable, so the user allowed the chest's close-ups to slide sideways onto the open drawer's bank (56 degrees) and the pad's half of the top (40 degrees); the parcels stand 100 mm off the chest's left end so no chest look cuts a sliver of them, and the lowered look stays centred.

**The Casebook at the easel.** T235 stood the closed Casebook on the floor at the right foot (x = 0.33 m), which with the chest there is in front of the right bank (the chest runs to x = 0.31 m) and would hide drawers 4 to 6 and the right lock. Whether the book goes on the easel at all is the user's call in T248, once T247's direction is confirmed; T250 places it only on a yes, from the easel's constants, clear of the chest, the file and the parcels. The chest leaves two places that could take it: the top's front left, the pad's mirror, where it can lie flat as it does on the desk, and the floor outside the right leg's foot (at 390 x 844 a book there reaches the frame's edge). The user's answer (T248, 2026-12-04): yes, standing on the floor beside the chest, on the side the parcels do not take (T247); T250 places it.

### Not recommended

| | Paper | Ink |
|---|---|---|
| Portfolio, 390 x 844 | ![](easel-drawers/portfolio-390-paper.jpg) | ![](easel-drawers/portfolio-390-ink.jpg) |
| Portfolio, 768 x 1024 | ![](easel-drawers/portfolio-768-paper.jpg) | ![](easel-drawers/portfolio-768-ink.jpg) |
| The board's back, 390 x 844 | ![](easel-drawers/back-390-paper.jpg) | ![](easel-drawers/back-390-ink.jpg) |
| The board's back, 768 x 1024 | ![](easel-drawers/back-768-paper.jpg) | ![](easel-drawers/back-768-ink.jpg) |

- **A portfolio leaning on the right leg** (grey board, a gusset, tied with red cord, six divider tabs standing out of its top edge, a locked place sealed in red wax on its tab). For: one object, a real thing at an easel, and it keeps the shipped easel. Against: at a size that holds a card it is a 620 x 460 mm slab across the easel's foot, covering the file and half the floor; its tabs are 82 mm wide, about 25 px at 390, too small to press or read; a portfolio has no lock, so the desk's lock and key, the thing the note's hint leads to, become wax seals and the key has nowhere to go; opening it needs a second set piece (the portfolio opened flat on the floor) that the camera has to find. The calendar pad has no surface and stands on the floor.
- **The board's back** (turn the board round on its ledge; six grey pockets pinned two by three where the cards were, typed with the place's name; a locked place's flap sealed in red wax). For: no new furniture, no change to the framing, pockets as big as cards. Against: it is the "drawers as further boards" idea and it reads as one: a grid of six labelled buttons in place of the cards, a menu with pins in it; turning the board hides every card and needs its own control in the band (Turn the board back), so the drawers and the puzzles can never be seen together; the lock and key, again, become seals. The pad has no surface here either.
- **The ledge as the desk top** (the pad, the pencil and the Casebook on the ledge, the note under the pad). Not sketched as a direction of its own: the ledge is 75 mm deep and carries the board's foot, so a 110 mm pad on it covers the bottom right card, and it answers only the pad, not the drawers. The chest takes its one useful part, the pad on a surface at the easel.

## Shipped piece: the easel's plan chest (T247)

T232's recommendation, built: the user confirmed the plan chest on T232's preview (2026-12-04). The model (the carcass, the drawers with their label holders, the desk's lock and key) is `src/components/three/plan-chest.tsx`; the dressing and interaction (the pad and the note, what lies in a drawer, the held find, the anchors, the camera's looks) are `src/components/desk/desk-scene/chest.tsx`, mounted by `board-canvas.tsx`. `EASEL` itself took the 180 mm raise (ledge at 780 mm, `EASEL_SHOT` to 2.08 m), so the drawing board, the Christmas sprig and every spike that draws the easel follow it. The kitchen sink's `easel-drawers` prototype and its spec were removed; this section and the stills above keep the record.

What changed from the prototype:

- **The parcels stay** (user, 2026-12-04): on the floor beside the chest, on its left, 20 mm off its end and behind the left leg's foot, placed from `CHEST` (`EASEL_PARCELS` in `christmas.tsx`). The chest's right is kept clear for the Casebook (T250).
- **One hand.** A find is held with the board card's pose and cast (`hand.ts`, shared by the board's cards and the chest), its sharp 1024 x 768 face drawn with the chest's art at load (there are few), so taking it rasterises nothing.
- **One publisher for the anchors** (`Anchors` in `board-canvas.tsx`): the board's cards, the file, the chest's places and the held find, published once two frames agree and the loop has been idle 250 ms, cleared on any change of look, group, board or hand. The timer is re-armed by each frame, never cleared on unmount, which was the prototype's strict-mode fix.
- **Frame cost.** Three changes keep the chest's moves near the board's: the shadow map is redrawn only on frames where something but the camera moved (`ShadowGate`, `src/components/three/shadow-gate.tsx`: the looks at the chest reuse it, 189 draw calls a frame instead of 257); `FrontalRig`'s `holdZoom` publishes the outline zoom only when a move ends; and `hullGeometry` solves each solid's mitre once and rescales it for a new zoom (unit-tested against the old build), so the end-of-move rebuild (a 95 ms task on a 4x-throttled CPU before) is no longer the move's worst frame. A shut drawer's box is drawn in the first frame (before the hero shows the canvas) so its geometry and textures are uploaded before any drawer opens.
- **Shadows on Ink.** The board on Ink shows the legs and, since the raise, the rear prop behind it as faint dotted lines at the largest portrait sizes (1024 x 1366); the diagonals are on `main` too. Not addressed here.

Measured on production builds (headless Chromium, 390 x 844, Christmas on, trail on; `.verification/T247/`):

| | Triangles | Draw calls |
|---|---|---|
| At rest, a new player (left top locked) | 45,246 | 263 |
| At rest, the key found (left top keyed) | 50,126 | 277 |
| Left middle drawer open (its view) | 43,786 | 267 |
| Left top drawer open, its case file (its view) | 49,266 | 289 |

The board's chunk grew from 8,996 to 12,690 bytes gzipped (+3.6 KB); nothing else the portrait Desk loads after hydration changed. Frame pacing (`e2e/desk-board-chest.spec.ts`, `@perf`: 390 x 844, 4x CPU throttle, production build, each move three times): on headless Chromium's default software GL (SwiftShader) the GPU work is the CPU rasterising the scene in a process the throttle does not touch, so the figures measure the machine and its load: `main`'s own pick-up missed a vsync on 15 to 52 % of its frames from run to run, unthrottled as much as throttled, and the chest's extra draw calls cost there (the branch's pick-up 41 to 60 %, 24 to 30 % with the chest hidden). On the machine's GPU (ANGLE on Metal) the throttled CPU is what limits the frame, as on a phone: `main`'s pick-up drops no frame (nine pick-ups), and on the branch the chest's moves drop none in five runs (lower, open a drawer, take a card; 16.7 ms median), the pick-up one frame of about a hundred (its first, 33 to 50 ms). Hiding the chest changes nothing there, so its draw calls are not the phone's cost. The spec runs on the GPU and skips where only software GL exists. A real mid-range phone has not been measured.

## Shipped piece: Desk hero (T162, replaced)

`src/components/desk/desk-scene/`. Server renders the static SVG; after hydration plus 250 ms the client imports `desk-canvas.tsx` (never earlier, never on reduced motion), and swaps SVG for canvas once the first frame is drawn. Arrow keys orbit up to 16 degrees in 4-degree steps; the mouse maps horizontal position to the same orbit, touch drags. The figure has an accessible name and a hidden list of what is on the desk.

Measured on a production build, signed in, 390 px mobile Lighthouse:

| | Without the scene | With the scene |
|---|---|---|
| `pnpm perf:lighthouse` (simulated throttling), performance | 89 | 91-92 |
| Devtools throttling, median LCP of 5 | 1547 ms (scene disabled with `--force-prefers-reduced-motion`) | 1575 ms (+28 ms) |
| Devtools throttling, performance / TBT | 99 / 0 ms | 99 / 0 ms |

Under simulated throttling Lighthouse ends its capture before the scene chunk is requested, so that run says nothing about the chunk; the devtools-throttled runs include it. The 89 versus 91-92 difference is run-to-run noise (the signed-in Desk was already at the edge of 90 before this ticket).

## Findings worth keeping

- The Desk streams inside a `Suspense` boundary, and without JavaScript the streamed content stays in a hidden container, so the whole signed-in Desk is invisible without JS (this predates T162). The Desk page's `Suspense` fallback now carries a `<noscript>` with the empty-desk SVG, which is what "SVG visible with JavaScript disabled" can mean today. Making the shelves themselves work without JS is a separate change.
- `frameloop="demand"` means input must request a frame: the scene hands its `invalidate` to the hero (`onWake`), otherwise arrow keys silently do nothing.
- `THREE.Clock` is deprecated in three 0.186 and r3f 9.8.2 still uses it, so a console warning is printed in development and production builds.

# Working desk (T214)

Spike for T215: previews on sheets, picking up and sifting a pile, and props modelled properly. The prototypes are on `/dev/kitchen-sink` under "Three.js set pieces": `preview-raster`, `preview-css3d`, `props`, `working-desk` (`src/app/dev/kitchen-sink/three-spike/`). Each mounts only when its button is pressed. No new dependency: `CSS3DRenderer` is in `three/addons`. Screenshots in Paper and Ink are in `.verification/T214/` (not committed).

## Method

- Sheets are 2.4 x 1.8 world units, about 230 px wide on a 1280 px desk (zoom about 99 px per unit). Textures are drawn at 2x the sheet's 256 x 192 CSS px (512 x 384) for the desk, and 4x (1024 x 768) for the held sheet.
- Timings: `performance.now()` in headless Chromium (SwiftShader). The timer resolution there is 0.1 ms, so a figure of 0.0 or 0.1 means "under the timer". Medians of 28 runs (4 puzzle kinds x 7), with unique markup per run so the image cache cannot flatter the decode. A 1 px `getImageData` after `drawImage` and a `gl.finish()` after `initTexture` force the deferred work to finish inside the measurement. As in T162, this shows the main thread is cheap; it says nothing about phone GPUs.
- The four kinds compared are crossword, sudoku, reverse chess and the gear daily (`samplePayloads`), plus word search and nonogram so a pile has six.

## Results

| | 1. Rasterised `CanvasTexture` | 2. `CSS3DRenderer` |
|---|---|---|
| How | Clone the mounted preview `<svg>`, inline computed paint onto every node, serialise, load as an `Image` from a data URI, `drawImage` onto a canvas that also carries the border and the title (`fillText`, so the display font is real) | The real sheet DOM (title, preview) as `CSS3DObject`s under a transparent WebGL canvas; sheet tops are holes in the canvas (zero blend factors) |
| Legible at scene size | Yes: title, grid, board and sudoku givens read; hairlines fade (see below) | Yes, and sharper (vector at any zoom) |
| Typeface | Only with embedded fonts. An SVG drawn as an image cannot see web fonts: unembedded, sudoku digits fell back to a bold sans (`font-strip.png`: JetBrains Mono on the right, fallback on the left). Fix: copy the family's latin `@font-face` rules into the clone as data URIs, cached per family | Native, nothing to do |
| Under props and shadows | Yes. A textured plane with a toon material receives the one hard shadow like any solid | Props occlude correctly because the canvas is above the DOM. Shadows on a sheet need a separate `ShadowMaterial` plane above it, and the holes need `renderOrder` so they draw before it. `NoBlending` with `opacity 0` left a white veil in headless Chromium: use `CustomBlending` with all four factors `ZeroFactor` |
| Cost per sheet | 0.5 ms (512 x 384) or 1.0 ms with fonts embedded; 0.8 / 1.1 ms at 1024 x 768. GPU upload 0.3 ms (512) and 1.2 ms (1024). Texture 0.75 MB (1.0 with mipmaps) at 512 x 384, 3.0 MB (4.0) at 1024 x 768 | `CSS3DRenderer.render` under 0.1 ms per frame for four sheets; 70 DOM nodes for four sheets; JS heap 45 to 48 MB with either method. The browser's style and layout cost of many 3D-transformed nodes is not measured here, and grows with the previews' node counts (word search and nonogram are heavier than a crossword) |
| Theme change | The Paper and Ink textures of the sudoku sheet are byte-identical (`Theme check`): sheets are paper in both themes and the tokens are constant, so nothing is redrawn | Same, nothing to do |
| Fits the held hand | Yes: the held sheet is the same plane, redrawn at 1024 x 768 | Awkward: the DOM sits under the whole canvas, so a held sheet that must cover the mat needs its own hole and ordering |
| Look beside the solids | Toon bands apply (see "Paper ramp") | Flat: DOM paper sits beside banded paper solids |

Chunk size: `CSS3DRenderer.js` is 11.1 KB raw, 3.2 KB gzipped, only if the CSS3D route is chosen. The recommended route adds no library code: the rasteriser is about 130 lines. The 240 KB gzipped three + r3f chunk from T162 is unchanged.

### Recommendation: rasterise to a texture, with embedded fonts

It keeps every sheet an ordinary lit, shadowed solid, needs one canvas and one layer, matches the held hand, and costs about 1 ms and 1 MB per sheet. CSS3D wins only on sharpness, and the held sheet is the only place that matters; the 1024 x 768 redraw covers it.

How T215 gets the SVG: the Desk server component renders each sheet's `PuzzleThumbnail` (the server preview) into an off-screen container next to the scene (`position: fixed; left: -9999px`, tested; `display: none` is untested). The client rasterises those nodes after hydration. Do not import `previews` into the client bundle.

- Draw the desk at 512 x 384 for every sheet; redraw the front sheet and the next ones at 1024 x 768 on pick-up, about 2.3 ms together. On a 2x display the held sheet is about 1350 device px wide, so redraw at 1280 x 960 there (not measured; about 6 MB with mipmaps).
- Fonts: embed the `@font-face` rules per family once and cache the promise. Unembedded text must never ship.
- Rasterise lazily: the sheets that are shown (the front three or four of each pile), then the rest of a held pile.
- Paper ramp: the Desk's toon ramp (110, 185, 255) greys printed paper in its lowest band. Sheets use (200, 228, 255): still three hard bands, and ink on paper stays readable on a tilted sheet.
- Legibility on the desk: at 230 px wide the type is recognisable (black cells, board, title at about 11 px) but grid hairlines fade and sudoku givens are about 5 px. The desk shows which puzzle it is; the held sheet shows the puzzle. Keep desk sheets at least this size.

## Props and outlines

Screenshots: `props-paper-1280.png`, `props-ink-1280.png` (the implementer's first pass) and `review/final-props-*.png` (after review). The left column is today's prop (extruded pawn, plain hex cylinder, blue box). To its right are the modelled props, with three outline methods on the turned pieces: crease edges only, inverted hull only, both.

| Outline | Result |
|---|---|
| `EdgesGeometry` at 30 degrees alone | Draws the profile creases (rings at the collar and foot) and nothing at the silhouette: a lathe has no sharp edge down its side, so the piece looks unoutlined from the side. On flat-faced solids it draws every edge, but at one hairline weight |
| Inverted hull alone (a grown copy, back faces only, in ink) | A continuous silhouette from every angle, constant width. Loses the crease rings inside the piece |
| Both | A 2 px silhouette with hairline creases inside it: the line hierarchy of an inked drawing. **Chosen for every prop.** Paper and the mat keep hairlines only |

- The first pass hulled only the turned pieces (2.5 px) and left the pencil and book with hairlines. Side by side that read as two drawings by two hands. The review gave every prop the same silhouette weight.
- The hull is grown by a mitre, not along vertex normals: each corner moves to where its faces meet once every face has moved out by the line width (`hullGeometry`). A box keeps closed corners, a hex prism keeps its hexagon and a lathe keeps a smooth rim, so one helper serves every solid. Sharp points (the pencil lead) are clamped to 2.5 widths.
- The hull stops just above the surface the prop stands on (`floor`). Without that the desk hides the hull along the near side of the foot, and the piece has a line everywhere except where it meets the desk.
- Hull width is `OUTLINE_PX / zoom`, so it is 2 px at any canvas size (`useZoom` in `scene-kit.tsx`). A fixed world width goes to under 1 px on a small canvas.
- Profiles are curves. The first pass turned a polyline with straight tapers, which reads as a traffic cone with a ball on it. The pawn and bishop now have a rounded foot and bead, a concave stem (`SplineCurve`), a rounded collar and a 16-step head; the bishop's mitre is an ogive with a finial, and its cut is a ribbon laid on the surface where a tilted plane meets the mitre (`mitreSlit`), since a lathe cannot carve one. 48 lathe segments.
- Form shading: the shared ramp (110, 185, 255) under the Desk's lights (ambient 1.1, directional 2.2) puts the three bands at about 0.65, 0.86 and 1.0 of the base colour, which on a curved solid reads as one tone. Turned pieces use a deeper ramp (40, 150, 255) so the head and mitre show a core shadow.
- Self-shadow: under `BasicShadowMap` a lathe's terminator breaks into texel-sized teeth and a hex pencil's shaded facet shows diagonal acne, even with `shadow-normalBias={0.02}`. Turned pieces and the pencil cast shadows but do not receive them. `shadow-normalBias={0.02}` stays on the light for the flat solids.
- On Ink the ink hull is dark on a dark mat, so a light piece reads by its fill; the outline still separates overlapping pieces. No change recommended.
- The pencil lies on a flat: dipped end, painted red band, hex shaft, a cut cone of wood and a graphite point that meets it (the first pass's lead floated off a pointed cone). The book has two boards, a spine down the long edge, an inset page block with ruled page edges and a paper label. All are in `props.tsx` as `Pencil`, `Book`, `Pawn`, `Bishop`, `Inked`, `turned`, `mitreSlit` and `hullGeometry`; T215 moves them into `src/components/three/`.

**Which pieces to model.** Lathe: pawn, bishop, queen (turned body and a crown ball), king (turned body and an extruded cross). Rook: a lathe body and a ring of box merlons. Knight: not turnable; extrude the cburnett knight path onto a turned base. Only the pawn and bishop were prototyped. The Desk needs only a pawn (toppled flagship) and one or two dressing pieces, so use pawn and bishop. The design rule is changed in this PR: pieces are turned on a lathe, with the knight the extrusion exception.

## Pick up and sift

`working-desk.tsx`: a pile of six sheets under the iso desk camera. One `useFrame` poses each sheet from `(held, index)`, either on the desk or in the hand. The pose is recomputed each frame from the live camera, so a resize needs nothing. A tween snapshots the sheet's current pose when `(held, index)` changes and eases from it.

| | Value |
|---|---|
| Held sheet size | 0.8 of the smaller of canvas width and 4/3 of canvas height: 678 px wide at 1280 (canvas 988 x 636), 486 px at 640 (canvas 608 x 460) |
| Held angle | Faces the camera, top edge tilted away 8 degrees, rolled 1.5 degrees, 12 units in front of the camera on the view axis. That is outside the shadow frustum, so it casts no real shadow: a hard offset plane in `--cast` stands in |
| Behind the front sheet | The next three (any more share the third's pose), each +14 px right, -10 px down, 0.08 units back and fanned 0.9 degrees, so their edges stack on the right like a held sheaf. The fan is centred as a whole, or its last sheet is cut off at 390 |
| Depth in the hand | Each held sheet throws a hard 3 px offset shadow in `--cast` on the one behind (`paper-sheet`'s `3px 3px 0`). On Ink that cast is light, so the sheets separate by their ink borders there |
| Paper | Sheets are 0.016 units thick (0.03 read as card) and each lies a few hundredths off the pile's centre as well as turned. The printed border is 1.25 sheet px: about 1 px on the desk and 3 px held |
| Already leafed | Slide one sheet width plus 8 px to the left of the hand: about 190 px of them shows at 1280 and 35 px at 640. Pressing a visible set-aside or behind sheet leafs to it |
| Motion | 200 ms ease-out cubic (`1 - (1 - t)^3`) on position, orientation and scale; no blur, no fade. 0 ms under reduced motion. About 9 to 12 frames per move at 60 Hz. On pick-up and put-down each sheet starts 16 ms after the one before: the front sheet leads on the way up and lands last on the way down, so the pile trails like paper and never passes through itself. Moved as one rigid slab it reads as a card |
| Put down | The sheet that was at the front lands on top and the pile is picked up again at that sheet. Returning to the first sheet made the sheets swap through each other as they landed |
| Shadows in flight | Sheets cast into the shadow map only at rest. In flight they threw a large hard shape on the far corner of the mat for two or three frames |
| `frameloop="demand"` | Works: `invalidate()` while any sheet is still moving, none after. 2.5 s idle drew 1 frame (the report button's own); 135 frames over 15 interactions |
| Frame cost | `useFrame` body for six sheets: median under 0.1 ms, p95 0.2 ms (the timer's resolution), one 2.7 ms outlier at the first pick-up |
| Title at 640 | The 18 px CSS title is about 34 px held at 640 and 48 px at 1280; the crossword, sudoku and chess previews read at both (`hand-held-<theme>-<width>.png`, `hand-sifted-...`) |

Input, all driven headless in Paper and Ink at 1280 and 640:

- Pointer: click the pile to pick up; click the right half of the front sheet to go forward and the left half to go back, or click a visible sheet behind or beside it; click the desk (mat or page) to put it down.
- Touch: tap picks up; a sideways drag of more than 40 px sifts (a left drag is next). r3f still emits `click` after a drag, so ignore it when `event.delta > 6`.
- Keyboard: on the focusable desk group Enter picks up or puts down, arrows sift, Escape puts down. In the link list, focus on a link picks its sheet up and to the front, Tab sifts, the arrow keys move focus to the next or previous link (so focus and the front sheet never disagree), Escape puts down, and focus leaving the list puts down.

Gotchas for T215:

- Line objects are raycast with a threshold of 1 world unit, so the ink outlines of a sheet scaled up 3x grab clicks 100 px away, and pressing the desk after a pick-up hit the front sheet. Set `raycaster={{ params: { Line: { threshold: 0.01 } } }}` on the `Canvas` (done in `SpikeCanvas`).
- Putting down needs a hit target behind everything: the mat, plus `onPointerMissed` for the page around the canvas.
- At 640 the held sheet leaves almost no desk around it. Add a visible "Put down" control and keep Escape; do not rely on clicking the desk at tablet widths.
- The kitchen sink's sticky header overlaps the top of a tall canvas in full-page screenshots. That is the page, not the scene.

## Review notes for T215

What the spike does not prove, from the reviewer's own screenshots (`.verification/T214/review/`):

- A whole desk. The prototypes show one pile, one pencil and a row of props on an otherwise empty mat. Composition, the scale of piles against props and how four piles, a casebook, a tray and a pad share the mat are all T215's.
- Previews at desk size. At about 230 px a crossword reads; the chess board, the gears and the sudoku givens are a grey texture under a legible title. Held, every preview is crisp. If the desk must show the puzzle and not just name it, draw the desk-size texture with heavier strokes or bring the camera closer to the piles.
- Set aside or cycle. The spike sets leafed sheets aside to the left and stops at the ends; cycling the top sheet to the back was not prototyped. The owner chose set aside (2026-12-02) and T215's scope says so.
- Flat-faced solids take the shared ramp, whose bands are faint. The book and pencil read by line and colour, not by light. If the Desk is to look lit, lower the ambient or deepen the ramp for every solid, and check the paper stays legible.
- Shadow edges show 1 px stair-steps at 2x (2048 map over a 14 unit frustum). Tighten the frustum to the mat before raising the map size.
- The held hand is flat paper facing the camera under an orthographic lens: the 8 degree tilt is barely visible. It reads as a clean sheaf, not as paper with curl or weight. That is in keeping with the flat style; do not expect more from it.

# Desk and drawing board (T217)

The Desk becomes a real Danish mid-century writing desk seen head-on in a plain room, and phones get a drawing board on an easel instead. Prototypes on `/dev/kitchen-sink` under "Three.js set pieces": `desk-study` (pitch, lens, view, wood, treatment, drawer, props, and "Stage" to fill the viewport for exact-size stills) and `drawing-board`. Code: `desk-model.tsx` (the desk), `frontal.tsx` (the camera), `wood.ts` (textures, grain mapping, materials), `desk-study.tsx` (room, light, dressing), `drawing-board.tsx`. Stills are in `.verification/T217/` (not committed), listed in the ticket report.

## The camera

A `PerspectiveCamera` on the desk's centre line (x = 0). Its only free angle is pitch: yaw and roll are zero by construction. `fit()` frames a box by sliding the camera along its own view axis (to fit) and its own up axis (to centre), never sideways, so lines across the desk stay horizontal, lines into depth meet at one point on the centre line, and uprights converge slightly downwards from pitch alone. The lens is a full-frame focal length (vertical field of view `2 atan(12 / f)`). Pixels per metre at the framed distance are published through the zoom context, so the 2 px hulls stay 2 px under perspective (`Zoom` in `scene-kit.tsx`, stepped in 1/12-octave steps so hulls are not rebuilt on every frame of a move).

Studies: pitch 25, 40 and 55 degrees by lens 85, 50 and 35 mm, each at 1280 x 800 and 1024 x 768 in Paper and Ink (36 stills; contact sheets `studies/grid-<theme>-<width>.png`), framing the whole desk to the floor at 0.86 of the frame.

| | 85 mm (16 degrees) | 50 mm (27 degrees) | 35 mm (38 degrees) |
|---|---|---|---|
| 25 degrees | A shop photograph: the top is a thin band and the drawer fronts dominate | Reads as furniture, but the desktop is too shallow to hold piles | Top shallow, and the legs splay visibly from the lens |
| 40 degrees | Flat, almost an axonometric: uprights parallel, depth lost | **Chosen.** The top is about 45 % of the frame and the drawer fronts still read; uprights converge a little | The near edge swells; pieces at the back look small |
| 55 degrees | A plan with a lip; the desk stops reading as a desk | Largest desktop, drawer fronts squeezed to slots | Strong keystone; the legs vanish under the top |

**Recommendation: pitch 40 degrees, 50 mm lens**, framing the whole desk (`BOXES.desk`, margin 0.86). At 1280 x 800 the desk is about 1080 px wide and an A4 sheet on it about 215 px (T214 measured 230 px on the old iso desk); at 1024 x 768 about 170 px. The long lens flattens too far for a Wes Anderson frame (his sets are symmetrical but still deep), and the 35 mm distorts the near edge.

**The one camera move (for T219):** lower the pitch to 8 degrees and frame the pedestal fronts (`BOXES.drawers`, margin 0.9), eased over 700 ms with the framing interpolated each frame (`view: drawers`). It reads well: it is the reference photograph's own angle, the drawers fill the frame, and with a drawer slid out the eye goes straight to it (`ac1/drawer-view-<theme>-1280.png`, and `ac1/compare-drawer-view-closed-<theme>.png` beside the reference). Under reduced motion it cuts.

## The desk model

Metres, `DESK` in `desk-model.tsx`, proportions measured off the reference (about 10 px to the centimetre in the photograph):

| Part | Model |
|---|---|
| Top | 1400 x 700 x 32 mm, 5 mm rounded edges, grain along the width. It floats over a 30 mm shadow gap; a recessed rail 85 mm back from the front edge carries it and reads as the dark slot |
| Pedestals | 420 x 280 x 600 mm (0.30 of the top's width, as in the reference), 45 mm in from the top's ends and 30 mm back from its front edge. A five-board case (18 mm boards, 3 mm radius), 45 mm proud of the modesty panel |
| Drawers | Three inset per pedestal, 3 mm gaps. Each front is an extruded slab with a 2.5 mm rounded edge and a routed stadium finger pull (120 x 24 mm, cut through to a floor plate, so the pull shows walls, a lit lower lip and a shadowed floor). Behind the fronts is an ink-coloured cavity, so every gap reads as a 2 px ink line at 1280 without drawing one. Each drawer is a separate group with a front, two sides, a back and a bottom; one slides 300 mm out (`drawer: open`), empty, showing its sides, back and floor |
| Escutcheons | On the top drawer of each pedestal, on the inner side as in the reference: a rounded plate 15 x 26 mm in `paper-shade` (the reference's are nickel, and the house palette has no brass) with an ink keyhole |
| Modesty panel | Between the pedestals, 45 mm back from their fronts, from the pedestal tops down to 405 mm, vertical grain |
| Legs | Two per pedestal under its centre line, 82 mm square tapering to 40 mm (the reference's legs are about a fifth of a pedestal's width at the top; thinner ones read as sticks), raked 7 degrees fore and aft and splayed 2.5 degrees outwards, with a 26 x 42 mm stretcher between each pair at 140 mm |
| Props | T214's props at real sizes through `Scaled` (T214's unit is 0.124 m): A4 sheets, a 19 cm pencil, an 18 cm book, a 7 cm pawn and an 11 cm bishop, squared to the desk's edges (knolled, as on a Wes Anderson desk) |

Outlines: every structural part has the 2 px mitred hull, and hairline creases drawn from the part's nominal box pulled in to sit just proud of its rounded corners (rounded geometry has no edge above `EdgesGeometry`'s threshold). Drawer fronts are hulled too: closed, the hull sits in the gaps over the ink cavity and rims each pull; slid out, the front keeps its silhouette against the floor. Legs and stretchers do not receive shadows: the pedestal's hard shadow cut each leg into two tones.

## Wood

**Source and licence.** Colour maps only, from ambientCG, all licensed **CC0 1.0** (public domain, no attribution required; recorded here anyway):

| Species | Asset | Use |
|---|---|---|
| Walnut | `Wood026` (https://ambientcg.com/a/Wood026), 2K JPG | Paper and Ink (Ink from T222) |
| Birch | `Wood022` (https://ambientcg.com/a/Wood022), 2K JPG | Ink until T222, retired |
| Pine | `Wood095` (https://ambientcg.com/a/Wood095), 2K JPG | Ink alternative, not chosen |

**Budget.** Each 2048 x 2048 colour map is resized to 1024 along the grain by 2048 across it (detail along the grain is low-frequency, so half the texels cost nothing visible) and recompressed with mozjpeg at quality 78: walnut 196 KB, birch 236 KB, pine 133 KB (`public/textures/wood/`). A page loads one species: **about 200 to 240 KB over the wire**, well under the 1.5 MB budget. GPU: 1024 x 2048 RGBA8 with mipmaps is 11.2 MB per species; anisotropy is the GPU's maximum, for the oblique top. End grain is generated at load from the long-grain map's mean colour (growth-ring arcs and pores on a 256 x 256 canvas: 0 bytes over the wire, 0.3 MB on the GPU). KTX2 does not pay: the Basis transcoder alone is larger than one JPEG, though it would cut GPU memory to about 2 MB. Revisit only if memory becomes a problem; phones do not load the desk.

**Grain per part** (`grainUV`): UVs come from each part's position in desk space, not its own box, so neighbouring parts continue one figure. Top: along its width. Drawer fronts: vertical and continuous across the three fronts of a pedestal, as in the reference (cut from one sheet). Modesty panel and legs: vertical. Case sides, drawer sides and stretchers: front to back. Faces that cut across a part's grain are end grain and take the generated end-grain material; from the frontal camera they show only on a slid-out drawer and the stretcher ends. One tile covers 1.2 m along the grain and 0.6 m across.

**Treatments** (`wood/treatments.png`): toon (a five-texel `NearestFilter` ramp of 50, 50, 120, 175, 255 under a frontal key light at (0, 2.5, 1.3), ambient 0.95, directional 2.3), soft (`MeshLambertMaterial`, ambient 1.15, directional 2.1) and flat (the texture unlit). All three keep the ink hull. On a box-built desk under one directional light toon and soft are nearly identical, because a flat face takes one value either way; they differ only on the rounded edges and inside the pulls. Flat loses the planes: top and front become one tone and the desk reads as a cut-out. **Recommended: toon with the four-band ramp.** The shared three-band ramp put the top and the front in one band under a frontal light, so this ramp has one band per plane (underside, side, front, top). It keeps the house rule (toon, hard bands, no interpolation), and the wood reads as drawn wood, not a photograph: grain under flat bands and an ink line.

**Walnut on Ink was tested and dropped** (`wood/species-ink.png`): a dark walnut desk on the near-black Ink wall and floor loses its silhouette (the ink hull is black on black) and the room goes muddy. Birch reads clearly and its cool cream sits with the paper sheets; pine is warmer and pinker and fights `paper`. Birch on Ink.

**Walnut on Ink after all (T222).** The user preferred the walnut desk in both themes, so birch and its texture are retired. Ink keeps the walnut readable with its own wood ramp, 80, 80, 160, 210, 255 against Paper's 50, 50, 120, 175, 255 (`WOOD_BANDS` in `wood.ts`): the shaded planes are lifted, so the underside, the drawer fronts and the legs stay apart from the near-black wall and the grey floor, and the top is still the brightest plane. The silhouette comes from the fill against the room, as birch's did; the hull stays ink.

**Light and shadow.** The key light is straight in front and high (elevation about 62 degrees), so the scene is symmetrical and the overhang's shadow falls only on the gap and the case's top board. The room's cast is `--cast` at 0.45 of the token's opacity (`FLOOR_CAST`): at full strength the desk's shadow on Paper was a navy slab heavier than the desk itself. It is still one hard `BasicShadowMap` shadow, no blur. The map covers 2.2 m with 2048 texels (about 1 mm per texel), `shadow-normalBias` 0.002 (in metres; T214's 0.02 was in its 0.124 m units). The wall is `--card` (a new `room` palette entry), the floor `--muted`, with a skirting board ruled in `--border` (it does not receive shadows itself, or a toon band would turn the cast khaki across it; a shadow catcher on its face keeps the cast one colour over wall, skirting and floor). The canvas is `flat` (no tone mapping) so the wall matches the page exactly.

## Drawing board (phones)

`drawing-board.tsx` at 390 x 844 (`board/`): a frontal easel in the same room, under the same camera rig (pitch 6 degrees, 40 mm lens, framing the whole easel at 0.92), in the theme's wood. Two raked front legs and a rear prop, a cross rail, a ledge with a lip, and an 860 x 1060 mm board with a wooden frame and a `paper-shade` face. Six T214 sheets are pinned to it as cards (360 x 270 mm, two columns by three rows, each a hair off square), each with a red turned drawing pin at its top right corner (at the top centre the pins covered the titles).

- Pick: tap a card. It unpins and flies to 0.7 m in front of the camera, square to it, 0.9 of the canvas width (351 px at 390), lifted 7 % above centre to clear the controls, in 260 ms ease-out cubic after a 60 ms lead; a 4 px hard cast in `--cast` sits behind it. Its title is about 28 px and every preview reads (`board/board-<theme>-held.png`).
- Browse: Previous and Next (44 px targets), a sideways swipe of more than 40 px, or the arrow keys put the held card back in its slot and take the next; Put back, Escape or a tap off the cards returns it. Eight-frame strips at 40 ms steps of the page clock: `board/strip-pick-<theme>.png`, `board/strip-next-<theme>.png`.
- **Composition for T218:** keep the whole easel in frame (it makes the phone view a place, not a list); two columns of cards and at most three rows per board, so a pinned card is about 130 px wide and its title legible; more puzzles than that means a second board or a group switcher, not smaller cards. No drawers and no other props.

## What to reuse, and risks left

- **T215 reuses** `desk-model.tsx` (move it to `src/components/three/`), `frontal.tsx` (`fit` and the rig), `wood.ts`, `Room`, `KeyLight` and `Scaled`. T214's pile and hand must move from the orthographic camera to this perspective rig: place the held hand at a fixed distance in front of the camera and size it from the field of view, as `heldPose` in `drawing-board.tsx` does.
- **Hit areas.** A 215 px sheet at 1280 is far over 44 px; at 640 it would be about 105 px.
- **The ink hull on Ink** vanishes against the dark room; the wood reads by its fill (birch then, walnut on the lifted Ink ramp from T222). T215 should check pile silhouettes on Ink.
- **Previews at desk size** are still a title over a grey grid for chess, gears and sudoku at 215 px (T214's open question).
- **Phone cost** of the board was not measured on a device; it draws only while a card moves. Each card texture is 1024 x 768 (4 MB with mipmaps), so six cards are 24 MB: T218 should draw pinned cards at 512 x 384 and redraw only the held card large.
- **The demand frame loop.** A part that eases with `useFrame`'s `delta` must clamp it (`MAX_STEP` in `desk-model.tsx`): the first frame after a rest reports the whole rest as its delta, and the drawer snapped open instead of sliding. It must also call `invalidate()` when its target changes; nothing else draws a frame. Geometry memos are keyed on numbers, not on inline `[x, y, z]` arrays, and disposed: keyed on the arrays, every drawer toggle rebuilt and leaked the whole desk (about 150 GPU buffers a toggle, measured).
- **Art notes for T215** (review): on Ink the room's cast is lighter than the `--muted` floor, as the rule says, but under a whole desk it reads as a pool of light, not a shadow, so decide whether the room wants a dark cast on Ink; the props cast almost nothing on the top under the high frontal light, so piles and pieces sit less firmly than on T214's mat; a hairline of floor shows between a foot and its own cast (shadow bias).
- **Not modelled:** the reference's chamfered case edges are 3 mm rounds here, and the drawers have no runners or dovetails (none visible from the camera). The props' shadows on the top are small under the high frontal light; T215 judges the dressing.


# Drawers (T219)

The Desk's drawers open, and some are locked. Code: `desk-canvas.tsx` (shots, `DrawerContents`, `SlidingPad`, `Anchors`), `desk-model.tsx` (`DrawerDressing`: lock, key, rattle, press, contents), `desk-props.tsx` (`CaseFolder`, `FoundNote`), `sheet-art.ts` (`drawFolder`, `drawNote`), `drawer-list.tsx` (the list and the report dialog), `model.ts` (`drawersReducer`). Stills and strips are in `.verification/T219/` (not committed).

- **Three shots, pitch only.** The desk top (40 degrees, T215), the drawer view (8 degrees, T217's `BOXES.drawers` at margin 0.9) and an open drawer (36 degrees, framing both pedestals from the desk's front edge to the slid-out drawer at margin 0.94). The camera stays on the centre line, so the open drawer is a third of the frame wide at any aspect; framing one pedestal would need a sideways move, which the house rule forbids on the desk (the easel chest's close-ups are its one exception, T247). Every move is the rig's 700 ms ease; a drawer slides in about 200 ms at the same time.
- **Contents lie on the drawer floor** and slide with it: case files under loose cards, each offset 4 mm across and 26 mm back so every one shows an edge to press. A loose card is its puzzle's sheet at desk size, rasterised from a `PuzzleThumbnail` rendered hidden beside the hero; a case file is a manila folder (back board with an index tab, the report's papers showing down the right edge, a front cover) printed with a typed label and a red CLOSED stamp. Unlocked drawers keep their contents drawn when shut, so nothing pops out of a closing drawer.
- **Locks are seen.** A locked top drawer shows its escutcheon with an empty keyhole (T227 dropped T219's LOCKED luggage tag: no key reads as locked); once open, the key is left in the lock (see "Desk polish (T227)"). A press on a locked drawer rattles it 6 mm three times over 400 ms and the caption gives the content's hint or what opens it.
- **The find under the pad.** A folded note lies under the calendar pad with its corners showing; pressing the pad slides it 130 mm aside (it does not lift: a pad hanging in the air read as a glitch) and the note can be pressed.
- **Anchors at rest.** `data-anchors` now carries the Casebook, the pad, each drawer front and whatever is open, and is published only after the demand loop has drawn nothing for 250 ms, and cleared when the view changes: under load, frames during a move can be more than 120 ms apart, and a debounce on changes alone published positions the camera was still passing through.
- **Not done:** the drawers have no runners and no interiors beyond the box; empty drawers are empty. Reduced motion, phones and no-WebGL keep the shelves, which carry the same drawer list.


# Desk polish (T227)

The user looked at the Desk after T226 and found the key wrong, the LOCKED tag redundant and the drawers below the fold. Code: `desk-model.tsx` (`Key`, the escutcheon), `desk-props.tsx` (`Nameplate`), `sheet-art.ts` (`drawNameplate`), `nameplate.ts` (`plateLayout`), `desk.tsx` (`DeskTitle`), `desk-hero.tsx`. Stills and close-ups in both themes, Chrome and Firefox, at 1x and 2x, are in `.verification/T227/shots/` (not committed), listed in the ticket report.

- **The key** is modelled in nickel (`--color-paper-shade` on the turned-piece ramp, hulled): a 4.8 mm pipe out 7.5 mm from the keyhole's round, a 7.2 mm shoulder, and a flat 21.5 x 18 mm oval bow, 2.2 mm thick with 0.4 mm bevels, pierced through its centre by a 9.2 mm ring hole, with a stamped line inside its edge. With a small hole the bow read as a button or washer from the desk camera; the open ring is what reads as a key at that size (T227 review). The bit is inside the lock. The bow is turned a quarter from the slot and lies level: from the 40 and 36 degree shots its face and hole read as a key; from the 8 degree drawer shot it is nearly edge-on, a bar across the plate above its shadow, as a key in a lock looks from in front. T219's key stood its ring upright above the keyhole, face-on, which no key does.
- **Its shadow is drawn, not mapped.** The key light's 2048 map is about 1 mm a texel, stretched 2.3 times on the vertical drawer front at the light's 62 degree elevation, so the map broke the key's shadow into blocks. `keyShadowGeometry` projects the bow's outline and the pipe and shoulder (as capsules) down the light's slope (`KEY_LIGHT` in `room.tsx`) onto the plate's plane, in ink at 0.42, depth-tested strictly so overlapping parts darken once. It stays on the drawer front.
- **The escutcheon** is the same 15 x 26 mm stadium plate, now an `Inked` solid with a hull so it holds its edge on the walnut. A locked drawer shows it with the keyhole empty.
- **The nameplate** is a walnut wedge 320 mm wide, 70 mm deep and 60 mm tall, its face raked about 30 degrees back from vertical so the 40 degree camera sees the plate nearly square while the wedge's flat top and end grain still read. A 298 x 52 mm nickel plate is set on the face (sized up in review so a 40-character name reads at 1280 x 800 at 1x). Its texture (6 px a millimetre) is engraved in the display face, tracked 0.08 em, up to 24 mm, inside an engraved rule, with a slotted screw at each end. `plateLayout` keeps a name on one line down to 14 mm, then breaks it over two lines at the word break that lets them be largest, and shrinks a name with no break; nothing is cut. It stands on the centre line at the back of the top, 8 mm in from the back edge, behind the piles, where it hides nothing; its foot is 20 mm behind the back row of piles (moved back in review: with three or four piles the plate sat on the back row).
- **The heading is over the scene.** The banner (`Credit`, YOUR DESK over the name) is gone. `DeskTitle` is the page's one `h1`, YOUR DESK, centred over the top of the hero where the scene shows (`scene:` variant), with the name visually hidden; elsewhere it sits above the page with the name under it. The desk shot frames 170 mm of wall above the top (`HEADROOM`) so the nameplate and the heading clear each other. The open-drawer shot frames 180 mm above the top's front edge (`OPEN_HEADROOM`) so its top edge clears the nameplate rather than slicing through the name.
- **The hero fits under the header.** It starts at the header's bottom edge (the frame's top padding is pulled back where the scene shows) and is `clamp(22rem, 62.5vw, 100svh - var(--site-header))` tall; the header measured 66 px at every width, 70 px on a coarse pointer. `desk-layout.spec.ts` checks it from 1280 x 800 to 2560 x 1440 without WebGL (it holds the scene's chunk back), so it runs in CI.
- **Without JavaScript** the Desk is still the streamed page's noscript note (T215): the heading and the name are in the HTML but in the unrevealed stream, so neither shows.


# Christmas on the Desk (T233)

User question (2026-12-03): how do the Christmas puzzles (the Snowed-In Case trail, SPEC section 5.3) fit into the Desk, and can the Desk take on a Christmas look in season? Prototype: `/dev/kitchen-sink`, "Three.js set pieces", `christmas-desk` (`christmas-desk.tsx`, `christmas-props.tsx`), with a view (desk or easel), the trail's state (none, teaser, open, part, closed) and the season (on or off). "Stage" fills the viewport. The stills below are a selection; the full set (both sizes, both themes, every state, in and out of season) is in `.verification/T233/`, made by `.verification/T233/stills.mjs` (not committed).

## Recommendation

1. **The trail is one object: the case's own file.** A manila wallet, a little larger than the drawer case files, tied once front to back with red cord (over the bare manila right of the label, the bow halfway down, so the cord never sits on the label's border and reads as cord), lying on the desk's front right corner. On the easel it stands on the floor between the front legs, leaning on the cross rail, cover out. Its cover is a typed hotel label: HOLLIN MOOR HOTEL · ROOM 12 over THE SNOWED-IN CASE, seven ruled boxes (one per step: a ruled diagonal for a step not out yet, empty for one out and unsolved, a red tick for one solved) and one line of state. The papers inside thicken by a sheet per solved step. Pressing it, or its link in the hero's list, opens `/snowed-in`, which is already the case file (T185); the Desk does not repeat the steps or the facts.
2. **A Christmas dressing of two things, in the house's own materials:** a sprig of holly by the nameplate, its leaves cut in ink with a paper-shade edge and midrib and its berries the one red, and two parcels under the desk wrapped in a newspaper's crossword page (grid, clue numbers, clue columns) and tied with red cord, one tagged JOHN. On the easel the sprig is pinned at the board's top right corner and the parcels stand in front of the left leg's foot. Nothing else.
3. **Ship the dressing first and alone** (T238, by 10 December), then the trail's file (T239, by 15 December). Each is small, each is gated by dates in config, and neither touches the trail's puzzles, dates or rules.

| | Paper | Ink |
|---|---|---|
| Desk, 1440 x 900, in season, trail part solved | ![](christmas-desk/desk-1440-paper-part-season-on.jpg) | ![](christmas-desk/desk-1440-ink-part-season-on.jpg) |
| Desk, out of season, no trail (today's Desk) | ![](christmas-desk/desk-1440-paper-none-season-off.jpg) | ![](christmas-desk/desk-1440-ink-none-season-off.jpg) |
| Desk, out of season, trail on (7 to 9 January) | ![](christmas-desk/desk-1440-paper-part-season-off.jpg) | ![](christmas-desk/desk-1440-ink-part-season-off.jpg) |
| Easel, 390 x 844, in season, trail part solved | ![](christmas-desk/easel-390-paper-part-season-on.jpg) | ![](christmas-desk/easel-390-ink-part-season-on.jpg) |
| Easel, out of season, no trail | ![](christmas-desk/easel-390-paper-none-season-off.jpg) | ![](christmas-desk/easel-390-ink-none-season-off.jpg) |
| Easel, out of season, trail on | ![](christmas-desk/easel-390-paper-part-season-off.jpg) | ![](christmas-desk/easel-390-ink-part-season-off.jpg) |

The file in its four states, left to right: teaser, open, part solved, closed.

![The file's four states on the desk, Paper](christmas-desk/desk-file-states-paper.jpg)
![The file's four states on the desk, Ink](christmas-desk/desk-file-states-ink.jpg)
![The file's four states on the easel, Paper](christmas-desk/easel-file-states-paper.jpg)
![The file's four states on the easel, Ink](christmas-desk/easel-file-states-ink.jpg)

## The trail's place, state by state

The file shows while the trail's card does (SPEC section 5.3: from the teaser's date, `isTrailTeaserOpen`, until 14 days after the air date, `isTrailCardOver`), so on production it arrives on 5 December and goes on 9 January 2027. It reads only what the card and the landing already read: `getTrailSteps` (released or not, by `published_at`) and, for the signed-in player, which of the seven puzzle ids they have solved (`getSolvedPuzzleIds`, as the Desk's piles do). The Desk payload gains `trail: { released: number; solved: number; closed: boolean } | null`: two counts and a flag. No titles, no slugs of unreleased steps, no facts, no eliminations, and never `CASE_CLOSED` or the summing-up, which stay server-only; "closed" means only "the account has solved step 7".

| State | When | Cover | Cord |
|---|---|---|---|
| Teaser | 5 to 19 December: no step released | Seven ruled-out boxes, FIRST CLUE 20 DECEMBER (from `stepReleaseDate(1)`, never the air date) | Tied |
| Steps out, unsolved | From 20 December, nothing solved | Released boxes empty, the rest ruled out; 3 OF 7 CLUES ARE IN | Tied |
| Part solved | A step solved, step 7 not | Red ticks for the solved steps; 3 OF 7 SOLVED | Tied |
| Closed | Step 7 solved (the accusation held) | Seven ticks and a red CLOSED stamp in place of the line | Off: the file is open on the desk, done with |

- **Desk.** The file takes the front right corner (x 0.525, z 0.155 from the top's centre), the one place a 320 x 240 mm object fits without covering a pile, a tab, the tray or the pad. While it is there the pencil lies at the desk's front edge below it and the pawn and bishop stand back between the nameplate and the tray; outside the trail's window they return to T227's places. The piles' block ends at x 0.32 and the file starts at 0.365; the drawers are below the top.
- **Easel (T218 today, T231 next).** The board holds six cards and nothing else, so the file stands on the floor between the front legs, leaning back on the cross rail, cover square to the camera: about 120 px wide at 390, its title about 13 px and legible. T231 put the nameplate on a name board under the ledge; the file is below it and the two do not meet. T231 frames the whole easel, so the floor between the legs stays in shot. A tap opens `/snowed-in`. It is not a seventh card and not a group toggle: a group would need the steps as cards, which brings the unreleased-step question to the board for no gain over the landing.
- **Shelves, reduced motion, no WebGL.** No new fallback. The Desk's shelves page already carries the trail's card (T186) with the same count; that is the trail's place there. The file's link sits in the hero's link list (like the Casebook's), so a keyboard user gets "The Snowed-In Case, 3 of 7 solved" wherever the hero shows.

Not recommended:

- **The released steps as a pile of their own** beside Continue and Today. A fifth pile breaks the 2 x 2 block (`SLOTS` stops at four) and spreads the composition at 1024; a released step already shows on Today or Continue when it is the day's or started; and a pile cannot show an unreleased step without leaking its title or drawing blanks. The file's boxes say the same in less space.
- **A sealed envelope or a hotel telegram before 20 December.** A second object for two weeks and a swap of models on the 20th. The teaser cover (ruled-out boxes, the start date, the cord tied) does the job, and the object stays put, so the desk does not change shape the morning the trail opens.
- **Picking the file up into a hand of step sheets.** Possible later (T215's hand with another source), but it would rebuild the landing in 3D two weeks before the trail opens. The landing is the case file; the Desk points at it.

## The dressing

**Window.** `CHRISTMAS = { from: "12-01", to: "01-06" }` in `src/config/season.ts`, inclusive, by London's date: 1 December to Twelfth Night. `isChristmas(today)` wraps the year. Previews and development take an override, `DESK_SEASON` (`christmas` or `none`, validated in `src/env.ts` like `TRAIL_AIR_DATE`), so a preview can show it in July; production never sets it. The Desk renders per request behind the session's `<Suspense>`, so the date is read there and passed to the hero as `season: "christmas" | null`; it adds no cache variant to a shared read.

**What is in it, and why only that.** The test is Ludwig's room in December, drawn by the title sequence's hand: ink, paper, the one red, the walnut. Each piece is something a man who sets crosswords would have on or under his desk in December.

| Piece | Model | Where | Why it passes |
|---|---|---|---|
| Holly | Three leaves fanned from one node, each an elliptical blade with concave scallops between four spines a side (100 mm at the desk's scale), lifted at the tip and turned on its midrib so each takes a different band; filled in ink with a hairline edge and a midrib in `paper-shade`; three turned berries in `ludwig-red` with the 2 px hull, apart enough to read as three | On the top, left of the nameplate, behind the Continue pile | An engraver's holly, not a painted one: no green anywhere. The berries are the only new red |
| Parcels | Two rounded boxes (260 x 110 x 190 and 150 x 80 x 120 mm) wrapped in a newspaper's crossword page (a blocked 15 x 15 grid with clue numbers, no light shorter than three, and the clues set in columns beside and below it; 12 mm cells, laid on with box-projected UVs so every face has square cells), hulled, tied with red cord and a bow; a paper tag on the lower one | On the floor in the kneehole, between the legs | Wrapping cut from a crossword is the house's own motif and the room's one joke. The floor under the desk is empty and holds nothing pressable |

Rejected: snow at a window (the room has no window, and the frame shows only 170 mm of wall, where the page's heading sits); a tree or a wreath (the only green would be off-token, and ink-black foliage at that size reads as a hole); a paper chain (it crosses the heading's band at the top of the frame); tinsel, baubles, snow, glitter and lights (clip art, and lights would glow). Nothing moves: the dressing is static geometry drawn with the rest, so the frame loop is unchanged.

**Nothing hides a pile, a drawer or a button.** The holly lies in the strip between the back row of piles and the wall. The parcels are below the top, between the pedestals and under no drawer, and in the drawer views (8 and 36 degrees) they are below the frame. The easel's parcels stand in front of the left leg's foot, below the board and clear of the file.

**As built (T238).** The dressing shipped as above, with three changes from the prototype, each from a render at 1440 x 900, 1024 x 768 and 390 x 844 in both themes. The desk's sprig is larger (110 mm leaves) and its leaves are fanned along the strip (one towards the nameplate, one back-left, the small one forward-left), so every leaf lies on the walnut and none reaches the back piles or stands against the wall; at 1024 it reads as three leaves and three berries, not a blot. On the board the sprig hugs the frame's corner, two leaves along the top and the side and the small one out past the corner, so no leaf reaches a card. The easel's parcels stand at the foot inside the left leg, 300 mm behind the leg's foot rather than in front of it: in front, the group toggles cover the floor and with it the parcels. The bow is two raised loops and two tails merged with the cord into one mesh (one draw call per tie, `Tied` in `src/components/three/tied.tsx`), and the tag hangs on the lower parcel's front face under the cord, with the player's first name. The upper parcel sits at the lower's back right corner, turned and kept 10 mm inside its top so no corner hangs over the edge, and the lower's bow sits forward left, clear of it; the pair stands 100 mm into the kneehole so it clears the frame's foot in the drawer view and the modesty panel in the desk view. Out of season the scene is pixel-identical to the one before the dressing.

**As built (T239).** The file shipped as recommended, with four changes from the prototype, each from renders at 1440 x 900, 1024 x 768 and 390 x 844 in both themes and every state:

- **It wears the page's file.** `/snowed-in` became a case file in T242 (a grey board, not manila: the palette has no manila and the Desk's drawer files are grey too), so the Desk's file is that file in miniature: the same grey board with two spine rules, the label in the same words (Hollin Moor Hotel · Room 12, The Snowed-In Case), and the same double-ruled CLOSED stamp. The title is set on three lines, as the page sets it, which lets it be half as large again as the prototype's two; the over-line is in the display face, and the page's light "Case file" kicker is left off, since at 1024 it read as a grey smear.
- **The cord has an edge.** At 1.4 mm with no outline the prototype's cord read as a red line at 1024. `Tied` takes a radius and an ink edge in pixels (a back-faced copy grown by that much), and the file's cord is 2.2 mm with a 1 px edge: a laid cord, as the page draws it. T238's parcels keep their cord unchanged.
- **At the easel it leans on the rear leg.** Standing between the front legs it could not lean on the cross rail (the file is 240 mm, the rail was at 300), and behind the rail the rail crossed its title. It now stands between the legs against the rear leg, and the cross rail is raised to 450 mm, so from the camera the rail passes over both the file and T238's parcels. Further forward, the group toggles over the hero's foot would cover the cover's state line.
- **No holly on it.** A sprig under the bow, as on the page, was tried and read at desk size as a black blot under the bow; the Desk already has its sprig by the nameplate in season.

Screenshots of every state are in `.verification/T239/` (not committed); the ticket's report lists them.

## Budget

Measured in the prototype (`gl.info` of the last frame, shadow pass included; `.verification/T233/budget.txt`):

| | Desk triangles | Desk draw calls | Easel triangles | Easel draw calls |
|---|---|---|---|---|
| Today | 117,150 | 508 | 18,012 | 90 |
| + trail file | +1,742 | +20 | +1,742 | +20 |
| + dressing | +7,436 | +50 | +7,436 | +50 |

- **Textures** are drawn at load like every sheet, so nothing more goes over the wire: the cover at 640 x 480 (1.6 MB on the GPU with mipmaps), the wrapping at 1024 x 1024 (5.6 MB), the tag at 160 x 96. The wrapping is drawn only in season.
- **Code:** both pieces' models and art are 9.6 KB minified, 4.2 KB gzipped (esbuild, `three` and React external): under 2 % of the scene's 240 KB chunk.
- **One chunk, not two.** A chunk fetched only in season would save 4.2 KB for eleven months, at the cost of a second request after the scene's own and the dressing popping in after the first frame. Keep it in the desk and board chunks, unmounted out of season.

## Date plan

| Date | What |
|---|---|
| 3 December | This spike; T238 and T239 filed |
| 5 December | Teaser public on production (unchanged) |
| by 10 December | **T238 (the dressing)** merged; it shows at once, the window having opened on 1 December |
| by 15 December | **T239 (the trail's file)** merged; teaser state until the 19th |
| 20 to 26 December | The file's boxes open one a day |
| 6 January | The dressing goes (Twelfth Night) |
| 9 January | The file goes with the card |

If T239 slips past 15 December, the trail is still on the Desk as its card, so shipping the dressing alone loses nothing. T231 (the easel's framing) and T232 may land in between: T238 and T239 place their easel pieces from `EASEL`'s constants and are checked against whichever easel is on `main`.

**Other Christmas puzzles.** The trail is the season's only planned content. A seasonal daily (a Christmas crossword or word search, say) was not asked for and is not filed: a question for the user.


# The Casebook (T235)

User request (2026-12-03): the Casebook gets the Desk's treatment. Pressing the book on the desk picks it up and opens it, and `/casebook` is then that book in three.js, each page one of the things the Casebook shows (T234: streaks and totals, the charts, per category, the solved list). Prototype: `/dev/kitchen-sink`, "Three.js set pieces", `casebook-book` (`casebook-spike.tsx` the controller, `casebook-book.tsx` the model and the leaf, `casebook-pages.tsx` the pages, `paint-page.ts` the painter, `casebook-fixture.ts` a fixed value of `getCasebook`'s shape; no session, no data layer). View `auto` follows the stage's aspect like T231: the desk mock when wider than tall, the easel when taller. "Scrub" freezes the pick-up for stills; "Direct visit" opens the book as a reload of `/casebook` would. `e2e/casebook-spike.spec.ts` drives it (`@visual`, never in CI). Raw stills, contact sheets and the scripts that made them are in `.verification/T235/` (not committed).

## Recommendation

1. **Hand-off: animate on the Desk, hand over the last frame, navigate** (overturned by the user in T248: one continuous canvas, see "User sign-off (T248)" below). The book lifts, comes to the camera and opens in the Desk's own canvas; its last frame and the desk behind it are handed to `/casebook`, whose own canvas draws the book from the identical pose and takes over when its first frame is ready. Measured in the prototype: the new canvas's first frame differs from the Desk's last by **0.00 mean, 0.00 % of pixels** at 1440 x 900 and 390 x 844 in both themes. A persistent canvas in a shared layout is not recommended (below).
2. **Pages: real DOM laid over the spread, drawn into textures only while a leaf moves.** At rest each visible page is the page's own HTML, placed on the paper with a CSS `matrix3d` (the homography from the page's box to the four projected corners of its flat area). Text is text, the D3 charts are the real SVG components, sharp at any size. When a turn starts, the four pages involved are drawn as textures from that same DOM, the DOM hides in the same commit, the leaf turns, and the arriving pages' DOM shows again as the textures go.
3. **The turn: a leaf that bends, not a hinge.** Each row of the leaf is integrated along its arc length from the spine, so the paper never stretches or tears: its angle is the turn, the two pages' gutter curves blended by the turn, and a bend greatest mid-turn that leans from tail to head with the corner a finger lifts. Pointer drag, touch swipe, tap on a page's outer half and the arrow keys all drive the same progress; a drag released before 40 % falls back.
4. **Portrait: one page at a time, the book slides.** Where the easel shows, the camera frames one page; going from a recto to the next verso turns the leaf while the book slides by a page, going from a verso to its recto only slides it. The camera never moves sideways (house rule); the book does, as a hand would move it.

| | Paper | Ink |
|---|---|---|
| Closed, on the desk, 1440 x 900 | ![](casebook-3d/closed-on-desk-1440-paper.jpg) | ![](casebook-3d/closed-on-desk-1440-ink.jpg) |
| Closed, held to the camera, 1440 x 900 | ![](casebook-3d/closed-held-1440-paper.jpg) | ![](casebook-3d/closed-held-1440-ink.jpg) |
| Opening, 1440 x 900 | ![](casebook-3d/opening-1440-paper.jpg) | ![](casebook-3d/opening-1440-ink.jpg) |
| Open, 1440 x 900 | ![](casebook-3d/open-1440-paper.jpg) | ![](casebook-3d/open-1440-ink.jpg) |
| Turning, 1440 x 900 | ![](casebook-3d/turning-1440-paper.jpg) | ![](casebook-3d/turning-1440-ink.jpg) |
| Closed, at the easel's foot, 390 x 844 | ![](casebook-3d/closed-at-easel-390-paper.jpg) | ![](casebook-3d/closed-at-easel-390-ink.jpg) |
| Closed, held, 390 x 844 | ![](casebook-3d/closed-held-390-paper.jpg) | ![](casebook-3d/closed-held-390-ink.jpg) |
| Opening, 390 x 844 | ![](casebook-3d/opening-390-paper.jpg) | ![](casebook-3d/opening-390-ink.jpg) |
| Open, 390 x 844 | ![](casebook-3d/open-390-paper.jpg) | ![](casebook-3d/open-390-ink.jpg) |
| Turning, 390 x 844 | ![](casebook-3d/turning-390-paper.jpg) | ![](casebook-3d/turning-390-ink.jpg) |

## User sign-off (T248)

The user reviewed the preview on 2026-12-04. **Hand-off: B, one continuous canvas**, not the recommended A: "one continuous canvas would be best (so the casebook tab simply opens the desk with casebook open basically)". `/casebook` is the Desk's scene with the book already picked up and open, and going from the Desk to the Casebook is that same canvas animating; a direct visit shows the desk with the book already open, with no animation. The build shares one layout between the Desk and `/casebook` (a nested route group), so the canvas is never torn down between them (T249). **Pages: real DOM laid over the spread**, as recommended, but with a bug to fix first: in Firefox (not Chrome), after a turn settles, both pages lose their text and graphics, leaving the rule lines, a red underline and fragments of glyphs, while a browser screenshot shows everything present. The user: "keep as real text overlaid is the preferred option but it needs to ensure that it is on top and visible to avoid the bug" (T249 reproduces, fixes and proves it from the screen, not a DOM capture). **The look** (cover, label, red, the step at the gutter) and **the portrait slide** are approved as they are. **The easel: yes**, the book stands on the floor beside the plan chest (the user confirmed T247's plan chest the same day), on the side the Christmas parcels do not take; where the parcels go is still the user's call (T247). The last-frame hand-off below is kept as the spike's record; with one canvas it is not built.

## Build (T249): the stage and the Firefox cause

**The stage, decided and proved.** A nested route group gives the Desk and the Casebook one layout, `src/app/(marketing)/(desk)/layout.tsx`, over `desk/` and `casebook/`; the URLs and the proxy are unchanged. The layout renders the Desk's hero (the canvas) and the Casebook's printed pages, each read in its own `Suspense`, and a client provider reads the pathname: on `/casebook` the scene holds the book open. AC0's spec (`e2e/casebook-stage.spec.ts`) stamps the canvas, counts the WebGL contexts made on canvases in the document and listens for `webglcontextlost`: across `/` (the proxy's rewrite to `/desk`) to `/casebook` by the header, back, forward, the wordmark home, the hero's Casebook link and back, a hard load of `/desk` then the header's link, the same `<canvas>` and one context, none lost, on `next dev` and on a production build, at 1280 x 720 and on the phone profile. Leaving the group for `/puzzles` (the header's Collection) and coming back by back leaves one live context, and in both builds it is the same canvas: Activity hid the stage and kept it.

**The Firefox bug: its cause.** Reproduced on the prototype in the installed Firefox (161, driven over WebDriver BiDi, `channel: "moz-firefox"`), with the screen captured by the OS window capture (`screencapture -l`, the window floated out of the tiling window manager and sized as a popup, so the viewport is exactly 1440 x 900): the pages' text and SVG are drawn in torn bands (WFFK BY WFFK for WEEK BY WEEK, the top half of CASEBOOK, the body copy as fragments) while every box and border (the rule lines, the dotted contents leaders, the red rule, the fastest-solve frame) is whole, and Playwright's `page.screenshot` of the same moment shows the page complete. It is there **before any turn and before the painter has run** (captured on the frame the pages are first placed, 300 ms after, and again after the paint and after a turn), so neither the painter's transform read (`paint-page.ts` taking the page's transform off and back) nor the texture-to-DOM swap nor a fractional opacity is the cause, and moving the layer (`z-index`, `isolation`), `will-change: transform`, `backface-visibility`, `overflow` on the page, `translateZ(0)`, `preserve-3d` and an opacity of 0.99 all left it torn. It is Firefox's WebRender drawing text and images under a projective transform (a `matrix3d` whose perspective terms are not zero, which the homography always has here): it rasterises glyphs in screen space under the perspective and drops parts of them, where it draws rectangles directly. **The fix:** a no-op `filter` (`contrast(1.0001)`) on each page's wrapper. A filter makes WebRender render the page into an offscreen surface in the page's own flat space first and then warp that surface by the `matrix3d`, so the text is rasterised flat, like any text, and only the finished picture is projected. Measured from the screen in Firefox after one, two and three turns, at 1440 x 900 and 390 x 844, in Paper and Ink: the share of ink pixels in each visible page's region on screen is 0.95 to 1.07 of the DOM capture's (it was 0.71 to 0.86 torn, with the page's rules and borders still counting). Chrome and WebKit draw the same pages whole with or without the filter.

**The hidden book: a React bug, fixed by upgrading `next`.** Leaving `/` for `/casebook` before the Desk page had hydrated left the open book blank (`display: none`, no Previous / Next, dead keys). Next hides the page it leaves with Activity. The Desk page's Activity was still dehydrated (its server HTML between `<!--&-->` and `<!--/&-->`), and the React canary bundled in `next` 16.3.7 hides a dehydrated Activity by walking its siblings to the first `<!--/$-->` at depth 0, counting only Suspense markers: it walks past `<!--/&-->` and sets `display: none` on everything after it in `main`, here the stage's Casebook pages, which stay hidden. React fixed this upstream in facebook/react#37814 ("Stop hiding siblings after a dehydrated Activity", 2026-10-12). `next` 16.5.1 bundles React 19.3.0-canary-89d7b2b4-20261123, which has the fix (16.3.8 and 16.4.6 do not), so T249 upgrades `next` to 16.5.1. Do not go back below 16.5.1 while the stage shares one layout.

## Build (T250): picking the book up

- **One book, one clock.** The book is always in the scene in shape (`scene-casebook.tsx`), shut at its rest on the Desk's URLs. The pathname drives one clock on the pick-up's timeline (T235's: lift 0 to 300 ms, travel 220 to 900, open 820 to 1520); leaving `/casebook` runs it backwards in 900 ms, and a URL change mid-motion only turns the clock round, so there is never a jump. A frame's step on the clock is capped at 50 ms, so a stalled frame (the route's commit) slows the motion rather than skipping it. The stage takes the Desk's links to `/casebook` (a capture listener on the document: the book, the hero's list, the header) and pushes `/casebook#<page>` with `scroll: false`, scrolling to the top first.
- **The easel's rest.** On the floor at the chest's right, leaning on the right front leg (foot 40 mm out from the leg's face, top edge on it), the spine 12 mm past the drawer fronts so an open drawer clears it, turned 10 degrees to the middle: square on it read as a red card on the floor; turned, its spine and boards give it a thickness. The side is one sign; the left was checked at 360, 390, 768 and 1024 wide (it fits, but it is the Christmas parcels' place).
- **The hand-off.** Things that popped at the DOM's takeover, each found in the screencast's frames: the leaf's warm-up drew bare (white) paper and its ink edge for a frame (now it is drawn writing no colour or depth); with the print hidden at rest, the blocks' creases showed through the clear DOM page (now the print shows bare paper in the painted pages' own colour); the DOM's quads were 0.2 mm under the print and a fraction of a pixel smaller (now on the print's surface). What is left is type: canvas-painted words against the browser's own. Measured as the frame above the book's buttons, mean channel difference at full resolution: 0.8 on the phone at the easel, 1.2 on the desk at 1440 x 900. Of the print sizes and filters tried (1:1 on screen, twice that, CSS size at the device ratio; mipmapped, linear, nearest; decoding sRGB after filtering; a hairline stroke on the words; antialiased DOM type) the CSS size at the device ratio without mipmaps differs least.
- **Scroll.** The router scrolls a page it shows again (the Desk, back from `/casebook`) to its first box if that box is below the fold, and a pending scroll from an earlier navigation waits until the page has a box (the Desk's shelves are hidden until the hero arrives). The Desk page now starts with an empty mark at the stage's top, so the page stays where the book is set down.
- **r3f and colour spaces.** r3f marks any texture set as a material's `map` prop as sRGB; a texture uploaded before that keeps its upload (found while trying to decode the print after filtering, not kept).

## The book

A quarto ledger, in metres (`BOOK` in `casebook-book.tsx`): 240 mm pages, 3 mm `blood` boards with 3 mm squares and 0.9 mm rounded corners, a 20 mm text block. Every part has the house line: the boards and the spine take the 2 px hull, the paper hairlines.

- **Boards** with a blind-ruled frame 9 mm in, a joint groove 4.5 mm from the spine, and the paper label: LUDWIG. over CASEBOOK over the owner's name and a red rule, inside a double rule (`drawCoverLabel`).
- **Spine**: a cloth strip whose arc is solved each frame for the cover's angle (`spinePoints`): a round back when shut, relaxing to a shallow hollow under the gutter when open, as a case binding's does. It runs 1.5 mm onto each board, so no gap shows at the joint. Its hull is rebuilt when the angle changes (170 vertices, cheap).
- **Text block**: each half extruded from its page profile, its spine side following the rounded back inside the spine while shut and straightening to the gutter as it opens; ruled leaf edges down the fore edge and along the tail. Opened near the front, the left block is 1.4 mm and the right 18.6 mm, so the spread steps down at the gutter as a ledger opened at its first pages does: the record fills the first leaves and the rest are blank.
- **Pages** curve down into the gutter over 22 mm (`rootAngle`, solved so the curve meets the block's height); the printed area is the flat part, so the gutter margin is blank paper and the DOM never has to bend.
- **Head and tail bands**: a striped `blood` and paper cord at each end of the gutter.
- **Pose**: held square to the camera and tilted back 16 degrees, so the tail edges of the blocks and boards show and the spread is a book, not a card. At 9 degrees (the first pass) it read as a flat print.

Art findings fixed in the spike, each from a still: the hull was 4x too heavy on the held book (the zoom was the desk's, not the book's distance; the book now publishes its own `Zoom`); the left block poked out past the round spine when shut (now a rounded back); a hairline of page showed at the joint (now the cloth overlaps); the pages were blank while the cover opened and the print popped in at the hand-off (the first spread is now painted before the press and drawn on the pages from the first frame of the opening); the chart's axis labels were 7 px on the page (set at 15 px on the page). From the review (T235's art review, on a GPU as well as SwiftShader): the printed surfaces kept the open book's gutter curve while shut and showed as a white hairline along the closed book's spine (each print now lies on its block's surface for the opening step, inside the rounded back); the head and tail bands' wraps were a third of a millimetre and ran along the cord, so they blurred into a pale smudge (16 wraps around the cord, 1.3 mm each); the ruled leaf edges every 1.6 mm packed into a solid black bar along the tail of the 18.6 mm block (every 4 mm now). The stills above were remade after those fixes in Chromium on a GPU (Metal): headless SwiftShader also draws a dotted red hairline on the verso about 12 mm from the gutter (the board's hinge edge), which a GPU does not.

## The hand-off

The user chose B (T248); this section is the spike's record of A. The Desk is `src/app/(marketing)/desk` and the Casebook `src/app/(app)/casebook`: they share **only the root layout**.

| | A. Animate on the Desk, hand over the frame, navigate (recommended) | B. One persistent canvas across both routes |
|---|---|---|
| How | The Desk's canvas lifts, brings to the camera and opens the book (1.5 s: lift 0 to 300 ms, travel 220 to 900, open 820 to 1520, each eased). On its last frame it renders twice more: the frame, and the frame without the book. Both go into module memory (they survive a client navigation), `router.push('/casebook#…', { transitionTypes: ['casebook'] })` runs, and `/casebook` shows the held frame over its stage while its own canvas starts, with the frame-without-the-book as the stage's backdrop. Its first frame poses the book identically (same camera, same light, same pose maths), then the held frame goes. | A client component in the root layout owns one `<Canvas>`, mounted on `/desk` and `/casebook` and positioned over each page's hero by its rect; the scene switches content on route change. |
| Measured | First frame of the new canvas against the Desk's last: 0.00 mean difference, 0.00 % of pixels at both sizes and themes (`compareFrames`). Gap from the Desk's last frame to the new canvas's first: about 1 s on the dev server with SwiftShader, covered by the held frame, so nothing is seen to cut | Not prototyped |
| Cost to every other page | None | The root layout gains a client component and a pathname check on every page; the Desk scene's data (piles, previews, drawers) would have to reach a layout through a store or portals instead of the Desk page's props; the canvas must follow the Desk hero's scroll and size, and the Desk hero is inside the page's `Suspense`. Every Desk interaction spec would move with it |
| Risk | The two scenes must draw the book identically; any lighting or zoom difference shows as a pop. The prototype found two (a shadow-only light and the hull's zoom) and fixed both; the build keeps the frame comparison as a test | One canvas surviving a cross-group route change is untested in Next 16 with Cache Components; a WebGL context lost there loses both scenes |

Why A: it costs no other page anything, keeps each route's scene its own lazy chunk, and the frame comparison proves the seam is invisible. The View Transition does the rest: with `transitionTypes: ['casebook']` (Next 16 `router.push`, `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`), the stage is a named `<ViewTransition>` on both pages (`casebook-stage`, `share="morph"`), so if the Desk was scrolled the stage morphs to where the Casebook's stage is. The guide's caveat applies: the morph pairs only if the destination renders in the same commit as the navigation, so the Casebook's stage and its held frame sit **outside** the page's session `Suspense` (they need no session); the pages' DOM streams in behind it. The site header and footer do not move. The existing bullet-hole transition is unaffected: it runs only on its own type.

- **Back.** From the Casebook, the book closes (the opening reversed, 900 ms) and the held frame and backdrop are handed back the same way; the Desk starts its scene with the book in the held, closed pose and sets it down. The browser's back button cannot be delayed, so on `popstate` the Desk shows the Casebook's last frame (kept in module memory on `pagehide` of the route) until its own first frame, then closes and sets the book down there.
- **Direct visit or reload.** No frame in memory: the Casebook's canvas draws the plain room (`Room`, no desk) behind the book already open at the page the URL names, with no animation. The prototype's "Direct visit" is this.
- **The DOM pages wait for the hand-off frame.** The new canvas draws the first spread's print as textures (the Desk's last frame has it) and the DOM pages are placed only on the frame after the one that matches the Desk's. The prototype first published the pages' positions straight away; whenever the first frame waited a frame for the outline's zoom, React had already placed the DOM and dropped the printed textures, and the frames differed by 5.2 (the text). The first spread is painted while the Desk is idle, before the book is pressable, so both canvases have it.
- **Capture only once the book is fully open.** The Desk captures its last frame on the first frame at which the opening's clock has run out, the hull's zoom has settled **and** the committed opening step is 1 (the book's `open` state, which React commits a frame after the motion asks for it). Capturing on the clock alone took the frame before the last step's geometry was committed and differed from the new canvas's first by 1.5.

## Pages

| | Rasterised DOM (as `rasterise.ts` for sheets) | Canvas drawing per page | Real DOM laid over the page (recommended, with textures in motion) |
|---|---|---|---|
| Sharp D3 charts | At the texture's resolution only; soft held close | Charts redrawn by hand: a second renderer for every chart | Yes: the real SVG |
| Selectable, in the accessibility tree | No: a second hidden copy needed | No | Yes |
| Interactive (chart tooltips, keyboard marks, links) | No | No | Yes: transformed DOM hit-tests correctly |
| Under a turning leaf | Yes | Yes | No: the DOM is above the canvas, so a page must be a texture while anything moves over it |

So both: DOM at rest, textures in motion, from the same DOM. `paintPage` walks the laid-out page (its transform taken off for the read): boxes, borders (dotted ones too) and each word at the box the browser gave it with the computed font, letter spacing and case, and each `<svg>` through `rasterise` with its fonts embedded. It is about 130 lines and paints what a printed page uses, not arbitrary HTML. Cost: **12 to 33 ms for all four pages** (median about 20 ms) on the development machine at 1.3x (1440) and 1.7x (390) the page's size; textures are painted when a spread settles and the chart's draw-in has finished (900 ms), never at the start of a turn. The pages are paper in both themes: the page pins the semantic tokens the shared charts read (`--foreground`, `--muted-foreground`, `--border`, `--card`) to Paper's inside itself.

- **Pages sit at their home quad all the time** and only their opacity changes. Moving a page off-screen and back made Chromium show it mid-relayout for about a second after a turn on the phone profile (the chart's labels drifted off their grid lines); with the page never moved, it does not happen.
- **A page longer than one spread** (the solved list as it grows) is paginated on the server: a page's CSS size is fixed (380 x 585 px, the printed area of a 240 mm page), its rows are one line each (titles clamped), so rows per page is a constant and the list flows over as many leaves as it needs. No client measurement, no layout shift.
- **The charts on a page** are the T234 components with their frame taken off; the build gives them a book layout (labels at 15 px, the activity heatmap on its own page) rather than shrinking the dashboard.

## Selectable text and assistive technology

T230's rule holds because the page is its HTML. Every page of the book is server-rendered as an `<article>` in reading order, with its own heading; the visible spread's pages are at full opacity, the rest at 0 and `pointer-events: none` but **in the accessibility tree** (not `display: none`, not `inert`), so a screen reader reads the whole Casebook in order and search sees it (the route is signed-in, so search is moot today). When focus or the virtual cursor enters a page not on the spread, the book turns to it (`focusin`), as the Desk's link list picks up its sheet. The spec selects a figure on the tiles page (`19`) through a DOM range. A mouse drag that starts on text selects it; a drag from a page's outer 14 % (or on touch, any horizontal swipe) turns the page.

## Where there is no desk

The easel (T231) has no Casebook today. The prototype stands the book on the floor at the easel's right foot, cover out, leaning back on the leg (`restPose`): about 70 px wide at 390 x 844, its label readable, a tap target well over 44 px. A tap lifts it to the camera and opens it exactly as on the desk, onto the recto (the cover swings out of frame and the first page is uncovered in place). Where the book stands meets T232. T232 recommends a plan chest between the easel's legs (T247: the ledge raised 180 mm, the pad on the chest's top at the front right, the Snowed-In Case's file behind it against the rear leg), and its T247 keeps the Casebook **off** the easel (T218's "no extras on phones"). So whether the book comes to the easel at all is the user's call in T248, with T247's answer in hand. If it does, it stands on the floor beside the chest, clear of the chest's drawers, the file and the parcels, placed from `EASEL`'s constants of whichever easel is on `main`; the hand-off needs only that rest pose. If it does not, the board hero keeps its link to `/casebook` and the book opens from there as on a direct visit.

**Reduced motion, no JavaScript, no WebGL:** today's 2D Casebook. It is the same server-rendered pages in normal flow (the `scene:` variant lays them out as a book only where the scene shows), so nothing new is drawn for the fallback. Under reduced motion with WebGL, the Casebook shows the 2D page too: a book that opens without moving is a picture of a book.

## Deep links

Each page has an id and a hash: `/casebook#tiles`, `#weekly`, `#categories`, and the build's `#charts`, `#activity`, `#recent`. Opening the book (from the Desk or a direct visit) goes to the spread holding that id; a settled turn replaces the hash (`history.replaceState`, so back still goes to the Desk). Without the scene the hash is an ordinary anchor into the 2D page. The prototype honours the hash on arrival (`/dev/kitchen-sink#weekly`).

## Budget

| | Measured |
|---|---|
| Code | Model 4.1 KB, painter 1.4 KB, controller 7.0 KB gzipped (esbuild, `three`, r3f and React external; the controller includes prototype-only scrubbing). The build adds about 12 KB to the scene chunk; `three` and r3f (about 240 KB, T162) are the Desk's chunk, cached when coming from the Desk and paid once on a direct visit |
| Casebook frame | 3,940 triangles, 42 draw calls at rest; 6,600 and 49 mid-turn, shadow pass included (`.verification/T235/budget.txt`). The Desk's own frame is 83,500 and 413 |
| Textures | Four page textures at the page's on-screen size times the device ratio, capped at 3x: 563 x 760 (1.7 MB with mipmaps) at 1440 x 900, 727 x 983 (2.9 MB) at 390 x 844 DPR 2. Only the two spreads either side of the current one are kept. Cover label 720 x 440 (1.3 MB). No textures over the wire |
| Frame cost of a turn | `mobile-perf` (390 x 844, touch, 4x CPU throttle, production build, SwiftShader), four turns, two runs (`.verification/T235/perf.txt`): **median 16.7 ms** in both; turns 2 to 4 drop at most one or two frames (worst 33 to 50 ms); the first turn has one long frame at its start, 133 and 233 ms (first use of the leaf's and the printed surfaces' material). Getting there: the leaf and printed surfaces stay mounted and only toggle `visible` with a one-texel map when empty (mounting them per turn cost 50 to 200 ms each turn), the page elements are memoised (a turn re-rendered the D3 chart), and each texture is uploaded when painted (`initTexture`). The build pre-compiles the leaf's material once the book opens (draw it once hidden under the recto) to remove the first-turn frame. As T162 says, headless rAF is vsync-locked and SwiftShader is not a phone GPU: this proves the main thread keeps up, not GPU cost |
| Paint | 12 to 33 ms for four pages, at rest only |

## Not in the prototype

- The real routes, the View Transition, closing the book and the back gesture: the prototype swaps canvases inside the kitchen sink (a new `<Canvas>` mounted as a route change would mount it), which is what the frame comparison measures. "Put it back" resets the desk; it does not animate the close.
- Turning to a page when focus enters it, and the Previous / Next controls: described above, not built.
- The activity heatmap, type tiles, speed chart and solved list as pages; the prototype has the title page, the tiles, the weekly chart and the category table.
- Keep `castShadow` constant through the motion: the first pass turned it off for the flight, and the cover board was not drawn for several frames. The book casts on the desk as it lifts, which reads as a book leaving the desk.

## Build tickets

T248 (the user's sign-off on this preview, `requires_human`; answered 2026-12-04), then T249 (the stage the Desk and `/casebook` share, `/casebook` as the Desk's scene with the book open, its pages and turning, and the Firefox fix) and T250 (the closed book on the Desk and beside the easel's plan chest, and the pick-up, open, close and set-down in the one canvas as the URL changes).

# Spot the difference in 3D (T236)

A new puzzle type, `scene-difference`, beside the engraving type `spot-difference` (untouched but for `pixel-diff.ts`, now in `src/puzzles/_shared/`). Two modelled rooms, original and altered, that the player can move closer to and investigate. T236 builds the type on a greybox test room (`fixture-box-room`); T245 models Room 12 in it and T246 puts it into the trail.

## Decisions, in brief

- **Space.** Integer millimetres, y up, the floor at 0. A region is a box `{ min, max }`; it and its note are one row of `scene_difference_differences`, both **(S)**.
- **A tap is a ray**, never a hit point or an object: `{ origin, direction }` from the camera through the tapped point of the pane (`rayThrough` in `derive.ts`). The server's slab test (`findDifferenceAlong` in `regions.ts`, no three.js) takes the first region the ray enters, so a removed thing, which leaves nothing to hit, is still found, and so is a region behind something in front of it, as anywhere inside a 2D rectangle is.
- **Payload** `{ puzzleId, sceneKey, differenceCount }`, strict. A region and its note leave the server only through `tapRay` and `loadFound`. The final answer is one ray per region, from the opening camera to its centre.
- **The scene is code**: `scenes/<key>/scene.ts` (pure data: bounds, the pane's aspect, the field of view, up to five viewpoints with the opening one first, the camera's limits and free-air box, the fixtures and the changes) and `room.tsx` (the drawing, which places each changed thing from `scene.ts`). No region, note or index lives there; `verify` matches changes to regions by containment.
- **`puzzles:verify`** proves the count on the data (`verifyData`) and on the committed renders (`verifyRenders`: each luminance cluster inside one region's projection, grown to the 8 px block grid; every region holds one from the opening view), and fails stale renders by a hash of the scene's folder, the shared `room-shell.tsx` and `render-size.ts`, and the content (`public/scene-difference/<key>/renders.json`, written by `pnpm scenes:render`).
- **The camera** is a pan, a dolly and a small orbit about the opening target, each clamped to `scene.limits`; its position is then held inside the free-air box by bisecting back along the move (`clampCamera`), so it stops at the box's face rather than passing through. A seeded test drives 2,000 random moves through it. Flying to a found difference frames its region square on from the opening direction (`frameRegion`, `fit`-style, exact rather than iterated as the camera never pitches away from the opening view to frame), through the same clamp, eased over 700 ms; with reduced motion it cuts.
- **Two modes, one checker.** Live where WebGL 2 is there and the chunk loads (the Desk's `useLazyScene`, `SceneBoundary` and `ContextGuard`); static otherwise: the player picks a viewpoint and taps its committed renders, by the same projection and the same action. The solver root carries `data-scene-mode`.
- **Input.** A pointer that goes up within 10 px, with no second pointer, is a tap; anything else moves the camera. Drag pans, right or Alt drag orbits, wheel and pinch dolly towards the pointer, and on touch at the opening view `touch-action: pan-y` leaves vertical drags to the page. Keyboard: the 2D type's cursor (arrows, Enter), `+` and `-`, Shift with an arrow to pan, `0` to reset. The found list under the panes is the keyboard and screen-reader route to each note.

## One context: scissored viewports

One `<Canvas>` lies under both panes (the panes are the DOM boxes over it, so CSS lays them out side by side or stacked and the pointer lands on them). The two rooms are two three.js `Scene`s, filled through r3f's `createPortal`, and a `useFrame` at priority 1 takes over rendering: it clears the whole canvas, then for each pane sets the viewport and scissor to the pane's inner box and renders that room with the one camera. Chosen over two canvases (two contexts, twice the memory, and two cameras to keep in step) and over rendering to two targets and compositing (an extra pass and copy for no gain). The cost is one shadow map per room, as each scene has its own light; they are 1024² here.

## Budget

Measured on the test room (`e2e/scene-difference-live.spec.ts`, `@perf`, `mobile-perf`: 390 x 844, touch, 4x CPU throttle, production build, ANGLE on Metal on an Apple M5).

| | Measured |
|---|---|
| Code | The solver chunk 31.2 KB (12.0 KB gzipped), static mode included; the live canvas chunk 11.3 KB (4.4 KB gzipped). `three` and r3f are the Desk's shared chunk (948 KB, 247 KB gzipped), cached when coming from the Desk |
| Frame | 296 triangles and 51 draw calls for both rooms, shadow passes included (`data-triangles` and `data-calls` on the canvas) |
| Textures | None over the wire; two 1024² shadow maps (4 MB each). Static mode: sixteen lossless WebP renders, 124 KB in all, of which a viewpoint loads four (two themes, two versions) |
| Frame cost of a fly | Three flies to a found difference: median 16.7 ms, worst 16.8 ms, none over 25 ms. On the dev server the same run dropped 23 % of frames (React's development build re-renders the solver each frame of the fly) |

**Ceilings for T245 (Room 12).** Per room: at most 60,000 triangles and 150 draw calls at rest (so about 250,000 and 600 for the frame with both rooms and their shadow passes, three times the Desk's); one 1024² shadow map; textures only as the design rules allow, at most 8 MB of GPU memory a room; the room's own code at most 60 KB gzipped beyond `three` and r3f; each committed render at most 150 KB. The `@perf` fly must keep a median of 16.7 ms and at most 10 % of frames over 25 ms in a production build. If Room 12 cannot keep these, lower its detail before raising them. **Raised for textured rooms (T245 review):** once 3D rooms could take CC0 maps (the user, 2026-12-09), the texture ceiling became 24 MB a page, both rooms and shared maps included (Room 12: about 23 MB, of which 11 MB is the Desk's walnut). The fly on `mobile-perf` holds 16.7 ms there.

## Notes

- **The test room is listed, not hidden.** Decision 14 asked for `hidden: true`, but a hidden puzzle must lie in a place on the Desk (`hidden_puzzles_location_check`), where players would find it in a drawer. The fixture is published and listed instead, as the engraving type's `fixture-clandon` is. Merged in a stack with T245, production first lists the type with Room 12 beside the greybox; T245 or T246 decides whether the fixture stays listed.
- **Renders are near-lossless and theme-specific**, so the static panes are what the live view draws, in Paper and Ink. The page's grain overlay is not in them (the script reads the canvas, not the screen). T236 wrote them lossless; T245 changed `pnpm scenes:render` to near-lossless (quality 60, no channel more than 2 levels off), because Room 12's walnut-grained close views came to 184 KB lossless, over the 150 KB ceiling.

# Room 12 in 3D (T245)

Room 12 of the Hollin Moor as a `scene-difference` puzzle (`content/scene-difference/room-12-3d.ts`, scene `room-12`), modelled in the manner of Frank Lloyd Wright. The room is the same room as the engraving of step 3 in what it holds (a bed, seating, the hearth, a window on a side wall, lamps, a rug, a wall panel), redesigned as architecture.

## Direction (gate 1)

**References.** The Robie House living room (1910): the hearth as the fixed core of the plan, a long low firebox in Roman brick with raked horizontal joints and flush vertical ones, so the masonry reads as lines, not bricks. The Darwin D. Martin House (1905): the "Tree of Life" art glass, clear glass held in a rectilinear tracery of cames with a few small coloured squares. The Martin House barrel chair (1904, reissued for Wingspread in 1937): a half-cylinder of slats round a round seat. The Taliesin lamp (1925): stacked square shades on a column. Usonian houses: built-in walnut casework and a continuous band at door height that every opening stops at. Wright's red square, his signature tile, is the one accent.

**Drawings, to scale, in millimetres** (`docs/research/room-12-3d/`): [plan](room-12-3d/plan.svg), [back wall elevation](room-12-3d/elevation-back.svg), [right wall elevation](room-12-3d/elevation-right.svg). The seven changes are numbered in red on them.

**The room.** 5,400 wide, open to the camera at the front, walls 2,700 high, no ceiling in view. The plan is anchored by the hearth on the back wall's centre line: a chimney breast 2,400 wide, a firebox 1,100 wide and only 530 high under a stone lintel, and a raised hearth 3,000 long and 240 high that runs out past the breast at both ends as a ledge. Three horizontals tie the walls together: a walnut skirting, the walnut shelf at 1,260 to 1,310 running wall to wall across the breast and the casework (the mantel is this line, not an object on the chimney), and a walnut datum band at 1,980 to 2,060 on all three walls, which the window's head meets. Low walnut cabinets fill the back wall either side of the breast. The bed stands with its head on the left wall against a walnut headboard panel that is part of the wall, wider than the bed and capped with a shelf; a walnut night table and its lamp stand at the bed's side. On the right wall a pair of leaded casements sit in a deep walnut reveal over a built-in window seat. A barrel chair and a low walnut table stand on the rug in front of the hearth.

**Materials and colour (tokens only).**

| Surface | Token or material |
|---|---|
| Casework, bed, band, shelf, frames, table, chair | walnut, `Wood026` under the wood ramp (`src/components/three/wood.ts`) |
| Plaster walls | `--card` through `RoomShell` (paper on Paper, ink on Ink) |
| Ivory: mattress, pillows, cushions, lamp shades, lintel, candle, print mat | `--color-paper` |
| Masonry, hearth, coverlet, print ground | `--color-paper-shade` |
| Firebox, andirons, cames, the night outside, wicks | `--color-ink` |
| Floor | `--muted` |
| Wright's red square: glass squares, rug squares, one book, the coverlet's band, the print's sun | `--color-ludwig-red` |

Missing from the tokens and proposed in the report: a Roman-brick ochre for the masonry, and a warmer ivory.

**Light.** The house light, one directional key with a hard `BasicShadowMap` shadow from high in front and a little right (`RoomShell`), and the ambient. Its shadow camera is fitted to the furnished volume, not the whole room, so the 1024² map's texels are about 6 mm on the casework. The lamps are not lit: one light only.

**Furniture list.** Chimney breast, firebox and lintel, raised hearth, two andirons; two back-wall cabinets with three doors each; the wall-to-wall shelf; books; the print; the Taliesin-style lamp; the candle on its walnut stick; the headboard panel and its cap shelf; the bed (plinth, mattress, coverlet, two pillows); the night table and its lamp; the window, its reveal, sill and seat; the barrel chair; the low table; the rug.

**The seven changes** (numbers as on the drawings):

1. The window: frost across the meeting stiles of the two leaves, and a smooth drift of snow along the foot of the panes outside, with no mark in it. Fact-carrying.
2. The hearth: a fire laid on the andirons at ten; in the morning a deep bed of ash, two burnt log ends and a still thread of smoke rising into the flue. Fact-carrying. The smoke is modelled, so it is the same on every frame.
3. The candle on the shelf over the breast: tall at ten, burnt down to a stub.
4. The barrel chair: pulled back from the table and turned.
5. The bed: the coverlet turned back at the corner nearest the room.
6. The rug: its front corner turned over.
7. The print over the left cabinet: hung crooked.

None is a fire iron (the room has none), a figure, or anything that draws the eye to a weapon. The fire and the window are the two largest, and both have a close viewpoint for phones.

**Art deco: no.** The Prairie vocabulary already carries the ornament, in the art glass, the square and the horizontal band. Deco's stepped and sunburst motifs would fight the horizontals and turn the room into a period pastiche of two periods. The room stays in one language.

## As built (gates 2 to 4)

The work went through five gates, each a commit with its stills and a written critique in `docs/tickets/reports/T245.md`. What moved from the direction while building, and why:

- **Plan.** The cabinets stop 300 short of the breast and the raised hearth runs back to the wall in the gap (against the breast, the hearth ran across their doors). The window and its seat sit 150 further back, so the window is wholly in frame from the opening view. The rug runs 400 further forward. A ceiling at 2,700 carries walnut strips parallel to the back wall, two more horizontals that close the top of the frame. The drawings above show the room as built.
- **Camera.** Eye at 1,600, 5,700 from the back wall, looking a little up at the breast, field of view 58 degrees: the first framing gave the bottom third of the frame to empty floor.
- **Light.** The room's key light stands square in front (`light` on `RoomShell`). With the house light's small sideways lean, the shadow map's rows ran at 15 degrees to the shelves and every long shadow edge broke into steps; square to the room, the same 1024² map draws them straight. Side-wall trim and the ceiling strips cast no shadow.
- **Masonry.** Bed joints alone read as weatherboard; flush head joints, faint and broken to bond, make it brick.
- **Outline.** Walnut and ivory take the 2 px inverted hull (8 mm here); without it the lamp shades and pillows vanished against the ivory walls. Faces sit behind their crease lines (`polygonOffset`), so the dashed edges T236's reviewer saw on the shared `Solid` do not appear in this room.
- **Red.** Kept to Wright's squares (the glass, the rug, the print's sun, one book), the candle and two embers. A red band across the coverlet was the loudest thing in the room and became two ink pinstripes.
- **The changes.** The window's frost is rime crusted over the meeting stiles with fern frost growing from it (a star-shaped patch read as broken glass, which would have pointed at the window as a way in). The ash is a heap of overlapping lumps with charcoal and embers under the deep turned ramp (`ash`): a single dome read as a white plate. The candle is a red pillar, thick enough to register from the opening view. The rug's turned corner cuts the field and its pattern at the fold (`clip`), so the floor shows.

Code: `scenes/room-12/scene.ts` (data), `model.ts` (every piece in millimetres, the seven changes, the masonry joints and the shadow catchers), `build.ts` (the geometry helpers, and the merge into one mesh per finish, walnut with grain-following UVs) and `room.tsx` (finishes, outlines, catchers). The furniture is one mesh per finish, so the room draws in a handful of calls.

**Stills.** Greybox: `room-12-3d/gate2-opening-paper-original.jpg`, `gate2-views.jpg`. Materials and light: `gate3-opening-paper-original.jpg`, `gate3-opening-ink-original.jpg`, `gate3-views-paper.jpg`, `gate3-views-ink.jpg`. The differences: `gate4-opening-paper-original.jpg` beside `gate4-opening-paper-altered.jpg`, `gate4-views-paper-altered.jpg`, `gate4-views-ink-altered.jpg`, and the live solver after a fly to each fact, `gate4-live-*.jpg`. Final, on the PR's preview: `gate5-preview-1440-paper-opening.jpg`, `gate5-preview-1440-ink-opening.jpg`, `gate5-preview-390-paper-opening.jpg`, `gate5-preview-390-ink-found-fire.jpg`.

**The greybox room** (`fixture-box-room`) is now a draft, never shown to a player; the type's end-to-end specs play Room 12 (see the T245 report).

## Round 2: a lived-in room (after the art review)

The first round was NOT CLEAR. The art director saw a well-proportioned greybox with walnut on it, and the user agreed ("it doesn't look like a room at all"). On 2026-12-09 the user changed the rules for 3D rooms (`.claude/rules/design-system.md`, "3D rooms"; SPEC §6.3):

- CC0 photographic maps, tinted to the palette;
- warm light from the lamps and the hearth;
- two tokens, `brick` and `ivory`, with `--plaster` for the walls on Ink.

Room 12 now has:

- an oak board floor, plaster walls and ceiling, and a Roman-brick breast and hearth (ambientCG `WoodFloor051`, `Plaster001`, `Bricks059`, all CC0, 512², desaturated and tinted);
- linen and wool weaves (`Fabric030`, CC0);
- a drawn Wright rug (`rugPattern`) and a drawn frost (`frostPattern`);
- three warm point lights, with lit shades and flames;
- a night outside the window: the balcony under deep snow, its rail, a snowfield and firs;
- fourteen pieces of set dressing: suitcase, tea tray, telephone, key, wireless set, cards, log basket, stationery, mirror, ceiling lights, grille, the numbered door, a throw, and a grate with andirons.

The fire burns at ten and is ash by morning. The candle (ivory, burnt down by a third), the rug (a smaller turned corner) and the coverlet (turned back at the far corner) no longer read from the opening frame.

Committed renders are now lossy WebP at quality 88. Textured close views are about 400 KB lossless, against the 150 KB ceiling, and the render proof compares 8 px blocks, as for the engravings.

Budget, measured on `mobile-perf`: 76,458 triangles and 176 draw calls a frame for both rooms with their shadow passes, and a fly median of 16.7 ms. Texture memory: the shared walnut map (about 11 MB with mipmaps), four 512² maps (about 1.4 MB each with mipmaps) and two drawn maps, the rug (1024 x 748) and the frost (512 x 836), about 6.4 MB together with mipmaps. In all that is about 23 MB, uploaded once for both rooms in the one context.

Stills: `room-12-3d/gate3r-*.jpg` (materials and light), `gate4r-*.jpg` (the differences, the live fly), `gate5r-*.jpg` (the preview).

# Room 12's window (T257)

T245's review left two notes on the window. From the opening frame at 1440 it read small and almost black, and after the live fly it was still seen at a slant. The window carries half of step 3's fact through two differences, the frost and the drift, so it has to read plainly.

- **A moonlit night.** The flat snowfield and its single black fell are gone. Outside now are the balcony, with its deck buried to the sill, sparse balusters and a pillow of snow on the rail. Beyond it are two fells as stage flats: the near one in snow (`mix(paper, shadow, 0.1)`) and the far one bluer (`fell`, 0.32). Firs stand along both ridges, three tiers each with snow on every tier, and a moon hangs in the `--color-shadow` sky. Everything outside is unlit and the same in both rooms, so the render proof sees only the changes. Snow fills nearly every pane from the opening view: the fells' ridges are set so that a sightline from the opening camera through the top of the glass still meets snow or firs.
- **The cames are grey metal.** At the opening angle, a hull round every ivory came closed the panes into a black lattice, and that was most of the "almost black". The cames are now `stone` (paper-shade), which takes no silhouette, so they read as zinc leading and the snow shows between them.
- **Frost and drift.** The frost is paper edged in the night's blue, drawn in two passes, so its ferns read against pale snow. The ferns are sparser and the crust edge is ragged. The drift is banked higher, about a third of the glass, and is lit by the room's lamps (`drift`, `mix(paper, ivory, 0.5)`, with a silhouette on its crest), so it reads as snow against lit glass. The balcony's rail carries a ridge of snow. From the opening, both read only when the two windows are compared.
- **Square on after the fly.** `frameRegion` frames a region that lies flat on a wall, thinner across x or z than a fifth of its width and height, level and square on to that wall, with the region filling 0.85 of the pane. Room 12's limits allow it: orbit 90 degrees, dolly 6,400 mm. The camera stays inside the free-air box for the whole fly. The window now fills about 0.71 of the pane's width and 0.85 of its height at 1440x900 and 390x844. The print, the only other region on a wall, is now also framed level.
- **Review (T257).** With the wider orbit a camera dollied in and turned side on could see out of the room's open front, so the room now has its fourth wall, with the skirting and the datum band carried across it. The outside of the window's opening is lined in the far fell's moonlit blue, so the near leaf, which looks onto the far jamb from the opening, reads pale in Ink too. The firs carry snow as caps on each tier rather than bands, the drift banks into the corners of the frame, and the door's number, now seen square on, reads 12 from the room. A wall framing stands off no nearer than the free-air face, so the print is framed nearer its centre.

# Generated rooms (T329)

Can a generator make rooms for the 3D spot the difference that stand beside Room 12? This spike built the smallest whole version of the idea and ran it: a kit lifted from Room 12, three room types, a seeded generator, and the type's own proof as the judge, not loosened. **Recommendation: build it, as curated content, eight rooms at a time ([T334](../tickets/done/T334-a-shelf-of-generated-rooms.md)).** The reasons and the reservations are at the end of this section.

Code: `src/puzzles/scene-difference/kit/` (the pieces), `plan.ts` (a plan's scene), `generate/` (layouts, rules, operators, difficulty), `scripts/dev/gen-scene.mts` (one room), `scripts/dev/yield-scenes.mts` (the counts below), `scripts/dev/measure-kit.mts` (the pieces' sizes).

## The three rooms

| Room | Seed | Differences | Opening view, both themes | A close view of each side |
|---|---|---|---|---|
| Hotel bedroom | 47 | 6 | [stills](generated-rooms/hotel-bedroom-47-opening.jpg) | [stills](generated-rooms/hotel-bedroom-47-close.jpg) |
| Parlour | 131 | 6 | [stills](generated-rooms/parlour-131-opening.jpg) | [stills](generated-rooms/parlour-131-close.jpg) |
| Study | 26 | 5 | [stills](generated-rooms/study-26-opening.jpg) | [stills](generated-rooms/study-26-close.jpg) |

In each pair the original is on the left and the altered room on the right. These are the spike's stills. The first two are published since, by their curated names ("The shelf", below); the study was deleted with its renders. A room can be opened at `/dev/scene-difference?scene=<key>&viewpoint=<opening|left|right>&version=<original|altered>`, which is 404 only on production. A draft could not be opened on a solve page anywhere, because the page reads `isPublished`; the live figures below were taken against a local database with the three published for the length of the run.

**The art director's verdict** (2026-12-31; findings in `docs/tickets/reports/T329.md`): Room 12 rebuilt, **CLEAR**; hotel bedroom 47, **CLEAR**; parlour 131, **CLEAR**, and the best of the three; study 26, **NOT CLEAR**. The study is as well drawn as the others and its opening view is the richest, but one of its five differences cannot fairly be found: the gap in the low bookcase changes 41 pixels of a 358 px pane from the opening view and none in the close view chosen for it, which the case's own side and the back of an armchair fill. It stays an unpublished draft. The builder's own judgement, before that review, was that all three hold beside Room 12.

## How a room is made

1. **Layout.** A room type is a grammar: anchors (a hearth in the middle of the back wall, a bed with its head on a side wall, a desk under the window), then what may stand in each gap, then what may lie on each top. It draws from one seeded stream.
2. **Rules.** A layout is thrown away if two things run into each other, something leaves the room, the window or the fire is blocked, a seat looks at neither the hearth nor a table, 700 mm is not left to the door and the bed, something tall crowds the camera, or fewer than nine things are set about.
3. **Differences.** Every thing offers the operators its kind allows (remove, add, slide, turn, tilt, a state, a count). A draw takes five or six: each on its own thing, at least four kinds, no more than two on one top, apart in the room and from the opening view.
4. **The region** of each is the union of its boxes before and after, padded by 26 mm, at least 340 mm wide and tall, and grown to hold its shadow.
5. **The scene** (`sceneOf`) is derived from the plan: boxes, the camera's free air, and the opening view with at most two close ones. Then `verifyData`, the renders and `verifyRenders`. A difference the renders reject is banned and the rest drawn again, up to six times a room.

The same type, seed, count and generator version write the same bytes, renders included, because Chromium draws them in software.

## The kit

Everything is drawn from `build.ts`; no model file and no loader. Room 12 is rebuilt on it and is unchanged: 0 changed blocks in each of its twenty renders against `main`.

- **Shell:** three hearths (Roman brick, narrow brick, plaster with a brick surround), leaded windows of two or three casements with the night outside, a door, a wall with its openings cut through, three kinds of wall trim (plain, panelled dado, battens), ceiling lights.
- **Furniture:** bed (single, double), night table, chest of drawers, cabinet (two and three doors), bookcase (low, narrow, wide), wall shelf (two lengths), desk, low table (two), side table, window seat (two), barrel chair, easy chair, settee, high-backed chair, footstool, suitcase on its rack, longcase clock, standard lamp, small lamp, rug (two sizes, two designs), picture (four), mirror (two), wreath, log basket.
- **Set dressing:** books in a row, a pile and open; candle, cards, wireless, blotter, telephone, room key, tea tray, cup, mantel clock, vase of berries, photograph, parcels, newspaper, hat, cushion, slippers, chessboard.

Two finishes are new, and neither is a token: `leather` (`brick` mixed with ink) and a second drawn rug.

## Yield

Seeds 0 to 199 of each type, six differences asked for (five in the study). Counted with `yield-scenes.mts`, which draws on the GPU to go faster; the three rooms above were drawn again in software and passed there too.

| | Hotel bedroom | Study | Parlour |
|---|---|---|---|
| Seeds | 200 | 200 | 200 |
| Layouts the rules keep | 121 (61 %) | 162 (81 %) | 159 (80 %) |
| Rooms that pass `verifyData` | 42 (21 %) | 49 (25 %) | 56 (28 %) |
| Pass `verifyRenders` on the first set | 5 | 17 | 12 |
| **Pass `verifyRenders` in the end** | **9 (5 %)** | **28 (14 %)** | **23 (12 %)** |
| Top reason a layout is rejected | fire blocked (39), collision (37) | crowds the camera (37) | collision (26), bare (14) |
| Top reason a draw fails the data | too few differences fit together | too few differences fit together | too few differences fit together |
| Top reason a render fails | no change shows on Ink (80 of 103) | no change shows on Paper (54 of 58) | no change shows on Ink (103 of 133) |

Sixty rooms from 600 seeds, in about five minutes. That is plenty for a curator, who wants eight.

What was learned, against what the ticket expected:

- **Shadows were not the problem.** The ticket expected most scenes to fail there. The house's key light comes from straight in front, so a shadow only ever falls back and down, and the region holds it with one line of arithmetic. In the final count 1 render failure in 294 was a stray change. In an earlier run the proof caught one real fault this way: a photograph laid on its face overhung the mantel, and its shadow crossed the hearth below. No cast shadow had to be turned off for the proof. Twigs and leaves cast none for looks: the hard shadow map breaks them into specks.
- **The two themes were.** The walls are pale on Paper and dark on Ink, so an ivory candle vanishes on one and a red one on the other. A small thing passes only if it reads on both, which favours things in front of brick.
- **Two close views were the tightest limit.** From the opening view nearly every region is under a tap wide on a phone, so each has to be a tap wide in one of two close views. Five or six small things have to gather round two points of the room. A third close view would raise the yield and spread the differences better, for four more renders.
- **At most two differences on one top** cost two thirds of the yield and was worth it: without it half the puzzle sat on the mantel. Drawing 400 sets of differences a layout, not 80, won most of it back.

## Budget

Measured on the live solve page of a production build, both rooms and their shadow passes counted, on `mobile-perf`'s terms (390 x 844, touch, 4x CPU throttle, an Apple M5's GPU). The machine was not quiet: the load was about 7 on ten cores.

| | Room 12 | Hotel bedroom 47 | Parlour 131 | Study 26 | Ceiling |
|---|---|---|---|---|---|
| Triangles, both rooms | 79,310 | 103,232 | 115,044 | 97,808 | 250,000 |
| Draw calls, both rooms | 183 | 208 | 180 | 184 | 600 |
| Fly, median frame | 16.7 ms | 16.7 ms | 16.7 ms | 16.7 ms | 16.7 ms |
| Fly, frames over 25 ms | 0 % | 0 % | 0 % | 0 % | 10 % |
| Largest render | 121 KB | 100 KB | 113 KB | 130 KB | 150 KB |
| All renders | 1.66 MB (20) | 0.83 MB (12) | 1.02 MB (12) | 1.27 MB (12) | |

The ceilings for a room alone are 60,000 triangles and 150 draw calls. Each version alone from the opening view, counted at the WebGL calls on the dev route (the larger of the two versions; the review's figures):

| A room alone | Room 12 | Hotel bedroom 47 | Parlour 131 | Study 26 | Ceiling |
|---|---|---|---|---|---|
| Triangles, the room | 27,589 | 37,622 | 41,462 | 35,889 | |
| Triangles, with its shadow pass | 41,884 | 51,828 | 57,788 | 49,464 | 60,000 |
| Draw calls, with its shadow pass | 93 | 104 | 92 | 92 | 150 |

The parlour is close to the ceiling with its shadow pass counted: a room with more in it than that needs lighter pieces. Texture memory is Room 12's (about 23 MB): the maps are the same five and only one rug is drawn a room.

**The live chunk.** All the page's JavaScript is 598.1 KB gzipped without the three plans and 599.6 KB with them: **0.5 KB a room**, under the 3 KB at which the ticket would load a plan by its key. The kit's drawing, Room 12's included, is one chunk of 22.4 KB gzipped, where production's was 13.0 KB. Against production before this change, Room 12's page loads 9.4 KB more JavaScript in all (605.2 KB against 595.8 KB): the kit's other pieces, their sizes and the three plans.

## Difficulty

`hardness` runs from 0 to 1: one, less half the changed area on a 358 px pane (on a log scale from 60 to 4,000 square pixels), a quarter its contrast, and a quarter how readily the operator is noticed. A room's difficulty is the mean of its three hardest, as it is solved only when they are found. All three rooms came out at 4 of 5.

Against a hand ranking of the seventeen differences, from the pairs of stills, the rank correlation is 0.61. The ranking was made by the same hand that had seen the formula's output, so treat it as a sanity check. The formula agrees at both ends: the wreath, the clock that appears and the easy chair are the easiest, and the turned photograph, the gap in the bookcase and the burnt candle are among the hardest. It is wrong in the middle in one direction: it calls a turned barrel chair (0.62) and a turned-back coverlet (0.70) harder than people would, because much of the change is wood on wood. Play data should set the weights: the type already records which differences are found.

## How the plan-as-rows idea held up

The user's idea (2026-12-28) was to store a room as rows that name the kit's pieces. The plan was shaped for it, and as a shape it held: each placement is eight scalars (`piece`, `variant`, `state`, `x`, `y`, `z`, `yaw`, and which list it is in), whole numbers and keys only, with nothing nested. No geometry is stored, and the scene derives from the plan.

- **Fixed variants gave enough variety.** The test case was a shelf that must fit a gap: the space beside the hearth runs from 940 to 1,490 mm with the room's width and the breast. Two or three widths a piece always left something that fits, and the slack reads as a room where the furniture was bought, not built. What looks alike across rooms is the kit's vocabulary, not the widths.
- **What one key could not hold.** `state` had to be split from `variant`: a crooked picture of firs is the picture `firs` in the state `crooked`, and folding them together multiplies the list. A lamp near a wall throws light on it, which is a relation between two rows; it became two variants (`free`, `by-wall`). The spines in a bookcase follow from where it stands, so they need no column. What stands on what is not in the plan: a changed table would have to carry its cups, so the generator never changes a thing with something on it.
- **Where the plan should live: in code, read on the server, sent in the payload.** Tables would need three lookups and three child tables, a production migration and about 40 rows a room. In return they would check keys the schema already checks (`isInKit`), and the renders, the proof, the cards and the offline list would still read scenes by key from code. Nothing a player sees would change. The one real gain, that a new room adds no bytes to the solver, comes as well from `load.ts` reading the plan by its scene key and putting it in the payload (0.7 KB gzipped, and only the room being played). Until T334 does that, the static map costs 0.5 KB a room for every player of the type.
- **If the plan is ever edited outside the repository** (a room editor in `/admin`), tables become worth it. The shape: `kit_pieces (key)`, `kit_variants (piece, key)` and `kit_states (piece, variant, key)`, seeded from `sizes.ts`; `scene_difference_rooms (puzzle_id, room, width, depth, trim)`; and `scene_difference_placements (puzzle_id, placement_index, piece, variant, state, x, y, z, yaw, change_index null, side null)`, where `side` is `before` or `after` and a check holds `change_index` and `side` null together. Boxes, viewpoints, free air and regions' projections are never stored.

## Recommendation

**Build it.** Two of the three rooms are fit to stand beside Room 12, a room costs a curator minutes and a player half a kilobyte, and the proof that already guards the type rejects most of what is wrong. The reservations, all in T334:

- **The proof does not ask whether a difference is fair.** It asks for one changed block from the opening view, and for a region a tap wide in some view. The study's bookcase met both and could not be found in the view that gave it its tap. The generator has to be stricter than the proof: a difference shows in the view it is tapped in, and no close view is blocked.
- **The clocks disagree.** A room's longcase clock and mantel clock are drawn separately, so two rooms of three show two hours, which a player will take for a clue.

- **They look like one house.** Three grammars and one camera height give rooms that are plainly siblings. Eight are a set; thirty would be a rut. New rooms need new pieces and a fourth grammar first.
- **They are curated, not automatic.** About one seed in ten passes, and of those a curator still has to choose: some of them have a dull corner, a mantel laid out like the last room's, or a note that could mean either of two pictures.
- **Any change to the kit makes every room's renders stale**, Room 12's included, because the hash covers the kit. That is right, and costs a run of `pnpm scenes:render`.
- **About 1 MB of renders a room** goes into the repository for good.

**A difference hidden from the opening view** (behind the settee, round the side of the desk) would suit a room one can walk about in, and Tiny Lands is praised for it. `verifyRenders` asks each region to show from the opening view, so none was made. It needs a change to the proof and to the static mode, and is left for a later ticket.

## The shelf (T334)

Eight rooms, all six new ones and the spike's two laid out by the one finished generator (still version 1: nothing had been published).

| Room | Scene | Opens | Difficulty, measured and set | Differences | Views | Rug, breast |
|---|---|---|---|---|---|---|
| Room 7 | `hotel-bedroom-47` | 31 December 2026 | 4, 3 | 6 | 3 | panel, plaster |
| The Dining Room | `dining-room-110` | 31 December 2026 | 4, 4 | 6 | 4 | lattice, narrow brick |
| The Library | `study-32` | 4 January 2027 | 5, 4 | 5 | 3 | panel, narrow brick |
| The North Parlour | `parlour-41` | 11 January | 4, 3 | 6 | 4 | lattice, plaster |
| The Breakfast Room | `dining-room-174` | 18 January | 4, 2 | 6 | 3 | panel, plaster |
| Room 17 | `hotel-bedroom-119` | 25 January | 4, 3 | 6 | 4 | lattice, narrow brick |
| The Writing Room | `study-1950` | 1 February | 4, 3 | 5 | 3 | panel, plaster |
| The Morning Room | `parlour-131` | 8 February | 4, 4 | 6 | 3 | panel, narrow brick |

Neighbours in the order never share a type, and share at most one of the rug and the breast.

**What the generator gained**

- **Fairness** (`generate/fairness.ts`). A difference's changed pixels are counted on renders shrunk to a 358 px pane, a pixel having changed by more than 24 of 255. It needs 15 from the opening view and in the view that gives it its tap, in both themes: Room 12's candle shows 15 by this count, in both themes. (The spike's art review said 12; no way of shrinking or of counting the committed renders gives less than 13, so 15 is the figure, and the stricter one.) The spike's bookcase gap shows 57 and **0**, and is the test.
- **Nothing fills a close view.** Rays through the view measure what each foreground thing covers; one that the frame cuts may cover a tenth. The spike's easy chair covers 14 %.
- **A third close view** where no two give every difference its tap, tried only after 400 sets of differences with two have failed, so a room that passed with two stays as it was.
- **One hour.** Every clock takes the first one's time, after the layout is drawn, so no seed's furniture moved. `hotel-bedroom-47` came out the same and `parlour-131` the same but for its longcase clock.
- **A picture hangs clear of the datum band**, crooked too: the tall print's corner ran into the walnut.
- **No stool under another chair.** Drawn up to the easy chair, the study's footstool often stood exactly where the seat of the desk's chair would be, and the two read as one squat chair. The shelf's art review turned down `study-179` for it, as that chair was also one of its differences. The Library's stands to one side of a chair whose own seat shows, and reads as two things. A study is turned down when the chair stands behind more than 70 % of the stool's width in the opening view.
- **A dining room**, its table end on to the view so the chairs down both sides never hide what is laid. Something always stands in the corner by the hearth: the chimney breast throws a bare block of shadow there.

**What the kit gained:** a dining table (two lengths) with its runner, a sideboard (two) with a gallery of plates, a place setting, a bowl of fruit, a door numbered 17. A rug's turned corner shows its plain back: the pattern carried on across the fold, and the corner read as a wire triangle. Room 12 keeps its own. What changes is drawn with the same outlines as what does not, as a differently outlined plate among six would be a clue.

**Budget.** The first dining rooms were at 95,000 triangles with their shadow pass. Six places of 1,600 triangles, chairs with finely rounded cushions and a vase whose twigs had ten sides were the cause; facets the eye does not miss brought the dearest of the eight to 53,066. Both rooms of a puzzle now share one drawn rug map, which takes 3.9 MB off the page: 20.6 MB of textures for a generated room and 22.7 for Room 12.

**Yield**, seeds 0 to 199 of each type, counted on the final code with `yield-scenes.mts`, six differences (five in the study):

| | Hotel bedroom | Study | Parlour | Dining room |
|---|---|---|---|---|
| Layouts the rules keep | 121 (61 %) | 135 (68 %) | 159 (80 %) | 120 (60 %) |
| Rooms that pass the data proof and the generator's rules on it | 85 (43 %) | 65 (33 %) | 83 (42 %) | 83 (42 %) |
| Pass the renders on the first set | 9 | 16 | 11 | 14 |
| **Pass in the end** | **27 (14 %)** | **33 (17 %)** | **27 (14 %)** | **40 (20 %)** |
| Top reason a layout is rejected | fire blocked (39) | crowds the camera (37) | collision (26) | collision (76) |
| Top reason a render fails | no change shows (216 of 216) | no change shows (84 of 87) | no change shows (214 of 214) | no change shows (147 of 149) |

The spike's yields were 5, 14 and 12 %. The third view more than makes up for the stricter rules. These are counted on the GPU. Of ten rooms that passed there and were then drawn in software, as the committed renders are, one failed (`parlour-21`), so choose a few more than are wanted.

**Measuring.** `scripts/dev/measure-room.mts` counts a room's triangles and calls at the WebGL calls, shadow pass included.
