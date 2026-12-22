---
id: T298
title: "Picture previews reach every card: spot the difference is still blank on the 3D Desk's sheets, and has no art on its share card (T287 did not fix it; three.js)"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6.3"]
skills: []
---

# T298: Picture previews reach every card

## Context

T287 was meant to put every type's preview on the 3D Desk's sheets, and its report says spot the difference was fixed with the pictogram cipher. It is not: on the Desk and the easel a spot-the-difference sheet still shows a title and no picture. T287 proved the Desk with Chalk Marks only; spot the difference was checked on a test page where the thumbnails are visible.

Probable cause, from the code, to confirm in a browser before fixing:

- The Desk rasterises thumbnails that sit inside `<div hidden>` (`ScenePreviews`, `src/app/(marketing)/_components/desk.tsx`). With `display: none` there is no layout, so computed sizes are `auto`.
- `rasterise.ts` (`src/components/three/`) copies a fixed list of computed styles (`HTML_INLINED`) and drops the classes. The list has no `right`, `bottom`, `inset` or `aspect-ratio`.
- The spot-the-difference preview is the only one built from a `<foreignObject>` holding an absolutely positioned, masked div (`src/puzzles/spot-difference/preview.tsx`, `scene-art.tsx`). Hidden, it collapses to nothing.
- The test page (`src/app/dev/preview-raster/`, `e2e/preview-raster.spec.ts`) renders thumbnails visible, calls `rasterise` directly, and runs on the desktop project only. So it passes while the Desk fails.

The same preview has no art on its share card either: `previewPng` (`src/lib/og/preview-png.ts`) returns nothing for any preview with an `<image>` or a `<foreignObject>`, so spot the difference and the pictogram cipher get a card with only the wordmark.

## Scope

**In**

- **Reproduce first** on the real Desk and the easel, in Chromium and WebKit, with a spot-the-difference puzzle in a pile. Record what the sheet's texture holds. Confirm or correct the cause above.
- **Fix it at the root.** Preferred: the spot-the-difference preview draws its engraving as plain SVG (an `<image>` or an SVG `<mask>` with explicit width and height), with no `foreignObject`, so it needs no layout to have a size. That also serves the share card. If that cannot keep the theme tint, fix `rasterise` for laid-out HTML instead, or keep previews laid out off screen, and say why.
- **The share card.** `previewPng` inlines files from `public/` as data URIs before resvg, so spot the difference (its engraving, tinted and flattened) and the pictogram cipher (its glyph SVGs) get their art. A preview that still cannot be drawn fails a test; it does not fall back to a bare card unnoticed.
- **A test that would have caught this:**
  - rasterise from a `hidden` container, as the Desk does, through `drawSheet` and `previewOf`, not `rasterise` alone;
  - a real published puzzle for every type, Room 12 for `scene-difference` (not `fixture-box-room`);
  - run on the WebKit project as well as desktop;
  - assert that the picture is there, not only that some ink is: compare the sheet's art region with the in-app thumbnail.
- A unit test over the registry asserts every type's share-card preview is non-null.

**Out**

- New preview art for `scene-difference` and `detective-scene` (T299, which builds on this).
- The share link's card (T295).

## Notes

- This is the second ticket on this fault. The report must show the spot-the-difference sheet on the Desk and on the easel, in both themes, not a test page.
- Any preview that becomes an image must stay sharp at the held-sheet size and must not add a network request per sheet at scene start (T291's budget): inline once, cache the data URI.
- Desk interaction specs are `@visual` and run locally; the gate runs them when the branch touches what they guard.

## Acceptance criteria

- [ ] **AC1**: The cause is confirmed in a browser and written down.
  - _Verify (browser):_ A headless script on the Desk dumps the spot-the-difference sheet's texture before the fix (blank) with the computed sizes that explain it. Evidence in the report.
- [ ] **AC2**: On the 3D Desk and on the easel, a spot-the-difference sheet shows its engraving, in Paper and Ink, in Chromium and WebKit.
  - _Verify (browser):_ Screenshots of the pile and of the held sheet at 1280px and 390px in both themes; the sheet's art region differs from blank paper by more than the title alone.
- [ ] **AC3**: The preview test rasterises from a hidden container through the Desk's own path, for every type, on desktop and WebKit, and fails on `main`.
  - _Verify (cli):_ The spec fails when run against `main`'s preview code and passes on the branch; the report shows both runs.
- [ ] **AC4**: Share cards for a spot-the-difference puzzle and a pictogram cipher carry their preview art, and no registry type returns a null preview.
  - _Verify (unit):_ The registry test passes.
  - _Verify (browser):_ Open both cards' image URLs locally; screenshots in the report.
- [ ] **AC5**: First frame and frame time on the Desk are no worse than T291's figures.
  - _Verify (cli):_ `desk-scene-perf` passes on the `mobile-perf` project.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes with the `@visual` desk specs it selects.
