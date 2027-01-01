---
id: T340
title: "Search Console: ask Google to index the main pages, a batch a day, then check what it did (the user does this by hand; every session reminds them)"
milestone: M13
epic: E17
depends_on: [T285]
migrations: false
requires_human: true
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T340: Ask Google to index the main pages

## Context

Most of the site's pages are not in Google's index (T285). Nothing is broken: Google reads the sitemap every day, and a live test on 31 December 2026 showed that it can open our pages. The site is new, and Google visits few of its pages. Asking for the main pages by hand is the quickest nudge. Search Console allows only a few requests a day, and no program may make them, so the user does it.

**For any agent that reads this:** at the start of a session with the user, remind them of the next open step below, in one or two lines, with the addresses to paste. Do not remind them during an unattended run. When they say that a step is done, tick it here with the date.

## How to do it

1. Open <https://search.google.com/search-console> and choose `ludwigpuzzles.com`.
2. Paste an address into "Inspect any URL" at the top and press Enter.
3. If it says "URL is on Google", go to the next one. If not, click **Request indexing** and wait for "Indexing requested".
4. If it says that the quota is exceeded, stop. Carry on the next day from the same address.

Ask once for each page. Asking again changes nothing, and the sitemap does not need sending again.

## Steps

- [x] **Batch 1** (31 December 2026): `/ludwig-puzzles`, `/puzzles/reverse-chess`, `/puzzles/sudoku`, `/puzzles/anagram`, `/puzzles/word-search`, `/puzzles/logic-grid`, `/puzzles/nonogram`, `/puzzles/kakuro`, `/puzzles/rota`, `/about/how-its-made`, `/puzzles/scene-difference`, `/puzzles/spot-difference`. The quota ran out at `/puzzles/word-ladder`.
- [x] **Batch 2** (1 January 2027): `/puzzles/word-ladder`, `/puzzles/acrostic`, `/puzzles/caesar`, `/puzzles/gear-train`, `/puzzles/detective-scene`, `/puzzles/word-wheel`, `/puzzles/futoshiki`, `/print`.
- [x] **Batch 3, first part** (1 January 2027): `/puzzles/odd-one-out`, `/puzzles/keyword`, `/puzzles/pictogram-cipher`. The quota ran out at `/puzzles/fillomino`, which was not requested.
- [ ] **Batch 3, the rest** (from 2 January 2027):

  ```
  https://ludwigpuzzles.com/puzzles/fillomino
  https://ludwigpuzzles.com/puzzles/norinori
  https://ludwigpuzzles.com/puzzles/railroad
  https://ludwigpuzzles.com/puzzles/reflections
  https://ludwigpuzzles.com/puzzles/cctv-maze
  https://ludwigpuzzles.com/puzzles/circle9
  https://ludwigpuzzles.com/puzzles/troix
  ```

- [x] **Notifications** (1 January 2027): five messages, 11 to 20 December, none about security or a manual action. Two welcome messages; one new owner, which is our own import's service account (T267); two lists of reasons why some addresses are not indexed (duplicate without a canonical, `noindex`, redirect, `robots.txt`, alternative page with a canonical). No sitemap page has any of those five reasons in `search_index_pages`, so nothing needs a ticket.
- [ ] **Two weeks later** (from 15 January 2027). An agent reads `/admin/search`, or `search_index_pages` on Neon `main` with one read-only query, and says which of these pages are now indexed and which Google visited and left out. Each page is checked about once a week, so look at the date of the check as well.

## Out

- Single puzzle pages. There are hundreds, and Google finds them through the sitemap and the type pages.
- `/puzzles/accusation`, which holds one puzzle from a finished trail.
- New pages or new text. If Google visits a page and leaves it out, that is a finding for a ticket of its own.

## Notes

- The index figures stay out of the repository. They go in `.private/`, and the report says only which pages are in.

## Acceptance criteria

- [ ] **AC1** (human): Every address in batches 1 to 3 has been requested, or was already on Google.
  - _Verify (cli):_ the steps above are ticked, with dates.
- [x] **AC2** (human): The notifications have been read, and anything that matters has been handed on.
  - _Verify (cli):_ the step is ticked, with one line on what they said.
- [ ] **AC3**: Two weeks on, the report names the pages that are in the index and those that are not, and says whether anything needs a ticket.
  - _Verify (cli):_ `docs/tickets/reports/T340.md`, with no figures.
