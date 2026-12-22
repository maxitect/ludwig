---
id: T296
title: "Collection cards fit a phone: the New, Complete and count badges never push `/puzzles` wider than the screen"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6.7"]
skills: []
---

# T296: Collection cards fit a phone

## Context

On a phone, `/puzzles` scrolls sideways: a type card whose row holds the type's name, an "N new" badge and an "N published" badge is wider than the screen, and a signed-in "Complete" badge makes it wider still. The row is in `TypeCardBody` (`src/app/(app)/puzzles/page.tsx`): two nested flex rows that do not wrap, with badges that neither shrink nor break (`src/components/ui/badge.tsx`). Below `sm` the grid has no column template, so one wide card widens the whole page.

## Scope

**In**

- Below `sm`, the badges stack in a right-aligned column beside the name. They stack from the bottom up: the constant badge ("N published" or "Coming soon") stays on the bottom line, "N new" sits above it, and "Complete" above that. The badges keep their present size, type and padding: nothing about a badge itself changes.
- The grid column cannot grow past the screen (`grid-cols-1`, `min-w-0` on the name), so no content can widen the page again. A long one-word name ("Pictogram", "Difference") still fits beside the badges at 360px.
- The Complete badge streams in after load; the card must not jump sideways or change height abruptly when it arrives.
- Check the same row wherever the card body is reused (category pages, the Desk's plain view, quick-play kinds) and fix it there if it shares the fault.
- A width guard in e2e, in the pattern of `e2e/spot-difference-mobile.spec.ts`.

**Out**

- Restyling the cards, or changing the badges' size or style in any way.
- Changing what counts as new.

## Acceptance criteria

- [ ] **AC1**: `/puzzles` never scrolls sideways at 360px or 390px, signed out and signed in, with all three badges on one card.
  - _Verify (browser):_ A spec seeds a type with a new puzzle and a signed-in account that has completed a type with a new puzzle, then asserts `document.documentElement.scrollWidth <= innerWidth` at 360 and 390px, on the mobile and iphone projects. Screenshots in both themes at 390px and 1280px.
- [ ] **AC2**: Every badge is fully inside its card, none overlaps the name or the favourite button, the constant badge is the lowest with "N new" above it, and each badge's size is what it is on `main`.
  - _Verify (browser):_ Bounding boxes of each badge lie within the card's; no two intersect; the badges share a right edge and their vertical order is Complete, new, published from the top; each badge's height and font size equal `main`'s.
- [ ] **AC3**: The Complete badge arriving causes no layout shift beyond the card's own row.
  - _Verify (browser):_ CLS on `/puzzles` signed in stays under 0.01 at 390px.
- [ ] **AC4**: The desktop layout is unchanged.
  - _Verify (browser):_ Screenshot at 1280px matches `main` for the same seeded state.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
