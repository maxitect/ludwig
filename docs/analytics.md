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
