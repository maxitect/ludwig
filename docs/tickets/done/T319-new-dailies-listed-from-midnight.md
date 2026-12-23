---
id: T319
title: "New dailies are listed from midnight: `/puzzles`, the type pages and `/gears` show the day's list to the first visitor after 00:00 London"
milestone: M11
epic: E15
depends_on: ["T313"]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.7"]
skills: []
---

# T319: New dailies are listed from midnight

## Context

T223 gave the lists that include dailies a cache life that ends at London midnight (`untilLondonMidnight`). T313's review found that this is not enough on Vercel. At 00:24 on 23 December, production served `/puzzles/<type>` from its build-time copy with the 22 December daily on it, 24 minutes past its `expire`; the next request had the 23rd. `/gears` did the same. It happens when nothing has rebuilt the page since the last deploy, so it is most likely on the quiet nights and just after a merge.

`/puzzles` and `/gears` also read data cached for an hour, so a page rebuilt late in the evening can keep the old list for longer.

T313 fixed the same gap on the trail's pages. Its report explains the method and the evidence: cached reads keyed by the London day, read again at request time, with the prerendered part as the fallback so nothing moves.

## Scope

**In**

- `/puzzles`, `/puzzles/[type]` and `/gears` show the right day's dailies, counts, New markers and daily links to the first visitor after London midnight, even when the old shell is served.
- The day is an argument of the cached read, so a day's list is read from Postgres once per server instance and day, never per visit.
- Every other user of `untilLondonMidnight`, and every page that lists a daily, is checked for the same gap (quick play, `/this-week`, `/print`, the Desk's Today shelf, the sitemap). List each in the report with what was decided, and change only those that can show yesterday's state.
- `docs/SPEC.md` where it says how dailies reach their shelf.

**Out**

- The trail's pages (T313).
- A tab left open across midnight.
- A cron, a site-wide purge or a short cache life to force a rebuild: T172 rules them out.

## Notes

- Read T172's, T223's and T313's reports first. Hobby allows 200K ISR writes a cycle.
- `/puzzles` and the type pages are large lists and the busiest entry pages from search. Stream only what changes with the day, keep the list itself in the prerendered HTML for crawlers, and send no list twice if a smaller part will do.
- No layout shift (T173, T189): the prerendered list is the fallback.

## Acceptance criteria

- [ ] **AC1**: The first load after midnight shows the new day's daily on `/puzzles/<type>` for one generated and one authored daily type, and on `/gears`, when the page was last built the evening before.
  - _Verify (browser):_ a production build with the server clock moved, by T313's method, at 23:00 and 00:01, with the old shell served. The report shows the same check failing on `main`.
- [ ] **AC2**: Counts and New markers on `/puzzles` match the day.
  - _Verify (browser):_ the same two times.
- [ ] **AC3**: No visit queries Postgres once a day's list is cached, and no route regenerates more often than before.
  - _Verify (db):_ `pg_stat_statements` or the query log over three visits each.
  - _Verify (cli):_ the `pnpm build` route table before and after.
- [ ] **AC4**: CLS is under 0.01 on the three pages at 390 and 1280, and the page weight does not grow by more than the streamed part. The list is in the HTML without JavaScript.
  - _Verify (browser):_ measured before and after; one load with JavaScript off.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
