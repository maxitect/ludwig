# Analytics

## What the Hobby plan gives us

Vercel Web Analytics on Hobby answers by these dimensions only: page views and visitors by path (`requestPath`), referrer hostname, country, device, OS, browser and route. It keeps 31 days of history, hence the local archive below, and counts up to 50K events a month. UTM dimensions, the flags breakdown and custom events are not available: the API answers 402 for each (checked on 2026-12-09; T177 was dropped for the same reason). Links opened from chat apps and mail carry no referrer, so the one tag Hobby can count is a distinct landing path: the `/go/<tag>` links below. Beside page views, the measures are counts from our own database. Everything here is read-only. Production's bot protection challenges a plain `curl`, so use the Vercel MCP and Neon MCP, never `curl`.

## Did a job run? (T269)

When an email or an import seems not to have happened, look at the run history first: `/admin/jobs`, or read-only on production `main`:

```sql
select r.job_key, r.started_at, r.outcome, r.error, c.metric, c.value
  from cron_runs r
  left join cron_run_counts c on c.run_id = r.id
 where r.started_at > now() - interval '3 days'
 order by r.started_at desc, r.job_key, c.metric;
```

A missing row means the job never ran (or its row could not be written). Errors with their stack traces are in Sentry, tagged by job. Run counts and error text stay out of this repository.

## What is not counted (T339)

From 31 December 2026. Stored rows are never rewritten: earlier days stay as they were counted, the owner's own visits and play included.

- **`/admin` page views** are never sent to Web Analytics (`countedPageView` in `src/utils/analytics-client.ts`, its `beforeSend`). `/admin` paths were never in our own journeys.
- **A browser switched off.** "Don't count this browser" on `/admin` (Overview) keeps `ludwig:not-counted` in that browser's local storage, holding the time it was turned on. While it is there the browser sends no Web Analytics page view and no play, journey, landing, install or prompt event, and an event still waiting to be sent is dropped. It is per browser: turn it on once in each browser the owner uses, the installed app included where it keeps its own storage, and again after clearing site data. It counts from the moment it is turned on, not from the date above.
- **Still recorded from such a browser:** the owner's progress and solves on their account (so `attempts`, and the figures read from it, still include them), the cookie consent record if Accept is pressed, Speed Insights and error reports.

**Leaving a country out of the traffic.** `/admin/traffic?without=<code>` takes that country's visitors and page views off each day's totals and chart, from the stored country rows. It is off unless chosen, and nothing is stored or blocked. Pages, referrers, devices and the rest are stored without their country, so they still include it. A day with no row for the country is unchanged, which includes a day when it fell past the top 100 countries.

## Tagged links (`/go/<tag>`, T252)

`/go/<tag>?to=<path>` records a page view of `/go/<tag>`, then sends the visitor on to `<path>`. The target must be a same-origin path (anything else lands on `/`). On production the page waits for the analytics script to send its view, up to 1.5 seconds, before it moves on.

