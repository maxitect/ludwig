---
paths:
  - "src/components/**"
  - "src/app/**/*.tsx"
  - "src/app/**/*.css"
  - "src/puzzles/**/solver.tsx"
  - "src/puzzles/_shared/**/*.tsx"
---

# Design System Rules

Spec: `docs/SPEC.md` section 6. The look is the _Ludwig_ title sequence: textured paper, near-black ink, one red accent, blue-grey shadows, crossword grids.

## Tokens only

- Colours come from the `@theme` tokens in `src/app/globals.css`, through shadcn semantic variables or Tailwind token classes:
  - `paper`, `paper-shade`, `paper-deep`;
  - `ink`, `ink-soft`;
  - `ludwig-red`, `blood`, `crayon`;
  - `brick`, `ivory` (3D rooms only: Roman brick, and the warm ivory of plaster and linen; `--plaster` is the room's wall, ivory on Paper and a dark warm mix on Ink);
  - `shadow`, `shadow-soft`;
  - `grid-blue`, `book-blue`.
- Never use raw hex values, Tailwind palette colours (`red-600` and so on) or `#fff`/`white`.
- **Red is the only accent.** Blue appears only as shadow, focus rings (`book-blue`) and chart grid lines (`grid-blue`).
- `--radius: 0`, so nothing has rounded corners, including shadcn defaults, focus rings, avatars and toasts.
- Borders are 2px semantic `border` (never `border-ink`). Shadows are hard offsets in the `--cast` token (`shadow-[3px_3px_0_var(--cast)]`). Board pieces are the one exception: their long shadow is a stack of hard `drop-shadow` steps in `var(--color-shadow)`, allowlisted in `raw-tokens.test.ts`.
- **Clinical, never soft.** No fades: no blurred shadows, no gradient that blends one colour into another, no shadow that fades out along its length. Gradients are allowed only as hard-stop patterns (grid lines, checks, raking stripes).
- Dialogs, menus and toasts use `bg-popover`; app panels use `bg-card text-card-foreground` (or `Card`). Puzzle pages and tiles that look like paper (book cipher, cipher key, anagram and letter tiles, acrostic, rota tokens) use the `paper-sheet` utility: an ink border, paper fill and ink text in both themes, with a `--sheet-cast` shadow that is lighter than `--cast` in Ink so the sheet stands off the desk. Handwriting on a sheet is `text-crayon`; `text-hand` is for entry on `card` surfaces. Raw `bg-paper`, `text-ink`, `border-ink` and `var(--color-shadow)` in `src/puzzles/**` and `src/components/**` fail `src/config/raw-tokens.test.ts`; grids and marks inside sheets that stay paper in Ink are allowlisted there.
- Show something only in one theme with the `ink:` variant (`ink:hidden`, `hidden ink:block`), never with hand-written `[data-theme]` selectors.
- Both themes (Paper and Ink) must work. Check `/dev/kitchen-sink` after changing any component.

## Three.js scenes

Spike and decision: `docs/research/three-js-set-pieces.md`. The Desk hero (`src/components/desk/desk-scene/`, SPEC section 6.3: the desk, and the drawing board on phones) is the first scene; shared parts (the desk model, camera rig, wood, room, props, outlines, rasteriser) live in `src/components/three/`.

- A scene is a lazy chunk: nothing from `three` or `@react-three/fiber` is imported statically by a page, and it loads only from hydration (the stage's shell starts it as it hydrates, T291), only where the scene is displayed, and only if WebGL is available. The Desk has two: the desk from `sm` up and the drawing board (`src/components/three/easel.tsx`) under it, and a phone never requests the desk's chunk. Its fallback is the page's ordinary content: without JavaScript, with reduced motion (`useReduceMotion()`) or if WebGL fails, the Desk shows its shelves. CSS decides which one shows (the `scene:` and `board:` variants), so the swap never shifts the layout. While a scene loads the hero holds a pre-rendered still of it (`ScenePoster`, `public/desk/poster-*.webp`, T284), never the fallback: any change to how the desk, the easel, the room or the Casebook at rest looks must re-render the stills in the same PR (`pnpm dev`, then `pnpm tsx scripts/dev/make-scene-posters.mts http://localhost:<port>` and, for the jammed drawer laid over them, `make-jam-stills.mts` with the same argument) and check the fade in both themes, or the scene visibly jumps as it replaces the still.
- Materials are flat or toon only: `MeshToonMaterial` with a `NearestFilter` gradient map. Three bands by default (`Solid`, `Block`); turned pieces take a deeper ramp (40, 150, 255), paper a light one (200, 228, 255) so print stays legible, and wood a five-texel ramp (50, 50, 120, 175, 255; 80, 80, 160, 210, 255 on Ink) so a frontal light keeps the underside, side, front and top four tones apart. No PBR, no environment maps, no bloom, fog, glow or post-processing.
- **Wood is the one texture exception.** The desk and the drawing board are wood-grained: one CC0 ambientCG colour map, walnut `Wood026`, in both themes (T222; birch on Ink is retired), mapped by grain direction in desk space (`grainUV`) under the wood ramp and the ink line. On Ink the ramp's shaded bands are lifted (`WOOD_BANDS` in `wood.ts`) so the walnut keeps its planes and its silhouette against the dark room. No other surface on the Desk takes a photographic texture. 3D rooms are the exception (below).
- Set pieces use a perspective camera on the scene's centre line that only ever pitches (`fit()` in `frontal.tsx`: no yaw, no roll), with a full-frame focal length; the Desk is 40 degrees and 50 mm, lowered to 8 degrees for its drawers and raised to 36 to look into an open one, each move eased over 700 ms. Hull widths come from pixels per metre at the framed distance, published through `Zoom`.
- The one exception (the user, T247): the easel chest's close-ups (a drawer slid out, the pad lifted) slide sideways onto that drawer's bank or the pad's half of the top, still with no yaw or roll (`fit()` centres on the box's x). Every other shot, the landscape desk's included, stays on the centre line.
- **3D rooms** (`scene-difference`, the user's decision of 2026-12-09, T245) must read as real, lived-in rooms, so two rules bend there:
  - **Photographic textures.** CC0 colour maps (ambientCG, Poly Haven) for brick, fabric, plaster, rugs and floors, desaturated and tinted to the palette (the material's colour is a token or a mix of tokens), with their source and licence recorded beside the loader. Keep them small (512² where it tiles) and count them against the room's texture budget.
  - **Warm light.** Lamps and the hearth cast warm light: unshadowed point lights in a token colour, and lamp shades and flames drawn emissive, beside the one directional key with its hard shadow. The point lights are the same in both versions of a room, so the render proof sees only the changes.
  - On Ink a room's walls are `--plaster`, never the black `card`: furniture must not float in a void.
- One directional light with a hard shadow: `BasicShadowMap`, never a blurred or soft shadow type. The shadow is a `ShadowMaterial` in the `--cast` token on Paper. On Ink `--cast` is light, and a light shadow under a desk reads as a pool of light, so in a room on Ink the shadow is ink (`shadeOf()` in `room.tsx`). The room's shadow is at 0.45 of the cast's strength (at full strength the desk's shadow outweighs the desk). Legs and other long thin parts do not receive shadows (the hard shadow cut each leg into two tones).
- Every solid has an ink outline in `--color-ink` (`--border` for the desk mat), in two weights: hairline creases (`EdgesGeometry`) and, on every prop, a 2 px silhouette from an inverted hull (back faces of a copy grown by a mitre, so corners stay closed; stopped at the surface the prop stands on, or the desk hides the line along its foot). Its width is set in pixels from the camera zoom. Paper and the mat keep hairlines only. Creases alone leave a turned solid with no silhouette, and hairlines alone beside hulled pieces look like two drawings. T214 measured each.
- Colours are read from the CSS variables at mount with `readPalette()` / `usePalette()` and re-read when the theme changes. Never write hex or `new Color("#...")`.
- Render on demand (`frameloop="demand"`), cap `dpr` at 2, and keep keyboard and pointer control with an accessible name and a hidden text description. Chess pieces are turned on a lathe from a profile (`LatheGeometry`), except the knight, which is the cburnett path (`piece-paths.ts`) extruded onto a turned base; never import models. Profiles are curves (a concave stem, rounded foot and collar), never straight tapers. Small and turned props do not receive shadows (the hard shadow map breaks up on them); turned pieces take their form from a deeper toon ramp. Set `shadow-normalBias` on the light and a small `Line` raycast threshold on the `Canvas` (outlines otherwise catch clicks a world unit away). Previews on sheets are rasterised to a `CanvasTexture` with embedded fonts (see the research document's "Working desk (T214)"), from the server-rendered `PuzzleThumbnail` SVGs already on the page (`data-preview`), never by importing `previews` into the client.

## Typography

- **Headings:** always UPPERCASE `font-display` (Josefin Sans) in the credits pattern, a small light line over a large bold line. Use the `<Credit top bottom />` component; don't hand-roll it.
- **Body:** `font-sans` (Jost), sentence case.
- **Script:** `font-signature` is used only in the Wordmark SVG and the "Solved." stamp. Never in UI text.
- **Hand font:** user-entered letters use `font-hand` in `crayon` or `ludwig-red` on paper grid cells, and `hand` on `card` surfaces. Each cell gets a ±2° rotation seeded by its index, so SSR output is stable.
- **Fonts:** load through `next/font` CSS variables only.

## Components

- Install shadcn components with `pnpm dlx shadcn@latest add <component>` into `src/components/ui/`, then restyle them in place to the treatments in spec section 6.4.
- Compose brand components (`src/components/brand/`) rather than recreating motifs.
- **Icons:**
  - **Lucide** for general UI.
  - **Tabler** for chess glyphs in UI chrome.
  - Board pieces are the cburnett set, restyled white.
  - Icon stroke is 2px. Icons are ink or paper, and red only when active.
- **Textures:**
  - Grain comes from the static PNG overlay. No live SVG filters, especially inside animations.
  - Grid paper uses the `.grid-paper` utility.
- **Loading** uses the `Walker` silhouette. No spinners.

## Motion and accessibility

- Every animation respects `prefers-reduced-motion`, and the user's `reduce_motion` setting.
- Use `motion` only for gears and the solved stamp. The Desk charts (`src/components/desk/`) may use D3 transitions (`d3-transition`) for their first-paint draw-in, about 500 ms and staggered; they run only when `useReduceMotion()` is false, otherwise the marks render fully drawn. Counting numbers is CSS (`.count-up`). Everything else is CSS transitions.
- Charts are SVG in `ink` and `ludwig-red` (the highlighted series) with `grid-blue` grid lines (`ink:stroke-muted` on Ink, where `grid-blue` vanishes into the surface), hard strokes, no filters or blur. Each has a visually hidden data table, keyboard-reachable marks with the tooltip text as their accessible name, and a legend or label so colour is never the only signal.
- Every interaction is keyboard-operable.
- Colour is never the only signal (e.g. Xs versus dots on gear sightlines).
- Text contrast meets WCAG AA. `crayon` is only for large text.
