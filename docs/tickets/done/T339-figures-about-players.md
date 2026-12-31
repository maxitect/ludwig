---
id: T339
title: "Figures about players: leave the owner's own visits out, and see the traffic without a country that looks automated"
milestone: M13
epic: E17
depends_on: [T325]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §7.7"]
skills: []
---

# T339: Figures about players

## Context

Two things blur the owner's dashboard (T285). The owner's own visits and play are counted with everyone else's. And at the end of December most of a rise in visitors came from one country, about one page each and never playing. It looks automated, though nothing proves it. January is the first ordinary month, and T331 and T337 both measure it, so the figures should be about players.

The user chose this from T285's plan (2026-12-31).

## Scope

**In**

- **A switch on `/admin`: "Don't count this browser".** It is kept in the browser. While it is on, that browser sends no Web Analytics page view and no play, journey, install or prompt event. The page says whether this browser is counted. It must be turned on once in each browser the owner uses.
- **Page views of `/admin` are never sent,** switch or not.
- **On `/admin/traffic`, a way to leave out one country,** for the totals and the daily chart. The page says that it is on, and which country is out. It is off by default. Pages, referrers and devices are stored without their country, so they cannot be filtered: say so beside them.
- `docs/analytics.md` and SPEC §7.7: what is not counted, and from what date.

**Out**

- Rewriting stored rows. The past stays as it was counted, and the page says from when the switch applies.
- Blocking anyone. A firewall rule is a Vercel setting and the user's decision. If the traffic goes on, the report says what a rule would look like and what it could wrongly block.
- Guessing who is a robot. The dashboard shows a country left out, and calls nobody a robot.

## Notes

- The switch is a preference on the owner's own browser and not tracking, so it needs no consent. Check that `/cookies` lists the key if it lists the others.
- Web Analytics takes a `beforeSend` that can drop a page view. Read the installed package's docs.
- Play events are sent again after a failure (T325). An event held from before the switch was turned on is dropped, not sent.
- The solve itself must still be saved to the owner's account. Only the counting stops.
- No figure and no country name in the repository, the tests or the PR. Tests use made-up data.

## Acceptance criteria

- [ ] **AC1**: With the switch on, a browser sends nothing that is counted, and the player's own progress is still saved.
  - _Verify (browser):_ a spec turns it on, solves a puzzle signed in, and finds the attempt stored, no row in `events`, and no request to the analytics endpoint.
- [ ] **AC2**: With the switch off, everything is counted as before.
  - _Verify (browser):_ the existing analytics specs pass unchanged.
- [ ] **AC3**: No `/admin` page view is sent.
  - _Verify (unit):_ a test on the filter, with `/admin`, `/admin/traffic` and `/about`.
- [ ] **AC4**: Leaving out a country changes the totals and the chart by exactly that country's visitors for each day, and the page says so.
  - _Verify (db):_ a test with made-up days, one of them with no row for that country.
  - _Verify (browser):_ screenshots of `/admin/traffic` with it on and off, on local data.
- [ ] **AC5**: SPEC §7.7 and `docs/analytics.md` say what is not counted.
  - _Verify (code):_ read the diff.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
