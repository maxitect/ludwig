---
id: T255
title: "Our own analytics in Postgres: anonymous play events for everyone, and with consent from a cookie banner, a visitor cookie that ties a visit's tag to what that visitor played"
milestone: M13
epic: E17
depends_on: []
migrations: true
requires_human: true
preview: true
spec: ["SPEC §4.5", "SPEC §7.4", "SPEC §7.7"]
skills: ["/zod4", "/db-trigger"]
---

# T255: Our own analytics in Postgres: anonymous play events for everyone, and with consent from a cookie banner, a visitor cookie that ties a visit's tag to what that visitor played

## Context

On Hobby, Web Analytics counts page views by path but returns 402 for custom events, UTM parameters and flags (T252, T177). Signed-out play leaves no trace in the database, so we can't tell which puzzles people actually play, or whether a shared link or post led to a solve. This ticket records those events in our own Postgres. Without consent it records anonymous events only. With consent, from a cookie banner, it adds a first-party visitor cookie so a visit's tag, a start and a solve can be linked. Web Analytics stays the source for page views, referrers and unique visitors.

## Scope

**In**

- **Consent banner** (UK GDPR and PECR, following the ICO's cookie guidance):
  - Shown on first visit. It does not block play: no overlay, it sits at the bottom of the viewport in the design system.
  - "Accept" and "Reject" are equally prominent, and nothing is pre-selected.
  - It says in one sentence what the cookie is for and links to the privacy text.
  - A "Cookie settings" link in the footer reopens it at any time. Withdrawing consent deletes the cookie and stops identified events at once.
  - The choice lives in a strictly necessary first-party cookie (`ludwig_consent`: the value and the notice version). A new notice version asks again.
  - The banner and every cookie read happen on the client after mount. Server components never call `cookies()` for this, so cached and static pages stay cached (SPEC §7.7). Check that the banner causes no layout shift on the landing and the Desk scene.
- **Visitor cookie,** only after consent:
  - `ludwig_vid`: a random UUID, first-party, `SameSite=Lax`, `Secure`, expiring 13 months after it is set.
  - It is never linked to an account, never sent to a third party, and never set before Accept.
- **Events,** sent by `navigator.sendBeacon` to one route handler (`/api/events`):
  - Kinds: `landing` (only when the URL carries `utm_*` parameters or arrives through a T252 `/go/<tag>`, with the source, medium and campaign); `puzzle_started` (first start of an attempt, not a resume); `puzzle_solved` (first correct check); `hint_used`; `shared` (T252's button, if merged).
  - **No page-view events,** because each write keeps Neon awake for 5 minutes and page views would spend the 100 CU-hour allowance. Play events coincide with checks that already wake it.
  - The handler validates with Zod and applies the existing rate limiter per IP. It drops requests whose user agent is a known bot, checks that the puzzle exists, takes `country` from `x-vercel-ip-country` and `device_type` from the user agent, and stores no IP address or user agent.
  - Events fire only in production (the T176 rule), from the solve chrome and the share button, never from engines, checkers or Server Actions.
- **Tables** (strict 3NF, no `jsonb`):
  - `event_kinds`: a lookup.
  - `visitors`: the visitor id and when consent was given.
  - `consent_records`: the visitor id, the notice version, granted or withdrawn, and when. This is the proof of consent.
  - `events`: kind, `occurred_at`, `puzzle_id` (a foreign key), `visitor_id` (a foreign key, null without consent), `signed_in`, `country`, `device_type`, and the `utm_source`, `utm_medium` and `utm_campaign` columns.
  - A trigger enforces which columns each kind must fill (a landing has no puzzle and a puzzle event has no UTM fields).
  - `daily_event_counts` rolls the raw rows up by day, kind, type, tag, country and consent.
- **Retention,** in the existing 08:00 cron (as T188 did; its failure never blocks the digest):
  - roll up yesterday;
  - delete raw events older than 90 days;
  - delete visitors (and their events' `visitor_id`, set to null) 13 months after consent or at once on withdrawal.
- **Erasure:** "Forget me" in the cookie settings deletes the visitor's rows and the cookie.
- **Privacy text** on `/about`: what is collected with and without consent, why, how long it is kept, and how to withdraw. Replace the SPEC §7.7 line "no cookies, no visitor identity", which becomes untrue.
- **`docs/analytics.md`:** the SQL for each question:
  - Which tag led to starts and solves?
  - Which types do signed-out players start and finish?
  - What is the funnel from landing to start to solve per campaign (consented visitors only)?
  - What is the consent rate?

  Results go in `.private/`, never in the repo.
- **SPEC:** the tables in §7.4, the banner in §4.5 or wherever the shared chrome is described, and the events, consent rule and retention in §7.7.

**Out**

- Page-view tracking (Web Analytics keeps it).
- Session replay, heatmaps, fingerprinting, or third-party analytics and ad scripts.
- Linking the visitor id to a user account.
- A dashboard page (T262). This ticket provides the data and the queries.
- Relying on the Data (Use and Access) Act 2025 analytics exemption. Use consent.

## Notes

- Decide one thing early and record it in the report: whether the anonymous (no-consent) events are sent at all. They store nothing on the device, so they need no consent under PECR. Default: yes, without `visitor_id`.
- Signed-out "first start" and "first solve" come from local progress (T020): fire `puzzle_started` when no local attempt existed and `puzzle_solved` when the local attempt had not been solved. Signed in, the attempt row already says it; reuse that.
- `sendBeacon` cannot set headers; send a small JSON `Blob`, with `fetch(..., { keepalive: true })` as the fallback.
- The banner must not appear inside the three.js canvas or cover the Desk's controls on phones; check at 390px.
- Use `/db-trigger` for the per-kind trigger, and keep the integrity tests in the `db` project.

## Acceptance criteria

- [ ] **AC1**: Before a choice, no analytics cookie is set and no identified event is sent; anonymous play events are.
  - _Verify (browser):_ on a local production build with the event route pointed at local Postgres, solve one puzzle without answering the banner. `document.cookie` has no `ludwig_vid`, and `events` holds rows with a null `visitor_id`.
- [ ] **AC2**: Accept and Reject are equally easy, and the choice sticks.
  - _Verify (browser):_ screenshots of the banner in both themes at 1280px and 390px. Reject, then reload: no banner, no `ludwig_vid`. Accept in a fresh context: `ludwig_vid` is set, and a `consent_records` row exists.
- [ ] **AC3**: Withdrawing consent removes the cookie and the data.
  - _Verify (browser + db):_ after Accept and one solve, Cookie settings then Forget me. The cookie is gone and `select count(*) from events where visitor_id = '<id>'` returns 0.
- [ ] **AC4**: A tagged landing links to that visitor's start and solve.
  - _Verify (db):_ with consent, open `/?utm_source=t255&utm_campaign=test`, then start and solve a puzzle. The documented funnel query returns one landing, one start and one solve for `t255`.
- [ ] **AC5**: Events fire once each.
  - _Verify (unit):_ resume and re-check add no event; a second solve of a solved puzzle adds none.
- [ ] **AC6**: The table rules hold.
  - _Verify (unit, db project):_ the trigger rejects a `puzzle_solved` without `puzzle_id` and a `landing` with one; deleting a visitor nulls its events' `visitor_id`.
- [ ] **AC7**: Retention and rollup run and never block the digest.
  - _Verify (unit):_ the cron function rolls up, deletes 91-day-old raw rows and 13-month-old visitors, and the digest route still passes with it throwing.
- [ ] **AC8**: Cached pages stay cached.
  - _Verify (deploy):_ on the preview, `/puzzles` and a solve page return `x-vercel-cache: HIT` on repeat requests with and without the consent cookie.
- [ ] **AC9**: The endpoint rejects junk.
  - _Verify (api):_ `curl -i` with an unknown kind, an unknown puzzle and a bot user agent each return 4xx or 204 with no row written; the 6th rapid request from one IP is rate-limited.
- [ ] **AC10** (human): the user approves the banner wording and the privacy text on the preview.
  - _Verify (deploy):_ share link to the preview; the user's approval recorded in the report.
- [ ] **AC11**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
