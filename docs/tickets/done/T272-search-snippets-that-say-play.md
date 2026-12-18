---
id: T272
title: "Search snippets that say what the page is: puzzle titles and descriptions that read as something to play, Christmas in the trail's title, and auth pages out of the index"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T272: Search snippets that say what the page is

## Context

Search Console (T267, `/admin/search`) shows which pages appear in results and how their snippets read. Three things to fix, noted on 2026-12-18:

- A puzzle whose title is also a common term (a reverse-chess puzzle named after a chess concept, a cipher puzzle named after its cipher) ranks on the first page for that term. The searcher wants a definition, and the snippet does not say the page is a puzzle to play, so they pass over it.
- People search for a Ludwig Christmas puzzle. `/snowed-in` ranks for it, but its title does not contain the word.
- `/sign-in` and other pages with nothing to offer a searcher appear in results.

T251 wrote the first descriptions. This ticket rewrites them from what the data shows. Read `docs/tickets/done/T251-search-basics.md`, `src/app/(app)/puzzles/[type]/[slug]/page.tsx` (`generateMetadata`), `src/app/(app)/puzzles/[type]/page.tsx`, `src/config/site.ts` (`fanSiteDescription`) and `src/app/(app)/snowed-in/page.tsx` first.

## Scope

**In**

- **Puzzle pages** (`/puzzles/<type>/<slug>`): the title and description say this is a puzzle and that it is played here.
  - Title: the puzzle's name, then its type as a puzzle to play. Today it is `<title> | <type name>`, which reads as an article about the term.
  - Description: opens with the action ("Play …" or "Solve …"), then one clause on what the type asks of the solver, then the fan-site line from `fanSiteDescription`. The first sentence must make sense alone, since results truncate.
  - A type name that starts with "The" must still read naturally in both.
- **Type pages** (`/puzzles/<type>`): the same treatment.
- **`/snowed-in`**: the page's metadata title says it is a Ludwig Christmas puzzle trail. Change the page metadata only. `SNOWED_IN_TITLE` stays as it is, because the launch posts (`src/config/trail-posts.ts`) and the page heading use it.
- **Auth pages** (`/sign-in`, `/sign-up`, password reset and verification): `robots: { index: false }`, and out of the sitemap if any is in it.
- **`/casebook`**: check what a signed-out crawler sees. If it is only a prompt to sign in, set `noindex`; if it has public content, leave it and give it a description that says what it is.
- **Filtered type pages** (`/puzzles/<type>?difficulty=N`): Search Console lists some as their own pages. Confirm the filtered URL renders a canonical link to the unfiltered path. Fix it if it does not; record the finding in the report if it does.
- Put the title and description wording in one helper beside `fanSiteDescription`, used by the puzzle page, the type page and their Open Graph cards' text, with a unit test.
- SPEC §7.7: one paragraph on the snippet rule.

**Out**

- New explainer pages. `/reverse-chess` and `/gears` already explain the show's puzzles.
- Structured data (JSON-LD).
- The printable pack page and its search wording (T274).

## Notes

- **Public repo:** no query strings with figures, impressions, clicks or positions in tracked files, the report or the PR. Say what the pattern is, not how big.
- **Decision taken for this ticket:** auth pages are removed from the index. They carry no content for a searcher.
- Titles are capped by the root layout's title template; check what it appends before choosing lengths.
- Nothing here can be measured on a preview. The owner reads `/admin/search` two to three weeks after the merge; Search Console's final data runs two to three days behind.

## Acceptance criteria

- [ ] **AC1**: A puzzle page's title and description say it is a puzzle to play, for a type whose name starts with "The" and for one that does not.
  - _Verify (cli):_ the helper's unit test covers both cases and a daily puzzle, and asserts the description's first sentence stands alone.
  - _Verify (browser):_ `pnpm build && pnpm start`, open one reverse-chess puzzle and one daily sudoku, and read `document.title` and the `meta[name=description]` content.
- [ ] **AC2**: `/snowed-in`'s title contains "Christmas", and the launch posts' text is unchanged.
  - _Verify (cli):_ `curl -s localhost:3000/snowed-in | grep -o '<title>[^<]*'` contains "Christmas"; the trail-posts tests pass unchanged.
- [ ] **AC3**: Auth pages are `noindex` and absent from the sitemap; `/casebook` follows the rule above.
  - _Verify (cli):_ `curl -s localhost:3000/sign-in | grep -o 'name="robots"[^>]*'` shows `noindex`; `curl -s localhost:3000/sitemap.xml` holds none of them. The report says what a signed-out request to `/casebook` returns and what was decided.
- [ ] **AC4**: A filtered type page's canonical is the unfiltered path.
  - _Verify (cli):_ `curl -s 'localhost:3000/puzzles/sudoku?difficulty=3' | grep -o 'rel="canonical"[^>]*'` ends in `/puzzles/sudoku`.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
