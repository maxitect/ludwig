---
id: T294
title: "The traffic chart ends at the last stored day: no false drop to zero for today"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T294: The traffic chart ends at the last stored day

## Context

`/admin/traffic` charts page views and visitors per day from `web_daily_totals`, which the 08:00 import fills with complete days only. Today never has a row until tomorrow, and `fillBuckets()` (`src/lib/data/admin-window.ts`) fills every missing day up to `window.today` with zero (`getAdminTrafficSeries`, `src/lib/data/admin-traffic.ts`). So the line always ends in a plunge to nothing, and before 08:00 yesterday reads zero as well.

## Scope

**In**

- The traffic series ends at the last stored day (`coverage.last`, already read in `admin-traffic.ts`), not at today. Do not hard-code "drop today": before the morning import the last stored day is two days back.
- A range still means that many complete days: "7 days" shows the seven days ending at the last stored day.
- A missing day inside the range is a gap (`null`; `TimeChart` already breaks the line), not a zero. The chart's note changes to match.
- Week and month buckets (90 days and longer): the last bucket is partial and reads low, and is empty on a Monday or the 1st. Mark it as partial or leave it off; choose one and say so on the chart.
- The search chart: its line already stops at the last stored day, but the axis runs on to today, leaving blank days. End its axis at the last stored day too.
- The page says which day the figures run to.

**Out**

- The play charts. Today's play is read live from `events` and is real, if partial. Leave `resolveWindow` and the shared fill alone for them: fix the traffic and search series, or give the fill an optional end.
- Importing today's partial figures.

## Acceptance criteria

- [ ] **AC1**: With rows up to yesterday, the traffic series' last point is yesterday and no point is a filled zero.
  - _Verify (unit):_ A test in `src/lib/data/admin-views.test.ts` (or beside it) seeds totals up to yesterday and asserts the last bucket is yesterday; with rows up to two days back, the last bucket is two days back; a day missing in the middle is `null`.
- [ ] **AC2**: Each range covers that many complete days ending at the last stored day.
  - _Verify (unit):_ For 7 and 30 days the series has 7 and 30 buckets.
- [ ] **AC3**: The last week or month bucket is handled as chosen, and the search chart's axis ends at its last stored day.
  - _Verify (browser):_ `/admin/traffic` and `/admin/search` signed in as an admin on a seeded local database, at 30 and 90 days, both themes at 1280px and 390px: no trailing drop to zero, no blank days on the right. Screenshots with seeded figures only.
- [ ] **AC4**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
