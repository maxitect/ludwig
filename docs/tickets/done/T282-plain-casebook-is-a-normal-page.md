---
id: T282
title: "The plain Casebook is a normal page: tiles, charts, categories and recent solves in one considered layout, not the book's pages in a grid (art review)"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3"]
skills: []
---

# T282: The plain Casebook is a normal page

## Context

T271 gave players a "Plain view" of the Desk and the Casebook. For the Casebook it shows the 3D book's printed pages laid out in a two-column grid. The user's verdict (2026-12-18): wrong. The pages are different heights, so the grid has holes (a tall "Solves" card beside a short "Activity" card with empty paper under it); every card carries three headings ("Week by week", "Solves", "Am I solving more over time?"); there is a contents page with page numbers for a page that has no pages; type is set in the book's fixed pixel sizes.

What it should be: the Casebook as it was before it became a book (T234), a normal web page that shows the player's figures and charts well. Sections, yes. A table of contents, running heads, folios, book-page cards, no.

Read SPEC §3 (Casebook) and §6.3, `docs/tickets/done/T234-*.md` and its report (the layout that worked), `docs/tickets/done/T271-*.md`, `src/components/casebook/` (`charts-view.tsx` is T234's chart grid and still exists; `book-pages.tsx` is the book's), `src/app/(marketing)/_components/casebook-stage.tsx`, `src/components/casebook/book-stage.tsx` and `docs/tickets/ART-REVIEW.md` first.

## Scope

**In**

- **One page, in T234's order:** stat tiles (current streak, longest streak, solved, this week, fastest solve), the charts, By category, Recent solves. With fewer than `CHARTS_MIN_SOLVES` solves, the fill-in line in place of the charts; with none, the empty state with a link to the Collection (not an empty bordered card: T271's handover noted one).
- **A layout that is designed, not poured:**
  - at `lg` and up, a grid whose rows are whole: cards in a row share a height, no card leaves a hole beside or under it, and wide charts (activity, speed) take the full width if that is what makes the rows whole. `ChartsView`'s arrangement is the starting point; change it where it leaves gaps;
  - under `lg`, one column;
  - the page's width, gutters and card style match the rest of the app's pages (the Collection, This Week), and the 2D charts keep their theme: Paper in Paper, Ink in Ink. The book's "always paper" rule belongs to the book only.
- **One heading per section.** Each chart card has its title and, where it helps, the one-line question under it. No kicker-title-question stacks, no "Continued" cards: Each type shows all types in one card (T234's "Show all" for a long list is fine).
- **No book furniture:** no contents list, no page numbers, no running heads, no endpaper, no `#contents` hash. Section anchors may stay (`#recent` and so on) so old links land somewhere sensible.
- **The same view wherever the book does not show:** the plain setting, reduced motion, no WebGL 2, a failed scene. One 2D Casebook, not two.
- **The book is untouched.** `casebookPages` keeps feeding the 3D book. If both views now need the same figures, share the data and the chart components, not the page markup.
- **Look at it.** The implementer renders the page with a seeded account that has real variety (at least 60 solves over several months and categories, and a second account with 2 solves, and one with none), screenshots it in both themes at 1440, 1280, 768 and 390 px, full page, and reads its own screenshots against the checklist in Notes before handing over. The reviewer runs `docs/tickets/ART-REVIEW.md` on fresh screenshots as an art director would: uneven cards, orphaned cards, cramped or stranded labels, or a layout that looks generated are NOT CLEAR.
- `e2e/casebook-flat.spec.ts` updated to the new page, with a layout check that fails on a ragged row (cards in one row differ in height by more than 1 px at 1280).
- SPEC §3 and §6.3: the plain Casebook described as a page.

**Out**

- The 3D book and its pages (T249, T271's overflow work).
- New figures or charts.
- The plain Desk's drawers (T283).

## Notes

- **Self-check before review** (each must be true in every screenshot): every row of cards is level top and bottom; nothing overflows or is clipped; no card is mostly empty; axis labels don't collide (the activity chart's month and weekday labels did in the plain view: "SEPT OCT", "MON" against the grid); the heading hierarchy reads h1, then one h2 per section; the page looks like it belongs to the same site as the Collection.
- The heatmap's label collisions may come from the book's size overrides (`chartClass` in `book-pages.tsx`) being applied outside the book. Check the charts at their own sizes first.
- No rounded corners, tokens only, as ever.
- `preview: true` so the user can judge it on the preview.

## Acceptance criteria

- [ ] **AC1**: With the plain setting on, `/casebook` is one page of tiles, charts, By category and Recent solves, with no contents list, page numbers, running heads or "Continued" cards.
  - _Verify (browser):_ aria snapshot of `/casebook` for the 60-solve account: one `h1`, one `h2` per section, no "Contents", no folio text. Full-page screenshots in both themes at 1440, 1280, 768 and 390 px.
- [ ] **AC2**: No ragged rows and no holes at any width.
  - _Verify (browser):_ the layout test in `e2e/casebook-flat.spec.ts` measures every card's box at 1440, 1280 and 1024: cards sharing a row share top and bottom within 1 px, and the gap under any card is the grid gap. Passes on desktop; one column asserted at 390.
- [ ] **AC3**: The few-solves and no-solves accounts get a complete, deliberate page.
  - _Verify (browser):_ screenshots of both at 1280 and 390, both themes; no empty bordered card.
- [ ] **AC4**: Reduced motion, no WebGL 2 and a failed scene show the same page as the plain setting.
  - _Verify (browser):_ the same aria snapshot under `reducedMotion: "reduce"` and under `withoutWebGL` (`e2e/helpers/webgl.ts`).
- [ ] **AC5**: The 3D book is unchanged.
  - _Verify (cli):_ `pnpm test:e2e:visual` runs `casebook-book`, `casebook-pages` and `casebook-pick-up` and they pass; a screenshot of the first spread matches `main`'s by eye, both in the report.
- [ ] **AC6**: Art review is CLEAR.
  - _Verify (browser):_ the reviewer's `ART-REVIEW.md` verdict on fresh screenshots (both themes, four widths, three accounts), with each finding and its fix.
- [ ] **AC7**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ a share link to the preview's `/casebook` with the plain setting on, for the user; the report says which account to look at.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