- **Tags** are the list in `src/config/go-tags.ts`: `share-daily` and `share-solve` (the solved footer's Share, for dailies and for every other puzzle), `share-trail` (Share on the closed Snowed-In case file, T275; it sends no `shared` event, so its views of `/go/share-trail` are its only count), `bsky-trail` (the trail's automated Bluesky posts, T253), `hn`, `reddit-puzzles`, `reddit-tv`, `reddit-puzzles-made`, `reddit-crossword`, `reddit-chess`, `tv-forum` and `crossword-blog` (links on other sites, counted by `/go/<tag>` page views like the rest), and `print` is the address printed on every page of the weekly print pack (`/print`, T274). The pack sends no `printed` event (that event needs a puzzle), so it is counted by page views: `/print` is a visit to the pack, and `/go/print` is a solver typing in a printed address to check an answer. An unknown tag is a 404. The browser forwards from `?to=`, which it reads itself.
- **Link previews (T295).** A crawler runs no script, so when `?to=` is a puzzle (`/puzzles/<type>/<slug>`), a type page or `/snowed-in`, the request is rewritten on the server to `/go/<tag>/<target>` (`src/config/go-rewrites.ts`), whose title, description and card are the target's. The address bar, and so the path Web Analytics counts, stays `/go/<tag>`: each tag is still one figure, and nothing here or on `/admin/traffic` folds paths. An unlisted target (unreleased, hidden, locked) and any other target keep the site card. `/go/` pages are `noindex`. Cost: a `/snowed-in` target is one static page per tag. A puzzle or type target is rendered on request (one function invocation a view) and writes no ISR entry, so a made-up `?to=` cannot fill the cache. The card image is the one the puzzle already has.
- **Tags are opaque slugs.** Never a person's name, an email address or an organisation: the list is in a public repository and a tag shows in the analytics.
- **Make a tagged link:** add the tag to `GO_TAGS` (a deploy), then link to `https://ludwigpuzzles.com/go/<tag>?to=<url-encoded path>`, for example `/go/bsky-trail?to=%2Fsnowed-in`. In code, `goPath(tag, to)` builds it.
- **Count each tag:** Vercel MCP `aggregate_pageviews` (production only) with `projectId`, `teamId`, `since` and `until`, `by: ["requestPath"]` and `filter: "startswith(requestPath, '/go/')"`. The local archive stores per-path rows, so tags are archived with no change (as long as a tag is in a day's top 100 paths): `select path, sum(pageviews) from daily_path where path like '/go/%' group by 1`.

Ids: Vercel team `team_711GDPInJ7HPDPbaBtUXNPZh`, project `prj_LjiTaW3OEqx9y01sCWPpXeBUM86I`; Neon project `bold-term-80947033`, default branch (production `main`).

## Own events (T255)

Hobby's Web Analytics answers 402 for custom events and UTM, so play events go to our own Postgres (`events`, `daily_event_counts`; SPEC §7.7). Events are recorded on production only. Raw `events` rows are kept (T264), so any period can be answered; `daily_event_counts` keeps the rollup (by London day, kind, type, tag, country, consent, signed-in and whether the installed app sent it) as the quick path for whole days. The 08:00 cron rolls up each complete London day; until it has run, yesterday is only in `events`. So take a day from `daily_event_counts` when it has rows there and from `events` otherwise (today always), never from both. Read-only, on production `main` through the Neon MCP `run_sql`; never print a visitor id. Results go in `.private/`, never in this repository.

An event carries a `visitor_id` only when the visitor accepted the cookie. A landing's tag (`utm_source`; a `/go/<tag>` link is source `<tag>`, medium `go`) can only be tied to later starts and solves through that id, so the two funnel queries cover consenting visitors only.

### Which tag led to starts and solves?

A visitor counts once per tag. Starts and solves are the visitor's own, after the landing.

```sql
with landings as (
  select visitor_id, utm_source, min(occurred_at) as landed_at
    from events
   where kind_key = 'landing' and visitor_id is not null
   group by 1, 2
)
select l.utm_source as tag,
       count(*) as visitors,
       count(*) filter (where exists (
         select 1 from events e where e.visitor_id = l.visitor_id
            and e.kind_key = 'puzzle_started' and e.occurred_at >= l.landed_at)) as started,
       count(*) filter (where exists (
         select 1 from events e where e.visitor_id = l.visitor_id
            and e.kind_key = 'puzzle_solved' and e.occurred_at >= l.landed_at)) as solved
  from landings l
 group by 1
 order by visitors desc;
```

### Which types do signed-out players start and finish?

All signed-out events, consenting or not. For a long range, `daily_event_counts` (`where not signed_in`, `sum(events)` by `type_key` and `kind_key`) is faster.

```sql
select p.type_key,
       count(*) filter (where e.kind_key = 'puzzle_started') as starts,
       count(*) filter (where e.kind_key = 'puzzle_solved') as solves
  from events e
  join puzzles p on p.id = e.puzzle_id
 where not e.signed_in
 group by 1
 order by starts desc;
```

### What is the funnel from landing to start to solve per campaign?

Consenting visitors only. A campaign is a source and a `utm_campaign` (empty when the link had none).

```sql
with landings as (
  select visitor_id, utm_source, coalesce(utm_campaign, '') as campaign, min(occurred_at) as landed_at
    from events
   where kind_key = 'landing' and visitor_id is not null
   group by 1, 2, 3
)
select l.utm_source, l.campaign,
       count(*) as landings,
       count(*) filter (where exists (
         select 1 from events e where e.visitor_id = l.visitor_id
            and e.kind_key = 'puzzle_started' and e.occurred_at >= l.landed_at)) as starts,
       count(*) filter (where exists (
         select 1 from events e where e.visitor_id = l.visitor_id
            and e.kind_key = 'puzzle_solved' and e.occurred_at >= l.landed_at)) as solves
  from landings l
 group by 1, 2
 order by landings desc;
```

### What is the consent rate?

Someone who rejects leaves no identifier, so the rate is read from play events: the share that came from a visitor who had accepted. The records give accepts and withdrawals.

```sql
select sum(events) filter (where consented) * 1.0 / sum(events) as consented_share
  from daily_event_counts
 where kind_key in ('puzzle_started', 'puzzle_solved')
   and day >= current_date - 30;

select decision, count(*) from consent_records group by 1;
```

Retention and erasure are in SPEC §7.7. The owner reads the same figures on `/admin` (T262, T264; SPEC §7.7), signed in with an account that has an `admins` row. Requests that arrive by email (access, deletion) follow a runbook the owner keeps outside the repository (T266; SPEC §7.3). Forget me deletes a visitor's events and consent records; withdrawing keeps the `granted` and `withdrawn` records for 13 months as proof.

## The installed app (T309)

Every event carries `standalone`: whether the page was running as an installed app (`display-mode: standalone`, or `navigator.standalone` on iOS) when the event was sent. `daily_event_counts` groups by it. Rows from before 23 December 2026 are `false`: that is right for nearly all of them, and which of them came from an installed app cannot be known.

| Kind | Sent when | Not sent |
|---|---|---|
| `install_offered` | the solved footer's install line is shown, once a device | for the menu item, the footer link or the About page, which are always there |
| `install_prompted` | the browser's prompt opens after a press of Install (Chromium), or a player opens the steps in the menu or footer (iOS, Safari on a Mac), once a page load | for the steps written in the solved footer's line or on About, which nobody opens |
| `installed` | `appinstalled` fires (Chromium, whichever way the install was started) | on iOS and Safari, which report nothing |
| `app_opened` | a document load in the installed app that is a fresh navigation from outside the site, once a launch | in a browser tab, on a reload, a step back or a move within the app |

None takes a puzzle, a tag, a path or a referrer. Nothing is stored in the browser to send them. They are sent on production only, like every event.

- **Visitor id with consent only.** The four carry it for a visitor who accepted notice version 3 (T322), which names installing and opening the app. Before that day none did. A first launch before the banner is answered is anonymous, so that visitor counts as having opened the app from the next launch.
- **Installs** are exact on Chromium only. iPhone, iPad and Safari report none, and launches are the only sign: they show the app is used there, not how many people installed it. A consenting visitor's first `app_opened` stands in for an install there, and is an estimate: the app can keep its own storage, so it is a new visitor there until it accepts.
- **Launches** are document loads. Coming back to an app the system kept open is not one. A link from outside that opens in the app is one, also when the app was already open.
- **Rates.** Prompts also come from the menu and footer, which count no offer, so prompts over offers can pass 100%. Opened steps count as prompts and can never become an install, so installs over prompts reads low. An install started from the browser's own menu counts with no prompt.

The three questions, read-only on production `main` (results to `.private/`):

```sql
-- How many are offered the install, and how many take it? Whole days; add today from `events`.
select sum(events) filter (where kind_key = 'install_offered') as offered,
       sum(events) filter (where kind_key = 'install_prompted') as prompted,
       sum(events) filter (where kind_key = 'installed') as installed_chromium
  from daily_event_counts
 where day >= current_date - 30;

-- How much is the installed app used?
select day,
       sum(events) filter (where kind_key = 'app_opened') as launches,
       sum(events) filter (where standalone and kind_key = 'puzzle_solved') as app_solves,
       sum(events) filter (where not standalone and kind_key = 'puzzle_solved') as browser_solves
  from daily_event_counts
 where day >= current_date - 30
 group by 1
 order by 1;

-- Do people who install play more? Consenting visitors, each from its own consent to notice version 3.
with accepted as (
  select visitor_id, min(recorded_at) as since
    from consent_records
   where decision = 'granted' and notice_version >= 3
   group by 1
), seen as (
  select e.visitor_id, a.since, count(*) filter (where e.kind_key = 'puzzle_solved') as solves
    from events e
    join accepted a on a.visitor_id = e.visitor_id and e.occurred_at >= a.since
   where e.occurred_at > now() - interval '30 days'
   group by 1, 2
)
select exists (select 1 from events e where e.visitor_id = s.visitor_id and e.kind_key = 'app_opened' and e.occurred_at >= s.since) as opened_app,
       count(*) as visitors, round(avg(solves), 2) as solves_each
  from seen s
 group by 1;
```

`/admin` shows the same, under "Installed app" on the Overview. A group under 20 visitors is a small number, too few to compare. It is a comparison, not a cause: people who play more may be the ones who install.

## Checks (T325)

Read-only on production `main`; results to `.private/`. The first should return no row. The other two should return none that began after T325 was deployed: events lost before it stay lost.

```sql
-- The rollup equals the raw rows of each day it holds. The consent flag is left out: a visitor who withdraws after
-- the day was counted loses the id on the raw rows, and the rollup keeps what was true that morning. A visitor who
-- used Forget me also leaves a day with more in the rollup than in the rows.
with raw as (
  select (e.occurred_at at time zone 'Europe/London')::date as day, e.kind_key, p.type_key, e.utm_source,
         e.country, e.signed_in, e.standalone, count(*)::int as events
    from events e
    join event_kinds k on k.key = e.kind_key and not k.takes_path
    left join puzzles p on p.id = e.puzzle_id
   group by 1, 2, 3, 4, 5, 6, 7
), rolled as (
  select day, kind_key, type_key, utm_source, country, signed_in, standalone, sum(events)::int as events
    from daily_event_counts group by 1, 2, 3, 4, 5, 6, 7
)
(select 'rows' as only_in, * from
   (select * from raw where day in (select day from daily_event_counts) except select * from rolled) a)
union all
(select 'rollup', * from (select * from rolled except select * from raw) b);

-- A puzzle with more solves than starts over all time. Attempts begun before events were recorded (11 December 2026)
-- and solved after are the known cause; any other is a lost start.
select p.type_key, p.slug,
       count(*) filter (where e.kind_key = 'puzzle_started') as starts,
       count(*) filter (where e.kind_key = 'puzzle_solved') as solves
  from events e join puzzles p on p.id = e.puzzle_id
 group by 1, 2
having count(*) filter (where e.kind_key = 'puzzle_solved') > count(*) filter (where e.kind_key = 'puzzle_started');

-- Accounts' solves against the solve events: a solve with no event near it, signed in or out, was lost on the way.
-- One merged at sign-up or sign-in has a signed-out event, which this takes.
select a.completed_at, p.type_key, p.slug
  from attempts a join puzzles p on p.id = a.puzzle_id
 where a.completed_at >= (select min(occurred_at) from events)
   and not exists (
     select 1 from events e
      where e.puzzle_id = a.puzzle_id and e.kind_key = 'puzzle_solved'
        and e.occurred_at between a.completed_at - interval '2 minutes' and a.completed_at + interval '10 minutes')
 order by 1;
```

The `db` tests hold the same for the code: `analytics.test.ts` (the rollup against the rows, London days) and
`admin-pages.test.ts` (a start rate over the days with page views).

## The Snowed-In Case

### Page views

Vercel MCP `aggregate_pageviews` (production only), with `projectId`, `teamId`, `since` and `until` set to the week:

| What | `by` | `filter` |
|---|---|---|
| Landing | `["day"]` | `requestPath eq '/snowed-in'` |
| The seven solve pages | `["requestPath"]` | `requestPath in ('/puzzles/acrostic/the-guest-register','/puzzles/caesar/the-note-under-the-door','/puzzles/scene-difference/room-12-3d','/puzzles/gear-train/the-hall-clock','/puzzles/reverse-chess/the-lounge-game','/puzzles/rota/the-night-rota','/puzzles/accusation/the-accusation')` |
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

### Prompts and the morning email (T306)

Run a fortnight after release, for the fortnight. A line's `followed` over `shown` says whether it is wanted; `signed_up`
says whether it ends in an account. `daily_email` followed counts opened fields, not addresses given.

```sql
select substring(kind_key from '^prompt_(.*)_(?:shown|followed|signed_up)$') as line,
       count(*) filter (where kind_key like '%\_shown') as shown,
       count(*) filter (where kind_key like '%\_followed') as followed,
       count(*) filter (where kind_key like '%\_signed\_up') as signed_up
  from events
 where kind_key like 'prompt\_%'
   and occurred_at >= now() - interval '14 days'
 group by 1 order by 1;

select count(*) as ticked_at_sign_up from events
 where kind_key = 'signup_email_ticked' and occurred_at >= now() - interval '14 days';

select count(*) as asked, count(confirmed_at) as confirmed
  from daily_subscribers
 where created_at >= now() - interval '14 days';
```

The list holds only addresses still on it: one that unsubscribed, or moved to an account, has no row.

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

## Where each figure lives (T264)

| Figure | Where | Page |
|---|---|---|
| Search clicks, impressions and position, per day, query, page, country and device | `search_daily_*`, imported each morning from Google Search Console; two to three days behind, dated in Pacific Time | `/admin/search` |
| Sitemap status | `search_sitemap_days`, `search_sitemap_contents`, read each morning | `/admin/search` |
| Index coverage of the sitemap's pages | `search_index_pages`, up to 200 pages inspected each morning, so a page's answer can be as old as the time one pass takes | `/admin/search` |
| Page views and visitors, per day, path, referrer, country, device, OS, browser, route | `web_daily_totals`, `web_daily_paths`, `web_daily_dimension_values`, imported each morning from Vercel Web Analytics (top 100 per day) | `/admin/traffic` |
| `/go/<tag>` link visits | `web_daily_paths` where `path like '/go/%'` | `/admin/traffic` |
| Starts, solves, hints, shares, from everyone | `daily_event_counts` for whole days, `events` for today, an un-rolled day and the per-puzzle, per-device and funnel reads | `/admin`, `/admin/play`, `/admin/puzzles` |
| Consent share | the same counts, `consented` | `/admin` |
| Install offers, prompts and installs, app launches, play from the installed app | the same counts by kind and `standalone`; consenting visitors from `events` and `consent_records` | `/admin` |
| Starts and solves by accounts, solve times, hints, checks and reveals | `attempts`, `attempt_hints` | `/admin/puzzles/<type>/<slug>`, `/admin/accounts/<id>` |
| New and active accounts | `user.created_at`; an account is active when it started or solved in the period | `/admin` |
| Accounts, last session, favourites, streak, email preferences | `user`, `session`, `user_favourite_types`, `user_streaks`, `user_settings` | `/admin/accounts` |
| One funnel per page: search impressions, clicks and position, visitors, page views, starts, solves (T277) | the three rows above joined by path over the range, nothing stored: `search_daily_pages`, `web_daily_paths`, and `events` (a puzzle) or `daily_event_counts` and `events` (a type page and its hub) | `/admin/pages`, `/admin/puzzles/<type>/<slug>` |
| Trail steps and the reminder list | `events` for the steps; `trail_reminders` for the list's size (addresses are never shown) | `/admin` |
| Emails | `trail_reminders.reminded_at`, and each account's latest `favourites_digest_at` and `nudge_sent_at`: only the latest digest and nudge are recorded | `/admin` |

Signed-in play events carry no account id, so they cannot be tied to one account. An account's own rows are `attempts`.

## The page funnel (T277)

`/admin/pages` joins Search Console and Web Analytics by path and puts our own starts and solves beside them. It stores nothing and each source is read on its own, so one failing shows an error in its columns and the rest render.

- **Path.** Search Console and Web Analytics paths are folded with `regexp_replace(path, '[?#].*$', '')`, so `/puzzles/<type>?difficulty=3` counts under `/puzzles/<type>`. A Search Console page that is a whole URL (another host of the Domain property) is one row, "Other hosts".
- **Figures.** Impressions and clicks are summed over the range; position is the average of the days' positions weighted by impressions; visitors are the daily figures added up. Rates are computed on read: click-through is clicks over impressions, the start rate is starts over page views (puzzle pages only) and the solve rate is solves over starts.
- **Starts and solves.** A puzzle path `/puzzles/<type>/<slug>` takes that puzzle's `puzzle_started` and `puzzle_solved` events. A type page `/puzzles/<type>` and the hub of that type (`/gears`, `/reverse-chess`) take the type's totals from the whole-day rule of the other admin reads (`daily_event_counts` for a rolled-up day, `events` otherwise, today always from `events`). Any other path shows a dash.
- **Start rate.** Only the starts of London days that have a stored page-view row for the page go over its page views, so today and a day when the page was past the top 100 are left out of both sides (T325). Page views past a day's top 100 are stored as one path, `Others`.
- **Days.** The sources' days differ (Search Console's Pacific, Web Analytics' UTC, events' London) and Search Console is two to three days behind, so the view shows range totals, never a day. Web Analytics keeps a day's top 100 paths, so a quiet page can have clicks and no views.
- **Seen but not clicked.** Paths with an average position of 10 or better and a click-through below the median click-through of the paths with impressions in the range, most seen first (20 at most).

