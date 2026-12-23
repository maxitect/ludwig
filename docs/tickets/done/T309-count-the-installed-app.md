---
id: T309
title: "Count the installed app: how many were offered it, how many installed, and what is played from the home screen rather than a browser tab"
milestone: M7
epic: E12
depends_on: [T308]
migrations: true
requires_human: true
preview: true
spec: ["SPEC §7.4.3", "SPEC §7.7", "SPEC §7.3"]
skills: ["/zod4", "/db-trigger"]
---

# T309: Count the installed app

## Context

Nothing records the installed app today. Web Analytics on Hobby counts paths only, and an app launch opens `/` like any other visit. The site's own events (T255) carry the device type and whether a session cookie was present, but not whether the page ran as an installed app. So three questions have no answer: how many people are offered the install, how many take it, and whether people who install play more.

What a browser can tell us:

- **Chromium (Android and desktop)** fires `appinstalled` when an install completes, and the prompt from T308's Install button resolves with accepted or dismissed. Installs there can be counted exactly.
- **iOS and Safari on a Mac** fire nothing. An install can only be inferred: the first time a browser profile runs the site in standalone mode.
- **Every browser** reports standalone display mode (`display-mode: standalone`, or `navigator.standalone` on iOS), on every page. So use of the installed app can be counted everywhere.

## Scope

**In**

- **Design note first**, at the top of the report: the kinds added, when each is sent, and the queries that answer the three questions. Then build.
- **Whether an event came from the installed app.** `events` gains a `standalone boolean not null default false`, sent by the client with every event and read from the display mode at send time. It is a fact about the event, like `signed_in` and `device_type`. `daily_event_counts` gains the same column in its group and its unique constraint, and the retention rollup (`runAnalyticsRetention`) groups by it. Existing rows are `false`, which is right for nearly all of them and cannot be known for the rest; say so in `docs/analytics.md`.
- **New event kinds**, as rows in `event_kinds` and entries in `EVENT_KINDS` (none takes a puzzle, a tag, a path or a referrer):
  - `install_offered`: the solved-footer line from T308 was shown. Not sent for the menu item or the footer link, which are always there.
  - `install_prompted`: the player pressed Install and the browser's prompt opened (Chromium), or opened the steps (iOS, Mac Safari) if T308 made them something a player opens.
  - `installed`: `appinstalled` fired (Chromium). This is the exact count.
  - `app_opened`: the app was launched: a document load in standalone mode that is a fresh navigation, not a reload or a move within the app. At most one a launch.
- **The inferred install on iOS.** No new kind: the first `app_opened` from a browser is the install, near enough. For visitors who accepted the cookie the dashboard can count distinct visitors with an `app_opened`. For the rest, report app launches and standalone play, and say plainly that installs on iOS are an estimate.
- **Nothing stored without consent.** Deciding "one `app_opened` a launch" must not write to `localStorage`, `sessionStorage` or a cookie for a visitor who has not accepted: use what the page already knows in memory (the navigation type, the referrer, the display mode). The visitor id rides along only as it does for every other event.
- **The dashboard** (`/admin`, T262 and T264): an "Installed app" panel with, over the chosen range:
  - offers shown, prompts opened, installs (Chromium), and the rates between them;
  - app launches a day;
  - starts and solves from the installed app against the browser, as counts and as a share;
  - for consented visitors, how many have ever opened the app, and their solves a visitor against everyone else's.
  It reads `daily_event_counts` for whole days and `events` for today, as the other panels do.
- **The privacy notice** (`/privacy`, "Play events") and the cookies page say that an event also records whether the site was running as an installed app, and name the new kinds in a few words. The owner reads the change before merge (the human step).
- `docs/analytics.md`: the new column, the kinds and the queries. SPEC §7.4.3 and §7.7 updated.

**Out**

- The offer itself and where it appears: T308.
- A `start_url` with a tag or a `/go/app` hop to make Web Analytics count launches: it would add a redirect to every launch and break the launch offline. The site's own events cover it.
- Counting uninstalls. No browser reports them.
- Push subscriptions, and anything that identifies a device.

## Notes

