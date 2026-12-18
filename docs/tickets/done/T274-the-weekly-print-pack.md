---
id: T274
title: "The weekly print pack: a /print page that prints this week's puzzles in one go, one per page"
milestone: M13
epic: E17
depends_on: ["T273"]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4", "SPEC §7.7"]
skills: []
---

# T274: The weekly print pack

## Context

T273 makes one puzzle print. A solver who wants paper wants several at once. This ticket adds one public page: the week's printable puzzles as a single print job.

Read `docs/tickets/done/T273-print-a-puzzle.md` and its report, `src/lib/data/weekly.ts`, `src/app/(app)/this-week/page.tsx`, `src/app/sitemap.ts` and `src/config/go-tags.ts` first.

## Scope

**In**

- **`/print`**: a public, static page.
  - On screen: a short introduction (free, unofficial, print and solve on paper, check answers on the site), the list of puzzles in this week's pack with type and difficulty, and one "Print this week's pack" button that calls `window.print()`.
  - In print: a cover page (the pack's title, the week, the fan-site line), then one puzzle per page, each exactly as T273 prints it. `break-after: page` between them.
  - The pack is this week's set from `src/lib/data/weekly.ts`, limited to `PRINTABLE_TYPES`. If fewer than four of the week's puzzles are printable, fill up to six with the week's newest printable dailies.
  - Each printed puzzle's footer address is a tagged link, `/go/print?to=<puzzle path>`, so a solver who types it in to check an answer is counted. Add `print` to `GO_TAGS`.
- **Rendering.** Each pack puzzle is drawn by the same component T273 prints, in its as-set state with no solver chrome. No answer is loaded, and no attempt state is read, so the page is the same for every visitor.
- **Caching.** Session-independent: `use cache` with the `puzzles` tag and the weekly read's existing cache profile, so it regenerates when the week changes and not otherwise. One static page, no per-visitor variant, no query-string variant.
- **Finding it.** A "Print" link in the site footer and on `/puzzles`, a sitemap entry, and metadata that says plainly what it is: free printable puzzles from an unofficial fan site, a new pack each week.
- **Counting it.** A `printed` event (T273) fires per pack print, tied to no puzzle. If the `events` trigger cannot take a `printed` row without a puzzle, count the pack by its `/print` page views and the `/go/print` views instead, and do not change the trigger for this.
- SPEC §4 for the page, §7.7 for the tag and the caching; `docs/analytics.md` for the query that counts `/go/print`.

**Out**

- An archive of past packs, or packs by type or difficulty. Revisit once the first pack has been counted for a few weeks.
- A printed answer page. Answers stay on the site; that is what brings a paper solver back.
- A downloadable PDF file kept in storage.

## Notes

- **Decision taken for this ticket:** the pack is never called a "book", in the page's text or its metadata, and the page says it is unofficial. The site must not read as a product or be mistaken for one.
- A page that mounts several solver components can be heavy. Render them as Server Components where the type allows, and check the page's weight with `pnpm perf:lighthouse` after adding `/print` to its URL list.
- `preview: true` because the page adds a route with its own caching.

## Acceptance criteria

- [ ] **AC1**: `/print` prints a cover and then one puzzle per page, each on one A4 page, with no site chrome and no player state.
  - _Verify (browser):_ `page.pdf({ format: "A4" })` on `/print` has exactly one more page than the pack has puzzles; print-media screenshots of the cover and two puzzles go in the report.
- [ ] **AC2**: The pack holds only printable types, between four and six puzzles, and changes with the week.
  - _Verify (db):_ a db test seeds two weeks and asserts the pack's contents for each, including the fill-up rule when the week is short of printable puzzles.
- [ ] **AC3**: The page is static and the same for every visitor.
  - _Verify (cli):_ `pnpm build` lists `/print` as prerendered; a signed-in and a signed-out request return the same HTML body.
- [ ] **AC4**: Every printed footer address is a `/go/print` link that forwards to its puzzle, and `/print` is in the sitemap.
  - _Verify (browser):_ open one footer address and land on the puzzle.
  - _Verify (cli):_ `curl -s localhost:3000/sitemap.xml | grep /print`.
- [ ] **AC5**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ `vercel curl --yes --deployment <preview-url> /print` returns 200 with the pack's puzzle titles in the HTML.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
