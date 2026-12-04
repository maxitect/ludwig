# Analytics

Custom events and UTM reporting are not available (T177, blocked on the Hobby plan). The measures are page views by route from Vercel Web Analytics and counts from our own database. Everything here is read-only. Production's bot protection challenges a plain `curl`, so use the Vercel MCP and Neon MCP, never `curl`.

Ids: Vercel team `team_711GDPInJ7HPDPbaBtUXNPZh`, project `prj_LjiTaW3OEqx9y01sCWPpXeBUM86I`; Neon project `bold-term-80947033`, default branch (production `main`).

## The Snowed-In Case

### Page views

Vercel MCP `aggregate_pageviews` (production only), with `projectId`, `teamId`, `since` and `until` set to the week:

| What | `by` | `filter` |
|---|---|---|
| Landing | `["day"]` | `requestPath eq '/snowed-in'` |
| The seven solve pages | `["requestPath"]` | `requestPath in ('/puzzles/acrostic/the-guest-register','/puzzles/caesar/the-note-under-the-door','/puzzles/spot-difference/room-12','/puzzles/gear-train/the-hall-clock','/puzzles/reverse-chess/the-lounge-game','/puzzles/rota/the-night-rota','/puzzles/accusation/the-accusation')` |
| Whole site, per day | `["day"]` | none |
| Where the landing's visitors come from | `["referrerHostname"]` | `requestPath eq '/snowed-in'` |

`count_pageviews` takes the same filter and returns one total.

### Attempts and solves per step

```sql
select p.volume_position as step, p.slug,
       count(a.id) as attempts, count(a.completed_at) as solves
  from puzzles p
  join volumes v on v.id = p.volume_id and v.slug = 'the-snowed-in-case'
  left join attempts a on a.puzzle_id = p.id
       and a.started_at >= '2026-12-07' and a.started_at < '2026-12-14'
 group by 1, 2
 order by 1;
```

Signed-out players have no attempt rows (their progress is local), so this counts accounts only. Page views are the measure for everyone.

### New accounts per day

```sql
select (created_at at time zone 'Europe/London')::date as day, count(*) as new_accounts
  from "user"
 where created_at >= '2026-12-07' and created_at < '2026-12-14'
 group by 1 order by 1;
```

### Reminder addresses (T188)

```sql
select count(*) as signed_up,
       count(confirmed_at) as confirmed,
       count(reminded_at) as reminded
  from trail_reminders;
```

Never select the `email` column for reporting.

## Baseline

The baseline week is 7 to 13 December. Run the queries once it has passed. This repository is public: never commit the figures, in this file, a ticket report or anywhere else. Keep them in a private report outside the repo.

## Local traffic archive (T199)

Vercel Web Analytics on the Hobby plan only serves the latest 31 days. `scripts/dev/traffic-archive.mts` copies each complete day (page views and visitors, site-wide, per path and per referrer hostname, country, device type, OS, browser and route) into `.private/traffic.sqlite` in the main checkout, which is excluded from git. The file holds real figures: never commit it or quote numbers from it in the repo.

- Source: `GET /v1/query/web-analytics/visits/aggregate` via `vercel api` (the endpoint behind the Vercel MCP's `aggregate_pageviews`), production only, so it uses the Vercel CLI's own login. Days are the API's UTC buckets, stored once complete in both UTC and Europe/London. Per-path rows are each day's top 100 paths (the API's limit).
- Run now: `pnpm traffic:archive`. It resumes after the last stored day (or 31 days back on first run), never reaches before 27 November 2026, when analytics went live, upserts, and is safe to re-run. UTM and flag dimensions need a paid plan, and referrers come as hostnames only.
- Install the daily job (06:15, catches up after sleep): `pnpm traffic:install`. It writes `.private/com.ludwig.traffic-archive.plist` and runs `launchctl bootstrap gui/$(id -u)`. Check with `launchctl print gui/$(id -u)/com.ludwig.traffic-archive`, run now with `launchctl kickstart -k gui/$(id -u)/com.ludwig.traffic-archive`, log at `.private/traffic-archive.log`. Remove with `launchctl bootout gui/$(id -u)/com.ludwig.traffic-archive`. Run it from the main checkout: the plist pins the main checkout's script and the `node` binary that ran the install, so re-run it after switching Node versions.
- Query: `sqlite3 .private/traffic.sqlite "select day, visitors, pageviews from daily_total order by day"`; per path, `select path, sum(pageviews) from daily_path where day >= '…' group by 1 order by 2 desc`. Referrers: `select value, sum(pageviews) from daily_dimension where dimension = 'referrerHostname' group by 1 order by 2 desc` (an empty value is direct). Tables: `daily_total(day, visitors, pageviews)`, `daily_path(day, path, visitors, pageviews)` and `daily_dimension(day, dimension, value, visitors, pageviews)`.

Daily visitors are not additive across days or paths.

## Popularity by puzzle type

Accounts only (signed-out play has no attempt rows); set it beside page views by `requestPath` for everyone. Read-only, on production `main`.

```sql
select p.type_key,
       count(*) as attempts,
       count(a.completed_at) as solves,
       count(distinct a.user_id) as players
  from attempts a
  join puzzles p on p.id = a.puzzle_id
 group by 1
 order by players desc, attempts desc;
```