## The Web Analytics import (T264)

The 08:00 cron fetches each complete day since the last stored one and replaces that day's rows. `VERCEL_ANALYTICS_TOKEN` is an account access token for the team, set for Production only; without it the import logs and skips. A preview never runs it. To load history into an empty database once, run `pnpm web:backfill --database-url <target>` (the target is always explicit). Once the history is in Neon, the launchd job of the local archive is optional: keep it as an offline backup, or retire it with `launchctl bootout gui/$(id -u)/com.ludwig.traffic-archive`.

## The Search Console import (T267)

The 08:00 cron calls Search Console as a read-only service account (`GOOGLE_SEARCH_CONSOLE_KEY`, Production only; without it the import logs and skips). It stores every final day since the last stored one, reads the sitemap's status and inspects the next batch of its pages (SPEC §7.7). Its run is `search-console-import` on `/admin/jobs`, and it can succeed with some failed inspections, shown in its counts (T326, SPEC §7.7). To load history once, run `pnpm search:backfill --database-url <target> --key-file <path to the JSON key>` (the target is always explicit). Search queries are figures too: none goes in this repository.


## Journeys of visitors who accepted the cookie (T278)

Two more event kinds hold a consenting visitor's path through the site: `entry` (first path of a visit, with `referrer_host`, the referrer's hostname only) and `page_step` (each later page). Nothing is recorded for a visitor who has not accepted, and the paths are on an allow-list (`JOURNEY_ROUTES`). A visit is not stored: it is a visitor's events in time order, split where the gap to the previous one exceeds 30 minutes. `/admin/journeys` shows this; the same read-only on production `main`, never printing a visitor id, results to `.private/`:

