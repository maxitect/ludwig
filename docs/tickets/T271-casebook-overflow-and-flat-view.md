---
id: T271
title: "Casebook pages that never spill, and a flat view of the Desk and the Casebook for players who'd rather not have the 3D scene"
milestone: M12
epic: E16
depends_on: []
migrations: true
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "SPEC §7.4"]
skills: []
---

# T271: Casebook pages that never spill, and a flat view

## Context

Two things from the owner on 2026-12-14, looking at `/casebook` at 2426x1512:

1. **Pages spill.** On the "Each type" spread the footnote ("Bars are your last 10 solve times…") runs past the bottom of the printed page: on the left page it overlaps the tail band, on the right it is cut through mid-line and the page number sits on top of it. A page is a fixed 380 x 585 CSS px (`PAGE_PX`, `src/config/casebook.ts`), and the type pages take a fixed `TYPES_PER_PAGE = 6` tiles. A tile whose name wraps to two lines ("Knights and knaves", "Pictogram cipher", "Spot the difference", "The gear puzzle", "Chess problem") is taller, so three rows of them plus the heading and footnote no longer fit. Nothing checks that a page's content fits its page, so any section can do the same as types are added or names get longer.
2. **Not everyone wants the book.** The 3D Desk and the Casebook-as-a-book (T249, T250) are the default, and today the only way to the flat pages is reduced motion (the OS setting or the account's `reduce_motion`), which also switches off every other animation. A player should be able to choose the plain page view of the Desk and the Casebook on its own, and keep motion everywhere else.

Read `src/components/casebook/book-pages.tsx`, `src/components/casebook/type-tiles.tsx`, `src/config/casebook.ts`, the `scene`, `board` and `book` variants in `src/app/globals.css`, `src/utils/reduce-motion.ts`, `src/components/shell/reduce-motion-sync.tsx`, `src/components/settings/settings-form.tsx`, and `docs/tickets/done/T249-casebook-as-a-book.md` first.

## Scope

**In**

### 1. Pages never spill

- Fix the type pages: on the book, each type page fits its tiles, heading and footnote inside `PAGE_PX` whatever the names. Choose between fewer tiles per page, a tile height that does not grow with a two-line name (fixed name block, clamped to two lines), or a smaller name size. Whichever is chosen, keep the 15 px minimum for axis labels (T249) and the look of the tiles.
- The footnote is printed once, on the last type page, not on every one.
- A guard for every section: a `@visual`-free e2e check on `/casebook` (book layout, a seeded account with solves in every type) that, for every printed page, asserts the content's `scrollHeight` is no more than the page's client height and no descendant's bounding box crosses the page's bottom edge. It runs in CI against the pages laid out as the book, without needing WebGL (the layout is CSS; check how T249's specs force the `book` variant).
- Fix any other section the guard catches (title page with a long favourite-category name, categories table, recent solves with long titles).

### 2. A flat view, chosen on its own

- **The setting.** A `flat_desk` boolean on `user` (default false), next to `reduce_motion`, shown in settings as "Plain pages instead of the 3D Desk and Casebook" (wording to settle in the ticket). Mirror it to the client exactly as `reduce_motion` is: a cookie read by an init script in `<head>` before first paint, setting an attribute on `<html>` (`data-flat-desk`), and a sync component for the signed-in account. No flash of the scene before the flat view.
- **The variants.** `scene`, `board` and `book` in `globals.css` also require `:not([data-flat-desk])`, so the flat view shows exactly what reduced motion shows today on the Desk and `/casebook`: the Desk's shelves and the 2D Casebook in normal flow. Reduced motion keeps doing what it does; the flat view leaves every other animation alone.
- **No `three` request** in the flat view, on `/`, `/desk` or `/casebook` (the same check as T249's 2D path).
- **A quick switch on the page, not only in settings.** On the Desk and on `/casebook`, a small `secondary` control ("Plain view" in the scene, "3D view" in the flat view) toggles the same setting and its cookie, signed in. Place it with the existing Put down / Previous / Next controls on the Casebook and in the Desk's chrome; it must not cover the scene. Hide "3D view" where the scene could not show anyway (reduced motion, no WebGL, `data-desk-failed`).
- Add `flat_desk` to the T266 account export.
- Update SPEC §3 (the Casebook's two views), §6.3 (when the scene shows) and §7.4 (the column).

**Out**

- Changing what the Casebook shows, or the 2D layout itself beyond the overflow fixes.
- A flat view for any other three.js set piece (the snowed-in case file, the easel drawers). Revisit if asked.
- A signed-out toggle. Signed out there is no Desk or Casebook.

## Notes

- **Three.js area: Opus implementer.** Scene-interaction checks stay `@visual`; the overflow guard, the setting, the cookie, the attribute and the "no `three` request" check run in CI.
- **Art review: yes** for the type pages (`docs/tickets/ART-REVIEW.md`): NOT CLEAR if any page spills, a tile looks squeezed, or the type pages read differently from the other pages.
- The toggle switching views in place must not leak the WebGL context: going flat unmounts or stops the canvas as Activity hiding does (T249), and going back to 3D mounts it fresh.

## Acceptance criteria

- [ ] **AC1**: No Casebook page's content crosses its page's edge, including the type pages with long two-line names.
  - _Verify (e2e):_ the overflow spec passes on a seeded account with a solve in every type, at 1280 and 390. Screenshot of the "Each type" spread at the owner's 2426x1512 and at 1280x800, in Paper and Ink.
- [ ] **AC2**: The type footnote appears once, on the last type page.
  - _Verify (e2e):_ the spec counts one footnote across the type pages.
- [ ] **AC3**: With the flat view on, the Desk and `/casebook` show the 2D shelves and pages with motion still allowed, and no `three` chunk loads.
  - _Verify (e2e):_ turn the setting on, reload `/desk` and `/casebook`, expect the 2D layout and no response matching the three.js marker; a motion-safe animation elsewhere (the landing or a solve stamp) still runs.
- [ ] **AC4**: The on-page switch toggles the view without a reload flash, persists across reloads and devices (it is the account setting), and is hidden where the scene cannot show.
  - _Verify (e2e + db):_ press "Plain view" on `/casebook`, expect the 2D pages and `user.flat_desk = true`; reload, still flat; press "3D view", the book returns. Under reduced motion the "3D view" control is absent.
- [ ] **AC5**: `flat_desk` is in the account export and in settings.
  - _Verify (db + browser):_ the export test includes it; settings shows and saves it.
- [ ] **AC6**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ as the `@e2e.test` account on the preview, toggle the flat view on `/casebook`, then read-only `run_sql` on `preview/<branch>` shows `flat_desk = true`.
- [ ] **AC7**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
