---
id: T187
title: "Trail teaser: a public /snowed-in page with the premise, the suspects and the Room 12 engraving"
milestone: M9
epic: E13
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §5.3", "SPEC §6", "SPEC §7.4.4 (spot-difference)", "SPEC §7.7"]
skills: []
---

# T187: Trail teaser: a public /snowed-in page with the premise, the suspects and the Room 12 engraving

## Context

The Snowed-In Case (PLAN §3 M9) releases its first step six days before the Christmas special airs. The user wants the site to announce it from 5 December 2026, to gather interest before then; the show's producers see a private preview first, from about 2 December (T181). This is still the first M9 ticket, built and merged at once and shown to the public by date: it needs only the plot in `docs/research/snowed-in-case.md`, and it creates three things later tickets build on (the air-date constant, the route and the engraving).

## Scope

**In**

- **The air-date constant.** `src/config/trail.ts` with the tentative air date (`2026-12-25`) and a function giving the release date of step _n_ of 7 (the air date minus 7 − _n_ days). T179 adds the environment override and everything else.
- **The teaser date.** The same file holds the date the teaser becomes public, `2026-12-05`. On production before that date `/snowed-in` answers 404, the home and Desk cards and the nav entry do not render, and the sitemap omits the route. Outside production (`VERCEL_ENV` other than `production`, and local development) the teaser is always shown, so previews, which are protected, can be reviewed and sent to the producers.
- **Names.** The plot's names are placeholders. Check the hotel and each of the seven characters against real hotels and living or well-known people, change any that collide, and update the plot document. After this ticket the names are fixed, because they are public.
- **The engraving.** Choose the public-domain engraving for Room 12 (step 3's scene), record its source, artist, date and the holding institution's public-domain statement, prepare it with `scripts/dev/prepare-scene.ts` and add it to `src/puzzles/spot-difference/scenes.ts`. Only the unaltered original is used here; T183 makes the altered copy.
- **The teaser page, `/snowed-in`:**
  - the title and the premise, three or four sentences, ending on the forced door and the key inside the room;
  - the engraving as the main image, captioned as Room 12, with its credit;
  - the six suspects as a line-up of cards: name, role and their line from Mrs Quill's ledger, exactly as the plot's "Who" table gives them;
  - when it starts: "The first clue opens on 19 December", derived from the constant, and one line saying a new clue follows each day until the special airs;
  - a line that it is an unofficial fan piece with an original story.
- **Links to it:** a card on the signed-out home page and on the Desk, and a nav entry (`src/config/nav.ts`). `/snowed-in` in the sitemap, with page metadata and an Open Graph image in the house style built from the engraving.
- SPEC §3 (the route) and a first §5.3 "Trails" covering the teaser and the constant. T179 extends that section.

**Out**

- The step list, the lock and any puzzle (T179 onwards). The page says nothing about which puzzle types are coming.
- The reminder sign-up (T188). Leave an obvious place for it under the start date.
- The altered scene and its differences (T183).

## Notes

- **It is a murder; follow the plot's Tone section.** The death is stated once and plainly. No description of the body, no blood, no image of it, and no jokes or festive whimsy around it. The engraving shows a room, not a victim.
- **Give nothing away.** No fact, no elimination, no times, no ways in, nothing from "The why" or the summing-up (no Marrable story, no note, no weapon). The Colonel's sling may be mentioned, since the plot wants it seen early. Dr Maddox gets exactly the same weight as the other five; the order of the cards is alphabetical by surname.
- **The date can move.** The start date is always derived from the constant, never typed, and the page does not print the air date itself while it is unconfirmed. Follow the air-date rule in the README's M9 section.
- **Engraving rights:** public domain by age and by the holding institution's own statement, both. If nothing suitable is found the same day, ship the page without an image and report the candidates considered; do not lower the bar and do not hold the page.
- An engraved scene is a printed page and stays paper in the Ink theme (SPEC §6.3). The suspects' cards use the existing Card; no portraits, no generated artwork.
- The Open Graph image must not use the show's title card, logo or cast photographs.
- The page is static and session-independent: `use cache` with `cacheTag("puzzles")`, nothing behind `<Suspense>` except what the shell already has. The home and Desk cards must not add a cache variant per visitor.
- The date check sits inside cached reads (`cacheLife("hours")`, SPEC §7.7), so on production the teaser can appear up to an hour after London midnight on 5 December. That is accepted; do not add a revalidation. Make sure the 404 served before the date is not cached for longer than the `unpublished` profile allows.
- If the user moves the teaser date, it is a one-line change to the constant.

## Acceptance criteria

- [ ] **AC1**: The teaser page shows the premise, the engraving, six suspects and the start date.
  - _Verify (browser):_ `/snowed-in` signed out and signed in. Screenshots in both themes at 1280px and 390px.
- [ ] **AC2**: Nothing on the page gives away a fact.
  - _Verify (code):_ the report sets the page's full text beside the plot's "What each puzzle unlocks" table and confirms no row's content appears.
- [ ] **AC3**: The start date follows the constant.
  - _Verify (unit):_ Vitest: the date function gives 19 to 25 December 2026 for steps 1 to 7; with the constant changed to 31 December the page's text reads 25 December.
- [ ] **AC4**: The names are checked and the engraving's rights are documented.
  - _Verify (web + code):_ the report lists each name with the searches made and the result, and gives the engraving's source URL, artist, date and public-domain statement; the scene registry entry carries the credit and `sourceUrl`.
- [ ] **AC5**: The page is linked and shareable.
  - _Verify (browser + api):_ the home page, the Desk and the nav link to `/snowed-in`; `/sitemap.xml` lists it; `curl -s <preview-url>/snowed-in` contains `og:title`, `og:description` and an `og:image` URL that returns 200 with an image content type.
- [ ] **AC6**: The teaser is visible on the preview at once and on production only from the teaser date.
  - _Verify (unit + deploy):_ Vitest covers the visibility rule for production before the date, production on the date and a non-production environment. `vercel curl --yes --deployment <preview-url> /snowed-in` returns 200. After merge and before 5 December, `curl -s -o /dev/null -w "%{http_code}" https://ludwigpuzzles.com/snowed-in` returns 404, the production home page has no trail card and `/sitemap.xml` has no `/snowed-in` entry. If the ticket merges on or after 5 December, the same checks expect 200 and the card.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