```sql
with ev as (
  select id, visitor_id, occurred_at, kind_key, path, referrer_host, utm_source
    from events
   where visitor_id is not null and occurred_at > now() - interval '30 days'
), gapped as (
  select *, case when occurred_at - lag(occurred_at) over w <= interval '30 minutes' then 0 else 1 end as new_visit
    from ev window w as (partition by visitor_id order by occurred_at, id)
), numbered as (
  select *, sum(new_visit) over (partition by visitor_id order by occurred_at, id) as visit_no from gapped
), visits as (
  select visitor_id, visit_no,
         (array_agg(utm_source order by occurred_at, id) filter (where kind_key = 'landing'))[1] as tag,
         (array_agg(referrer_host order by occurred_at, id) filter (where kind_key = 'entry'))[1] as referrer_host,
         bool_or(kind_key = 'puzzle_started') as started,
         bool_or(kind_key = 'puzzle_solved') as solved
    from numbered group by 1, 2
)
select coalesce(tag, referrer_host, 'direct') as source, count(*) as visits,
       count(*) filter (where started or solved) as started, count(*) filter (where solved) as solved
  from visits group by 1 order by visits desc;
```

The app groups search-engine hosts under one "search" label (`SEARCH_HOSTS`); this query shows each host. Entries and page steps are not in `daily_event_counts`.
