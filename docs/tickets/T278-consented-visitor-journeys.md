---
id: T278
title: "Journeys for visitors who accepted the cookie: where they came from, the pages they moved through and what they played, in one write per visit"
milestone: M13
epic: E17
depends_on: []
migrations: true
requires_human: true
preview: true
spec: ["SPEC §7.4.3", "SPEC §7.7"]
skills: ["/zod4", "/db-trigger"]
---

# T278: Journeys for visitors who accepted the cookie

## Context

Search Console and Web Analytics are aggregates with no visitor in them, so they can never be tied to a person (T277 joins them by page instead). The only row-level source is our own `events` table (T255), and it cannot yet tell a journey:

- A `landing` is stored only for a tagged arrival (`utm_source` or `/go/<tag>`). A visitor who comes from a search engine, or directly, first appears when they start a puzzle.
- No event records a path or a referrer, and there are no page views, because each write keeps Neon awake.

This ticket fills those gaps **for visitors who accepted the cookie, and for nobody else**.

One rule from SPEC §7.7 stays as it is:

- **Visitors are never linked to accounts.** `signed_in` stays a flag. This ticket adds no account id anywhere.

Read `src/db/schema/analytics.ts`, `src/app/api/events/route.ts`, `src/utils/analytics-client.ts`, `src/utils/consent.ts`, `src/lib/forms/analytics.ts`, `src/lib/data/analytics.ts`, `src/db/integrity/analytics.test.ts`, SPEC §7.7 (own analytics and consent) and `docs/tickets/done/T255-own-analytics-with-consent.md` first.

## Scope

**In**

### 1. What is recorded, and only with consent

- **An entry** per visit: the first path, and the referrer's **hostname only** (never its path or query), or none for a direct arrival.
- **A page step** per page the visitor moves to within the site: the path.
- Both carry the visitor id. **A visitor who has not accepted sends neither**, and nothing is kept on their device. Anonymous play events stay exactly as they are.

### 2. Schema (strict 3NF)

- Two new kinds in `event_kinds`: an entry and a page step. Neither takes a puzzle.
- Two nullable columns on `events`: `path` and `referrer_host`, with CHECKs on their shape (a path starts with `/` and holds no `?` or `#`; a host holds no `/`).
- `trg_events_require_kind_columns` today demands a `utm_source` for every kind that does not take a puzzle. Rewrite it so each kind's required and forbidden columns come from the lookup row (add flag columns beside `takes_puzzle`), rather than from a list of kind names in the function. The new kinds require a visitor; a database test proves a row of either kind without one is rejected.
- **A visit is not stored.** It is derived on read: a visitor's events in time order, split where the gap exceeds 30 minutes.
- Rolled-up counts: decide whether `daily_event_counts` takes the new kinds. It has no path column, so they would only be daily totals; if that answers nothing, leave them out of the rollup and say so in SPEC.

### 3. One write per visit

- The client buffers the entry and the page steps (in memory, and in `sessionStorage` so a reload keeps them, which is allowed because the visitor accepted) and sends them **in one request** when the page is hidden or left, and ahead of any play event so the order is right.
- `/api/events` accepts a batch for these kinds: at most 30 steps a request, validated with Zod, stored in one transaction with the times the client recorded, bounded to the last hour. A batch counts once against `EVENTS_IP_LIMIT`.
- Repeated views of the same path in a row are one step.

### 4. Which paths

- Pathname only. Query strings and hashes are dropped on the client and rejected by the CHECK.
- **Never recorded:** anything under `/admin`, `/api`, `/go`, `/dev`, the auth and account pages, `/unsubscribe`, `/snowed-in/confirm` and any path that can carry a token. Keep the rule as one allow-list of route patterns in `src/config/analytics.ts`, used by the client and enforced again in the route handler.

### 5. Consent, notice and rights

