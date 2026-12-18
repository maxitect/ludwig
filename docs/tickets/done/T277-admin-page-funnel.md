---
id: T277
title: "One funnel per page in the owner dashboard: search impressions and clicks, page views, starts and solves side by side for every path"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T277: One funnel per page in the owner dashboard

## Context

The dashboard holds three histories that never meet: Search Console by page (`search_daily_pages`, T267), Web Analytics by path (`web_daily_paths`, T264) and our own play events by puzzle (`events`, `daily_event_counts`, T255). None of the first two has a visitor in it, so they cannot be joined to a person. They can be joined to each other by **path and day**, which answers the question the owner asks most: for this page, how many saw it in search, clicked, arrived, started and solved.

This is a read-only view. It adds no table and collects nothing new. T278 covers journeys of single visitors.

Read `src/lib/data/admin-search.ts`, `src/lib/data/admin-traffic.ts`, `src/lib/data/admin-puzzles.ts`, `src/lib/data/admin-window.ts`, `src/app/(app)/admin/search/page.tsx`, `docs/analytics.md` ("Where each figure lives") and SPEC §7.7 (Admin dashboard) first.

## Scope

**In**

- **`/admin/pages`**, in the admin navigation, under the same rules as every admin page: `requireAdmin()` in the data function, `notFound()` before any read for anyone else, `noindex`, nothing cached.
- **One row per path** over the chosen range (the existing `?range=` values), with: search impressions, search clicks, average position, visitors, page views, starts, solves. Click-through, start and solve rates are computed on read and never stored.
  - Search figures from `search_daily_pages`, traffic from `web_daily_paths`.
  - Starts and solves for a puzzle path (`/puzzles/<type>/<slug>`) from the events of that puzzle. A type page (`/puzzles/<type>`) and the two hubs show the sum for their type. Any other path shows a dash there.
- **Sorting and filtering.** Sort by any column; default by impressions. Filter to puzzle pages, type pages or everything else. The first 200 rows, like `/admin/feedback`.
- **A "seen but not clicked" list** above the table: paths with impressions, a first-page average position and a click-through below the site's own median for the range. This is the list T272 was written from, so the owner can see whether it shrinks.
- **A link from each puzzle row** to `/admin/puzzles/<type>/<slug>`, and the same seven figures on that page.
- **An honest caveat line on the page**, since the three sources do not line up exactly:
  - their days differ (Search Console's is Pacific Time, Web Analytics' is UTC, our events' is London), so the view shows range totals only, never a single day's funnel;
  - Search Console's final data is two to three days behind, so the range's last days have no search figures yet, and the page says up to which day they run;
  - Web Analytics keeps a day's top 100 paths, so a quiet page can have clicks and no views.
- **Errors.** A source that fails to load shows an error in place of its columns; the rest of the table still renders.
- `docs/analytics.md`: the query behind the view. SPEC §7.7: the page.

**Out**

- Anything per visitor or per account (T278).
- A chart per path over time. The day boundaries make a daily funnel misleading.
- Search queries per page. Google reports query and page separately at this grain.

## Notes

- **Public repo:** tests use made-up rows; no production figure goes in a tracked file, the report or the PR.
- Search Console stores a canonical-origin page as a path and any other host as a whole URL (see `search_daily_pages`). Join on the path form only and count the rest under an "other hosts" row.
- Query-string variants (`/puzzles/<type>?difficulty=N`) appear in Search Console as their own pages. Fold them into their path for this view.
- Read whole days from `daily_event_counts` where it has them and from `events` otherwise, as the other admin reads do, so nothing is counted twice.

## Acceptance criteria

- [ ] **AC1**: `/admin/pages` shows the seven figures per path for a range, joined on path, with rates computed on read.
  - _Verify (db):_ a db test seeds search, traffic and event rows for a puzzle path, a type page and an unrelated path, and asserts each row's figures, the type page's sum and the dashes.
- [ ] **AC2**: Query-string variants fold into their path, and other hosts are one row.
  - _Verify (db):_ the same test seeds `/puzzles/sudoku?difficulty=3` and a `www.` URL and asserts where each lands.
- [ ] **AC3**: The page states up to which day search figures run, and the three caveats.
  - _Verify (browser):_ open `/admin/pages` as an admin on a seeded local database and read the line. Screenshots in both themes at 1280px and 390px, with made-up data.
- [ ] **AC4**: A non-admin and a signed-out visitor get the not-found page, and the figures are in neither's HTML or RSC payload.
  - _Verify (browser):_ the existing admin access spec covers `/admin/pages`.
- [ ] **AC5**: One source failing leaves the others on screen.
  - _Verify (cli):_ a test makes the search read throw and expects an error state in its columns and the traffic and play figures present.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
