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
  - `shadow`, `shadow-soft`;
  - `grid-blue`, `book-blue`.
- Never use raw hex values, Tailwind palette colours (`red-600` and so on) or `#fff`/`white`.
- **Red is the only accent.** Blue appears only as shadow, focus rings, book covers (`book-blue`) and chart grid lines (`grid-blue`).
- `--radius: 0`, so nothing has rounded corners, including shadcn defaults, focus rings, avatars and toasts.
- Borders are 2px semantic `border` (never `border-ink`). Shadows are hard offsets in the `--cast` token (`shadow-[3px_3px_0_var(--cast)]`). Board pieces are the one exception: their long shadow is a stack of hard `drop-shadow` steps in `var(--color-shadow)`, allowlisted in `raw-tokens.test.ts`.
- **Clinical, never soft.** No fades: no blurred shadows, no gradient that blends one colour into another, no shadow that fades out along its length. Gradients are allowed only as hard-stop patterns (grid lines, checks, raking stripes).
- Dialogs, menus and toasts use `bg-popover`; app panels use `bg-card text-card-foreground` (or `Card`). Puzzle pages and tiles that look like paper (book cipher, cipher key, anagram and letter tiles, acrostic, rota tokens) use the `paper-sheet` utility: an ink border, paper fill and ink text in both themes, with a `--sheet-cast` shadow that is lighter than `--cast` in Ink so the sheet stands off the desk. Handwriting on a sheet is `text-crayon`; `text-hand` is for entry on `card` surfaces. Raw `bg-paper`, `text-ink`, `border-ink` and `var(--color-shadow)` in `src/puzzles/**` and `src/components/**` fail `src/config/raw-tokens.test.ts`; grids and marks inside sheets that stay paper in Ink are allowlisted there.
- Show something only in one theme with the `ink:` variant (`ink:hidden`, `hidden ink:block`), never with hand-written `[data-theme]` selectors.
- Both themes (Paper and Ink) must work. Check `/dev/kitchen-sink` after changing any component.

## Three.js scenes

Spike and decision: `docs/research/three-js-set-pieces.md`. The Desk hero (`src/components/desk/desk-scene/`) is the first scene; shared parts live in `src/components/three/`.

- A scene is a lazy chunk: nothing from `three` or `@react-three/fiber` is imported statically by a page, and it loads only after hydration and the first shelves have painted. Without JavaScript, with reduced motion (`useReduceMotion()`), or if WebGL fails, the page shows a static SVG of the same composition.
- Materials are flat or toon only: `MeshToonMaterial` with a three-band `NearestFilter` gradient map (`Solid`, `Block`). No PBR, no environment maps, no bloom, fog, glow or post-processing.
- One directional light with a hard shadow: `BasicShadowMap`, never a blurred or soft shadow type. The ground shadow is a `ShadowMaterial` in the `--cast` token, so it is blue-grey on Paper and light on Ink.
- Every solid has an ink outline in `--color-ink` (`--border` for the desk mat), in two weights: hairline creases (`EdgesGeometry`) and, on every prop, a 2 px silhouette from an inverted hull (back faces of a copy grown by a mitre, so corners stay closed; stopped at the surface the prop stands on, or the desk hides the line along its foot). Its width is set in pixels from the camera zoom. Paper and the mat keep hairlines only. Creases alone leave a turned solid with no silhouette, and hairlines alone beside hulled pieces look like two drawings. T214 measured each.
- Colours are read from the CSS variables at mount with `readPalette()` / `usePalette()` and re-read when the theme changes. Never write hex or `new Color("#...")`.
- Render on demand (`frameloop="demand"`), cap `dpr` at 2, and keep keyboard and pointer control with an accessible name and a hidden text description. Chess pieces are turned on a lathe from a profile (`LatheGeometry`), except the knight, which is the cburnett path (`piece-paths.ts`) extruded onto a turned base; never import models. Profiles are curves (a concave stem, rounded foot and collar), never straight tapers. Small and turned props do not receive shadows (the hard shadow map breaks up on them); turned pieces take their form from a deeper toon ramp. Set `shadow-normalBias` on the light and a small `Line` raycast threshold on the `Canvas` (outlines otherwise catch clicks a world unit away). Previews on sheets are rasterised to a `CanvasTexture` with embedded fonts (see the research document's "Working desk (T214)").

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