- `/privacy` and `/cookies` say that, with the cookie, the site also records which of its pages you visited and the site you came from.
- **`NOTICE_VERSION` goes up**, so every visitor is asked again. The cookie now does more than the notice they accepted said.
- Withdrawal, Forget me and the 13-month expiry must cover the new rows through the existing paths. Add tests that prove each one.
- The preview scrub already deletes visitors; confirm the new rows carry nothing once the visitor is gone. A path with a null visitor is not allowed for these kinds, so on withdrawal and expiry **delete** the visitor's entry and page-step rows rather than nulling them.

### 6. Owner side

- **`/admin/journeys`**, under the admin rules: recent visits of consenting visitors, newest first, each showing where it came from (a tag, a referrer host, or direct), the paths in order, and the puzzles started and solved. Filter by source and by "started a puzzle" or "did not". The first 200.
- A source summary above it for the range: per source, visits, the share that started a puzzle and the share that solved one. Search engines are grouped under one "search" label from a list of hosts in `src/config/analytics.ts`.
- Visitor ids are shown shortened, and never beside an account.
- `docs/analytics.md`: the queries. SPEC §7.4.3 and §7.7.

**Out**

- Linking a visitor to an account, in any form.
- Any tracking of a visitor who declined or has not answered.
- The search query a visitor used. Search engines do not pass it.
- Scroll depth, clicks, timings on a page or session replay.

## Notes

- **Human step:** the owner reads the new `/privacy` and `/cookies` wording on the preview before merge. That is the only human step.
- **Neon stays asleep between visits.** The reason there are no page-view events today is the five minutes each write keeps the database awake. One batch per visit keeps that cost at one write, the same as a single play event. Do not send a request per page.
- **Public repo:** tests and screenshots use made-up visitors; no production journey, path count or source figure goes in a tracked file, the report or the PR.
- `readSmallJson` caps a body at 2,048 bytes. A batch of 30 paths can exceed it; raise the cap for this shape only as far as it needs.
- `sendBeacon` cannot be awaited, and a held landing already waits on the consent write (`consentRecorded`). The batch must wait on it too, or a first-visit entry arrives before its visitor row exists.
- Previews send nothing (`data-analytics` is on only in production), so the deploy check proves the migration and the notice, and the flow is proved locally.
- Write the trigger with `/db-trigger`.

## Acceptance criteria

- [ ] **AC1**: The database accepts an entry and a page step only with a visitor and a well-formed path, and the trigger reads each kind's rules from the lookup.
  - _Verify (db):_ db tests insert each kind with and without a visitor, with a query string in the path, with a referrer that holds a slash, and a play event with a path, and expect each wrong shape to fail. Every existing analytics integrity test passes.
- [ ] **AC2**: A visitor who accepted and visits four pages produces one request and one entry plus three page steps, in order; a visitor who declined or has not answered produces none.
  - _Verify (browser):_ on a local production build with analytics forced on, run both cases, count requests to `/api/events` and read the rows.
- [ ] **AC3**: Excluded paths are never stored, whichever side tries.
  - _Verify (cli):_ a unit test runs the allow-list over every route in the app; a route test posts a batch holding `/admin` and a path with a query and expects neither stored.
- [ ] **AC4**: Withdrawal, Forget me and the 13-month expiry leave no entry or page-step row for that visitor.
  - _Verify (db):_ db tests for each of the three.
- [ ] **AC5**: The notice version is raised and both pages describe the new recording.
  - _Verify (browser):_ with a `granted.<old version>` cookie the banner shows again; `/privacy` and `/cookies` hold the new sentences.
- [ ] **AC6**: `/admin/journeys` lists visits with their source, paths and play, and the source summary adds up; a non-admin gets the not-found page.
  - _Verify (db):_ a db test seeds three visitors (tagged, search, direct), one with a 40-minute gap, and asserts four visits and the summary's shares.
  - _Verify (browser):_ screenshots in both themes at 1280px and 390px with made-up data; the admin access spec covers the page.
- [ ] **AC7**: The migration applies on the preview's Neon branch and the notice shows there.
  - _Verify (deploy):_ Neon MCP `run_sql` on `preview/<branch>` shows the two columns and the new `event_kinds` rows; `vercel curl --yes --deployment <preview-url> /cookies` holds the new wording.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm db:generate && pnpm db:migrate && pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
