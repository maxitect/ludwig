---
id: T213
title: "Puzzle cards: paper with the puzzle's preview, and the blue book cover retired"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.2", "SPEC §6.4"]
skills: []
---

# T213: Paper puzzle cards with previews

## Context

User request (2026-12-02): the blue puzzle cards are too much colour, and the blue matches nothing else in a UI that is ink, paper and one red. The Collection's type cards already show the better pattern: a paper card, a large preview drawn by the puzzle's own renderer, the title and one badge. This ticket makes every card that uses `variant="book"` follow it and removes the variant.

## Scope

**In**

- **One puzzle card.** Lift `PuzzleCard` out of `src/app/(marketing)/_components/desk.tsx` into `src/components/puzzle/puzzle-card.tsx`: the default `Card`, a `PuzzleThumbnail` across the top at the card's full width, then the title link (the whole card is the target, as now), the type name and note, the difficulty badge and the Solved badge. It takes the puzzle's `typeKey` and `id` for the thumbnail.
- **Callers.** The Desk's Continue, Today, This week and Recommended shelves, the `/this-week` page's current pair and the Gears hub card (`src/app/(app)/gears/page.tsx:150`) use it. The Desk's favourites are type cards: use `TypeThumbnail` and the default `Card`, as the Collection does. Data access functions that feed these shelves select `id` and the type key where they do not already.
- **Volumes** on `/puzzles/[type]`: the default `Card`, no preview (a volume is not one puzzle).
- **Red, sparingly.** The card rests on the `--cast` shadow. On hover and on keyboard focus the cast turns `blood` on Paper. On Ink `blood` on `ink` is too dark to see: use `ludwig-red` there. That is the only red on the card.
- **Retire the variant.** Remove `book` from `cardVariants` and every `group-data-[variant=book]` class in `src/components/ui/card.tsx`. Update the kitchen sink.
- **Docs.** SPEC §6.2 (`--book-blue` is for focus rings only), §6.4 (the Card row) and §11's accent line; `.claude/rules/design-system.md`.

**Out**

- The focus ring colour. It stays `book-blue` here; changing it touches every focusable element and needs its own contrast check.
- Removing the `--color-book-blue` token and the three.js palette's `book` entry (T215 removes the scene's blue notebook).
- The Desk hero (T214, T215).

## Notes

- `PuzzleThumbnail` fetches the payload per card inside its own `Suspense`. The Recommended shelf already does this for six cards; Continue and Today add a few more. Check the Desk's query count before and after and keep `getPuzzlePayload` cached as it is.
- The thumbnail frame is `paper-sheet` and stays paper in Ink, so a card in Ink is an ink panel holding a paper sheet. That is the intended look (the Collection does it today).
- T203 adds "Play anything" to the Continue shelf. Whichever ticket lands second rebases; the button is in the shelf's heading row and empty state, not in the card.
- `e2e/desk.spec.ts`, `e2e/favourites.spec.ts` and `e2e/a11y.spec.ts` select cards; update selectors that rely on `data-variant="book"`.

## Acceptance criteria

- [ ] **AC1**: No card on the site has a blue fill.
  - _Verify (cli):_ `grep -rn 'variant="book"\|variant=book\|bg-book-blue' src` returns nothing.
- [ ] **AC2**: Every puzzle card on the Desk shows that puzzle's preview.
  - _Verify (browser):_ as a user with one puzzle in progress, on a day with dailies, each card in Continue, Today, This week and Recommended contains an `svg` inside a `paper-sheet` frame, and the preview matches the puzzle's starting state on its solve page. Screenshots in Paper and Ink at 1280px and 390px.
- [ ] **AC3**: `/this-week`, the Gears hub and a type page with volumes use the paper card.
  - _Verify (browser):_ screenshots of each in both themes at 1280px and 390px; no blue surface.
- [ ] **AC4**: The cast turns red on hover and on keyboard focus, in both themes, and is visible against the page.
  - _Verify (browser):_ hover a card and Tab to a card in Paper and in Ink; the computed `box-shadow` colour is `blood` on Paper and `ludwig-red` on Ink. Screenshots of both states.
- [ ] **AC5**: The Desk does not get slower.
  - _Verify (cli):_ `pnpm perf:lighthouse` on the signed-in Desk is within run-to-run noise of `main` (performance and LCP, median of five).
- [ ] **AC6**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ a share link to the preview's `/desk` and `/this-week`, signed in with an `@e2e.test` account; screenshots in both themes.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
