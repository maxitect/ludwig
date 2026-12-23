---
id: T313
title: "The trail opens at midnight: `/snowed-in` shows a new clue from 00:00 London on its day, not up to an hour or more later"
milestone: M9
epic: E1
depends_on: ["T312"]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.3"]
skills: []
---

# T313: The trail opens at midnight

## Context

A trail clue opens at 00:00 London, but the landing's data is cached for an hour (`getTrailSteps` and `getTrailToday` in `src/lib/data/trail.ts`, `cacheLife("hours")`). T312's review reproduced the result with the server clock moved: at 00:10 on 23 December a player who had solved every open clue still read "The fourth clue opens on 23 December" and could not play it from the page. On a quiet night the first visitor after the hour can also be served the old page. The clues still to open are on 24, 25 and 26 December, so this is worth having before midnight on 23 December.

The dailies had the same problem and T223 solved it: `untilLondonMidnight` in `src/utils/london-time.ts` is a cache profile that ends at the next London midnight.

## Scope

**In**

- `getTrailSteps` and `getTrailToday` use `cacheLife(untilLondonMidnight(new Date()))`, so they end together at midnight.
- Every other read that decides what the trail shows on a day is checked the same way (the Desk's case file, the home and Desk cards, the solve page's next-step link, `/this-week`, the reminder and post crons), and changed only where it can show yesterday's state after midnight. List each one, and what was decided, in the report.
- The comment on `getTrailSteps` that says `released` can lag by up to an hour is corrected, and so is SPEC if it says the same.

- **One CI fix, in its own commit (from T312's merge).** A push followed at once by `gh pr ready` starts two runs in one concurrency group, and the draft's empty run can cancel the real one: `all-checks` then reads as failed (runs 51190434533 and 51190434693, both at 22:48:42). A draft's run gets a concurrency group of its own in `.github/workflows/ci.yml`, so it can never cancel a ready one.

**Out**

- A tab left open across midnight. It shows the new clue on the next load.
- `isTrailTeaserOpen` and `isTrailTeaserPublished`, which are already open for good.
- The reminder and post crons' schedules.

## Notes

- Hobby allows 200K ISR writes a cycle (T159, T172). The new profile rebuilds once a day where `hours` rebuilds up to 24 times, so writes should fall. A page takes the shortest life of the reads it uses: check that no page that is cached for longer today becomes daily.
- A profile built in the last five minutes before midnight is served once more after it, by design (see the comment on `untilLondonMidnight`).

## Acceptance criteria

- [ ] **AC1**: At 00:01 London on a clue's day, the first load of `/snowed-in` shows that clue open, and a caught-up player's button plays it, when the page was last built the evening before.
  - _Verify (browser):_ a production build with the real air date and the server clock moved: load at 23:00 on 23 December, then at 00:01 on 24 December, for a new visitor and a caught-up player. The first load after midnight is the one that counts.
- [ ] **AC2**: The trail's other surfaces show the same day as the landing after midnight.
  - _Verify (browser):_ the Desk's case file, the home card and `/this-week` at the same two times. The report lists every read checked.
- [ ] **AC3**: No page regenerates more often than before.
  - _Verify (cli):_ the `pnpm build` route table before and after, compared for revalidate and expire on every route.
- [ ] **AC4**: Marking a pull request ready straight after a push leaves one completed run with `validate` and `all-checks` as success for the head commit.
  - _Verify (cli):_ on this ticket's own pull request, `git push && gh pr ready`, then `gh run list --branch <branch>` and `gh run view <id> --json jobs`. `actionlint .github/workflows/ci.yml` exits 0.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass, with the trail specs run.
  - _Verify (cli):_ `pnpm ticket:gates` passes and its stamp lists the trail run.
