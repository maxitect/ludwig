---
id: T305
title: "Search answers what people ask: a page for \"what is a Ludwig puzzle\", a trail snippet that gets the click, and puzzle pages that say they are puzzles"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T305: Search answers what people ask

## Context

Search brings visitors almost only on the site's own name. The rest of what Search Console shows falls into three kinds, none of which the site answers well:

- People ask what the show's puzzles are, whether there is a book of them, and where to play them. No page answers that; the home page ranks for it by default.
- The trail's page is shown near the top for Christmas searches about the show and is not clicked.
- One Reverse Chess puzzle is shown often for a chess term that happens to be its title, to people who want a definition, and is never clicked. Other puzzle pages named after common terms are in the same position.

## Scope

**In**

- **A page that answers the question**, linked from the About page and the footer: what the puzzles in the show are (reverse chess, the gear puzzle, the cryptics), that this is an unofficial fan site where they can be played free, what else is here, and an honest line on the book question (say what exists and that this site is not it; check before writing). Short, written to be read, with links into the two flagship hubs and the Collection. FAQ structured data if the page is in question-and-answer form.
- **The trail's snippet.** Rewrite the description of `/snowed-in` so the result says, in the first hundred characters, that it is a free Christmas mystery in seven puzzles for fans of the show, playable now. Check the title against the queries it is shown for.
- **Puzzle pages named after a common term.** Find them from the data (pages shown often, at a good position, with no clicks, whose title is a general term). For each, the title and description lead with what the page is, a puzzle to solve, with the term second. Where the term is one a visitor might want explained (a chess term), one sentence on the page says what it means, so the visit is not wasted.
- **Queries with no page.** List the queries the site is shown for and cannot answer; propose, in the report and in words only, which deserve a page.
- The sitemap and internal links include the new page.

**Out**

- Link building or outreach of any kind.
- Changing puzzle titles.
- Paid search.

## Notes

- Queries and counts are figures: the findings go in `.private/`, and this ticket's report names pages and changes, not queries with numbers.
- T272 wrote the present snippets; read its report first and keep what it settled.
- Search Console is two to three days behind and a snippet takes days to change in results; the report says what to read, and when, to judge the effect.

## Acceptance criteria

- [ ] **AC1**: The new page exists, answers the questions in plain words, is linked from About and the footer, and is in the sitemap.
  - _Verify (browser):_ The page at 1280px and 390px in both themes; the links from About and the footer.
  - _Verify (api):_ `curl` the local `sitemap.xml` and the page; the title, description and canonical are set, and any structured data parses.
- [ ] **AC2**: `/snowed-in`'s description says what it is and that it is free and playable, within its first hundred characters.
  - _Verify (unit):_ The metadata test asserts the text.
- [ ] **AC3**: Each puzzle page found leads its title and description with what it is, and explains its term in a sentence where one is due.
  - _Verify (unit):_ A test on the metadata builder for the pages listed in the report.
- [ ] **AC4**: The report lists the pages changed and how the effect will be read, with no query counts in any tracked file.
  - _Verify (code):_ `git diff origin/main | grep -nE "[0-9]+ (clicks|impressions)"` has no hit.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