- `event_kinds` flags and `trg_events_require_kind_columns` forbid any column a kind does not take, so the four kinds carry only the context columns. `standalone` is context, not a kind column: the trigger does not need to know it. Read `.claude/rules/database.md` and use `/db-trigger` if the trigger or the rollup function changes.
- Migration order: add the column with its default, then change the unique constraint on `daily_event_counts`. Past rollup rows keep `standalone = false`. After the schema change: `pnpm db:generate`, `pnpm db:migrate`, `pnpm test`.
- `eventSchema` (`src/lib/forms/analytics.ts`) gains the kinds and an optional boolean; a body without it means `false`, so a page cached by an older worker still records.
- The events route's limiter allows eight a ten-second window for one address. `install_offered` then `install_prompted` then `installed` fit inside it with a start and a solve; confirm with the route's test.
- `standalone` is `true` in a trusted web activity or a wrapped store app as well. There is none today (SPEC §10, decision 7); nothing to handle.
- Headless Chromium fires neither `beforeinstallprompt` nor `appinstalled`: specs dispatch them, and emulate the display mode with `page.emulateMedia` or an init script over `matchMedia`.
- Events are sent on production only (`analyticsOn()`); the ticket gate runs with `VERCEL_ENV=preview`. Follow how the existing analytics specs switch it on.
- Traffic figures never go in tracked files: the report shows the queries and their shape on seeded data, not production numbers.

## Acceptance criteria

- [ ] **AC1**: The design note names each kind, its trigger and the query for each of the three questions.
  - _Verify (cli):_ first section of `docs/tickets/reports/T309.md`.
- [ ] **AC2**: `events.standalone` and `daily_event_counts.standalone` exist, the rollup groups by it, and the four kinds are rows in `event_kinds` that reject a puzzle, a tag, a path or a referrer.
  - _Verify (db):_ `\d events`, `\d daily_event_counts`, `select * from event_kinds`; inside a transaction, an `installed` insert with a `puzzle_id` fails on the trigger and one without it succeeds; the rollup run over seeded events from both modes gives separate rows.
- [ ] **AC3**: Every event sent from standalone mode is stored with `standalone = true`, and from a browser tab with `false`.
  - _Verify (browser):_ start and solve a puzzle in each mode (display mode emulated), then read the rows.
  - _Verify (api):_ `curl -i` to `/api/events` with and without the field: 204 each, and the stored values.
- [ ] **AC4**: `install_offered`, `install_prompted` and `installed` are each sent once at their trigger and not otherwise; `app_opened` is sent once a launch in standalone mode, never in a tab, never on a reload or an in-app navigation.
  - _Verify (browser):_ a spec per kind with synthetic `beforeinstallprompt` and `appinstalled`, counting requests to `/api/events`.
- [ ] **AC5**: A visitor who has not accepted the cookie has nothing new in `localStorage`, `sessionStorage` or cookies after an offer, an install and a launch.
  - _Verify (browser):_ storage and cookies compared before and after, with only T308's dismissal key allowed.
  - _Verify (unit):_ the browser-storage test passes with no new key, or names the one added and why.
- [ ] **AC6**: `/admin` shows the Installed app panel with the funnel, launches a day and the split of starts and solves, correct against seeded events, and an honest label on the iOS estimate.
  - _Verify (unit):_ the data-access test over seeded rows, including a day served from the rollup and today served from `events`.
  - _Verify (browser):_ the panel in both themes at 1280px and 390px, as an admin; a non-admin is still refused, as for the other panels.
- [ ] **AC7**: The privacy notice and the cookies page describe the new field and kinds, and the owner has read them.
  - _Verify (browser):_ screenshots of the changed paragraphs.
- [ ] **AC8**: On the preview, the migration has run on its Neon branch and an event from the installed preview stores `standalone = true`.
  - _Verify (deploy):_ Neon MCP `run_sql` on `preview/<branch>` after one start in standalone mode on the preview (desktop Chrome, installed from the share link), with the analytics switch as the preview allows; if previews send no events by design, show the column and kinds on the branch and say so.
- [ ] **AC9**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
