---
id: T203
title: "Quick play entry points: a Play button in the header, kinds on the Collection, type pages, the Desk and home-screen shortcuts"
milestone: M10
epic: E14
depends_on: [T202]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §3", "SPEC §6.4", "SPEC §6.7", "docs/research/quick-play.md"]
skills: []
---

# T203: Quick play entry points

## Context

T202 built `/play` and `/play/[kind]`. Nothing links to them yet. This ticket puts the way in where a visitor already looks, so that starting a puzzle is one press from any page (research §5.4). The library stays as it is: these are additions beside it (research §3).

## Scope

**In**

Every entry point is a plain `<Link prefetch={false}>` to `/play` or `/play/<kind>`. Labels and kinds come from `src/config/quick-play.ts`; no list of kinds is written twice.

- **Header** (`src/components/shell/site-header.tsx`): a "Play" button, the default `Button` variant, linking to `/play`. It is in the header bar itself at every width, not inside the mobile nav sheet, so it is one press away on a phone. Both layouts that render `SiteHeader` get it (the landing included).
- **The Collection** (`/puzzles`): under the page credit and above the first category, a strip with "Play anything" (default variant) and the five kinds (secondary variant), with a short line saying what they do ("Start a puzzle you have not solved. We pick.").
- **Type pages** (`/puzzles/[type]`): one button beside the difficulty filter, "Play one", linking to `/play/<type>`. Not shown when the type has no published puzzle.
- **The Desk:** "Play anything" in the Continue shelf, in its heading row and in its empty state.
- **PWA manifest** (`src/app/manifest.ts`): `shortcuts` for Play anything, Crossword and Sudoku.
- **SPEC §3:** the header description and the page descriptions gain the new buttons; §6.7 if the phone header's contents are listed there.
- **Tests:** extend `e2e/smoke.spec.ts` or add to `e2e/quick-play.spec.ts`: each entry point exists and leads to a solve page.

**Out**

- The solved-footer button (T204).
- A call to action inside the landing's title sequence. The header button covers the landing, and the sequence is guarded by the `@visual` specs.
- Hub pages (`/reverse-chess`, `/gears`), which already lead with their own puzzles.
- Changing the nav links or their order.

## Notes

- **Header room at 390px:** wordmark (6rem), Play, the account slot (`min-w-28`) and the menu button must sit on one row with no wrap and no overlap, signed in and signed out. If they do not fit, shrink the Play button's padding or the account slot's minimum on small screens; do not move Play into the sheet.
- The header is hidden in touch solve mode (`group-has-[[data-solve-page]]/body:touch:hidden`); nothing to do there.
- The header must not shift when the account slot streams in (`e2e/footer-layout-shift.spec.ts`, T189).
- This ticket touches the shell, so the ticket gate runs `landing-walls.spec.ts` and `desktop-layout.spec.ts` (INSTRUCTIONS §2.1). Both must be in the Gates line.
- Design system: tokens only, no rounded corners (`.claude/rules/design-system.md`). Tap targets at least 44px under `touch` (T117).
- Manifest shortcuts: `MetadataRoute.Manifest` in `node_modules/next/dist/docs/`; reuse the existing icons.
- **Kind labels use the plain name** (user, 2026-12-02): a type-key kind is labelled from its key ("Word search", "Gears"), as T202 built it, not the type's display name ("The Fob-Off", "The Gear Puzzle"). Type-page Play buttons follow the same rule.

## Acceptance criteria

- [ ] **AC1**: The header has a Play button on every page with the site header, at every width, and it starts a puzzle.
  - _Verify (browser):_ at 1280px and 390px, on `/`, `/puzzles`, `/this-week` and `/about`, signed out and signed in, a link named "Play" is visible in the header without opening the menu; clicking it ends on a `/puzzles/<type>/<slug>` solve page. No console errors.
- [ ] **AC2**: The header fits on one row at 390px in both themes, signed in and signed out.
  - _Verify (browser):_ screenshots of the header at 390px and 1280px in Paper and Ink, signed out and signed in; the header's height at 390px equals its height before this ticket, and no element overlaps another (bounding boxes do not intersect).
- [ ] **AC3**: The Collection offers "Play anything" and the five kinds above the categories.
  - _Verify (browser):_ on `/puzzles` the strip precedes the first category heading in DOM order; it has six links whose hrefs are `/play` and the five `/play/<kind>` routes from the config; clicking "Crossword" ends on a crossword solve page. Screenshots in both themes at 1280px and 390px.
- [ ] **AC4**: A type page has a "Play one" button for that type.
  - _Verify (browser):_ on `/puzzles/kakuro`, the link's href is `/play/kakuro` and clicking it ends on a kakuro solve page.
- [ ] **AC5**: The Desk's Continue shelf offers "Play anything", with and without attempts in progress.
  - _Verify (browser):_ a fresh sign-up sees it in the empty state; after saving state in one puzzle, it is in the shelf's heading row. Screenshots in both themes at 1280px and 390px.
- [ ] **AC6**: The manifest lists the three shortcuts.
  - _Verify (api):_ `curl -s http://localhost:<port>/manifest.webmanifest` has a `shortcuts` array with urls `/play`, `/play/crossword` and `/play/sudoku`.
- [ ] **AC7**: No link to `/play` is prefetched.
  - _Verify (browser):_ load `/puzzles` on the production build and record requests for five seconds: none has a URL starting `/play`.
- [ ] **AC8**: Accessibility and layout guards still pass.
  - _Verify (cli):_ `e2e/a11y.spec.ts` and `e2e/footer-layout-shift.spec.ts` pass on the desktop, mobile and iphone projects.
- [ ] **AC9**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`, with `landing-walls.spec.ts` and `desktop-layout.spec.ts` among the e2e specs run.
