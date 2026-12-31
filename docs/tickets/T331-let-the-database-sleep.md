---
id: T331
title: "Let the database sleep: find what keeps Neon's compute awake, and cut it until a month fits the Free allowance"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §7.3", "SPEC §7.7"]
skills: []
---

# T331: Let the database sleep

## Context

Production lost its database on 29 December 2026 because the month's Free compute allowance ran out (T330). The project is on Launch for now, and the plan is to go back to Free in January 2027. That works if January is quieter than December, or if the database sleeps more.

Free gives 100 CU-hours a month. Compute sleeps after 5 minutes without a query, which Free cannot change, and uses at least 0.25 CU while awake. So the allowance is about **13 awake hours a day**. What costs is not the number of queries but how they are spread: one small query every five minutes keeps the database awake all day.

**December was a busy month.** The trail ran, and the allowance lasted until the 29th, so a slightly quieter month may fit with no change at all. Measure a normal January week first. If it meets AC2's target as it is, do only the cheap fixes and the script, and say so in the report.

A first look on 30 December (figures in `.private/T331-neon-compute.md`) found:

- The paid plan is not keeping the database awake: it still suspends after about 5 idle minutes, as it did on Free.
- It is all production; no preview branch exists.
- Compute stays at its smallest size, so slow queries are not the problem.
- Analytics writes account for well under half of the awake time. Most of it comes from something else, probably reads by visitors and crawlers.

## Scope

**In**

- **Find the causes.** For at least one full day, attribute awake time to what woke the database or kept it awake: cached reads refreshing, first visits to pages that were not prerendered, session and account reads, play (checks and saves), analytics writes, crons, crawlers. Rank them by the awake time that would go if each were removed alone, not by query count.
- **Fix the largest first**, until the target below is met. Likely candidates, to be confirmed by the measurement:
  - **Reads that refresh hourly.** `getPuzzleSummary`, `getPuzzleForPlay` and `getPuzzleLock` use the `hours` profile, for every puzzle separately, though content changes only with a deploy or at London midnight. A longer life, ending at midnight only where a date matters, would remove most refreshes. It also keeps more pages up in an outage (T330).
  - **Crawlers** walking the puzzle pages and share cards at a steady pace, each visit refreshing a stale page.
  - **Analytics that do not coincide with play.** T255 left out page views because each write keeps Neon awake. Journeys (T278), app launches (T309) and prompts (T306) came later and write outside play. Send them with a play event or at the end of a visit where nothing the dashboard shows is lost.
- **A check the owner can repeat.** A script in `scripts/dev/` that prints the month's CU-hours so far and the date the allowance would run out at the current rate. It reads Neon's API with the existing `neonctl` login. T330's outage section links to it.
- SPEC §7.3 and §7.7: the new cache lives, the awake-time budget, and the rule that a new background write or a short cache life must be weighed against it.

**Out**

- What visitors see when the database is down: T330.
- Moving analytics or rate limits to another store, or changing supplier. If the target cannot be met without that, say so in the report with the figures and stop.
- Dropping any figure from `/admin`. If a saving needs it, put the choice to the user.
- Changing the plan. The user does that, in Vercel.

## Notes

- **Figures stay out of the repo.** It is public. Usage and traffic numbers go in `.private/`; the ticket's report says only whether each target was met.
- **How to measure.** `pg_stat_statements` is not installed, and adding it to production needs the user's approval. Without it: Neon's operations list shows each start and suspend, `get_branch_consumption` gives hourly compute on a paid plan, `events.occurred_at` gives the analytics writes, and Vercel's runtime logs show requests, for an hour at most on Hobby. Measure while still on Launch, since Free has no hourly consumption.
- Do not add per-query logging that itself writes to the database.
- **ISR writes are the other budget** (T172). A longer cache life lowers both; check that no change here raises them.
- Unpublished puzzles must still 404 and dailies must still appear at London midnight (`untilLondonMidnight`, the `unpublished` profile, `isDueOn`).
- `use cache` may be held per server instance rather than shared, so a long life can still mean a query on each cold start. Check what production does before relying on it.
- Keep the 5-minute session cookie cache unless the measurement points at it. Lengthening it delays how soon a revoked session stops working on read-only pages.

## Acceptance criteria

- [ ] **AC1**: The causes of awake time over at least one full day are ranked, and add up to most of the measured total.
  - _Verify (cli):_ the table in `.private/T331-neon-compute.md`, with the queries and commands that made it.
- [ ] **AC2**: For seven days in a row, after the deploy or before it if nothing needed fixing, production uses at most 2.6 CU-hours a day on average, which leaves a fifth of the Free allowance spare in a 31-day month.
  - _Verify (deploy):_ Neon MCP `get_branch_consumption`, daily, or the new script. If traffic fell over the same week, the report says how much of the drop is owed to it.
- [ ] **AC3**: Dailies still appear at London midnight, an unpublished puzzle is still a 404, and a content change still shows after a deploy.
  - _Verify (db):_ the existing catalogue, this-week and quick-play tests pass, with cases for any changed cache life.
  - _Verify (deploy):_ on production after midnight, the new daily is on its shelf and on `/this-week`.
- [ ] **AC4**: `/admin` shows the same figures for a day recorded after the change as the raw rows give.
  - _Verify (db):_ T325's checks pass.
- [ ] **AC5**: ISR writes per day are no higher than before.
  - _Verify (deploy):_ Vercel's usage page for the week before and after; figures in `.private/`.
- [ ] **AC6**: The script prints the month's compute so far and the run-out date.
  - _Verify (cli):_ run it, and compare with the Neon console.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
