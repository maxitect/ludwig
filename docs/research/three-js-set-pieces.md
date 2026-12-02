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

## Shipped piece: Desk hero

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

