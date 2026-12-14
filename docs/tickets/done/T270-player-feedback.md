---
id: T270
title: "Player feedback, only when they want to give it: report a problem with a puzzle, rate one once solved, or tell us about a type or the site"
milestone: M13
epic: E17
depends_on: []
migrations: true
requires_human: false
preview: true
spec: ["SPEC §4.5", "SPEC §7.3", "SPEC §7.4", "SPEC §7.7"]
skills: ["/zod4", "/db-trigger"]
---

# T270: Player feedback, only when they want to give it

## Context

The only way for a player to tell us anything is the `CONTACT_EMAIL` on `/about`. On 2026-12-14 the owner asked for a way to collect feedback on a specific puzzle, a puzzle type and the site as a whole.

Decisions the owner has already made:

- **Feedback is opt-in, always.** It exists for players who want to give it, and nothing ever asks for it. No modal, no toast, no banner, no email, no prompt after a solve, no nudge.
- **No polymorphic relations.** A `feedback` row has no subject columns. It links to whatever it is about through join tables, one per kind of subject.

A wrong answer or an ambiguous clue breaks the promise that every puzzle has exactly one solution, so problem reports on a puzzle matter most. Ratings come next, and type and site feedback last.

Read `src/components/puzzle/puzzle-menu.tsx`, `src/components/puzzle/solve-chrome.tsx`, `src/db/schema/core.ts`, `src/db/schema/progress.ts` (`userFavouriteTypes` is the nearest pattern for a per-user join), `src/lib/data/account-delete.ts`, the export in `src/app/api/account/export/`, `scripts/scrub-preview.ts` and `docs/tickets/done/T262-admin-analytics-dashboard.md` first.

## Scope

**In**

### 1. Tables (strict 3NF, no polymorphic FKs)

- **`feedback`**: `id`, `user_id` fk→`user` (nullable, `on delete cascade`), `reason` fk→ a `feedback_reasons` lookup, `body` text (required, length-checked), `reply_email` (nullable, only for a signed-out sender, CHECK that it is null when `user_id` is set), `created_at`, `resolved_at` (nullable).
- **`feedback_reasons`** lookup, seeded like the other lookups: on a puzzle, *wrong answer or more than one answer*, *clue or wording*, *display or controls*, *other*; on a type or the site, *bug*, *idea*, *other*. A column on the lookup says which subject each reason applies to.
- **Join tables**, each keyed by `feedback_id` (pk, fk→`feedback`, `on delete cascade`) so a row is about one subject at most:
  - `feedback_puzzles` (`feedback_id`, `puzzle_id` fk→`puzzles`, `on delete cascade`);
  - `feedback_puzzle_types` (`feedback_id`, `type` fk→`puzzle_types`).
- A `feedback` row with no join row is about the site.
- **A constraint trigger** (deferrable, initially deferred, so the row and its link go in one transaction) rejects feedback that has both join rows, and feedback whose reason does not apply to its subject. Never store a puzzle's type next to the puzzle; it is derived.
- **`puzzle_ratings`**: (`user_id`, `puzzle_id`) pk, both `on delete cascade`, `liked` boolean, `rated_at`. One rating per player per puzzle, which the player can change or take back. A trigger allows a rating only when the player has a solved attempt on that puzzle.
- Add both tables to the T266 export (the caller's own feedback and ratings) and to the cascade test that checks every FK to `user`.

### 2. Where players can give it (each only when they choose to)

- **Report a problem with this puzzle:** an item in `PuzzleMenu`, and a quiet text link in the solve chrome where the menu is not shown (desktop board-and-panel). Available before and after the solve. It opens a dialog with the puzzle reasons and a note.
- **Rate it:** once solved, two small `secondary` toggle buttons in the solved footer, "Liked it" and "Not for me", signed-in only. They show nothing until pressed. Pressing the selected one again removes the rating. Signed out, the buttons do not show.
- **A type:** a "Feedback on <type name>" link at the foot of each type page, opening the same form with the type filled in.
- **The site:** "Feedback" in the site footer, going to `/feedback` with the site reasons, a note and, when signed out, an optional reply email.
- **Never prompted:** no auto-opening dialog, no toast after a solve, no feedback line in any email, and no count of unrated puzzles anywhere.

### 3. Actions and abuse

- `submitFeedback` and `setPuzzleRating` follow the action pattern (auth when present, Zod, data access, revalidate). Signed-out feedback is allowed.
- Rate-limit `submitFeedback` with the existing limiter, per account or per IP: 5 an hour. Cap `body` at 2,000 characters. No links are rendered from feedback anywhere, and the body is shown as plain text.
- The answer a player has entered is never sent with a report. A report says which puzzle, not what the player tried.

### 4. Owner side

- **`/admin/feedback`** in the admin navigation, under the same rules as every other admin page (`requireAdmin()`, not-found for anyone else, nothing cached). It shows open reports first, filters by subject (puzzle, type, site) and reason, has a "Mark resolved" action, and links each report to its puzzle's admin page.
- **Ratings** on `/admin/puzzles/<type>` and `/admin/puzzles/<type>/<slug>`: liked, not-for-me and the share liked, per puzzle and rolled up per type. Never shown to players.
- **One email:** a *wrong answer or more than one answer* report emails `CONTACT_EMAIL` at once, through `sendEmail` (so the T261 guard applies), with the puzzle, the reason and the note. No other reason sends anything.

### 5. Privacy and retention

- `/privacy`: what feedback and ratings hold, why, and for how long. A reply email is used only to answer that message.
- Retention: the 08:00 retention job deletes feedback 2 years after `created_at`. Ratings go with the account.
- Preview scrub: delete every `feedback` row from a signed-out sender, and every row from an account the scrub deletes (the cascade covers those).

### 6. Docs

- SPEC §4.5 for the entry points and the no-prompt rule, §7.4 for the tables and triggers, §7.3 for the export, §7.7 for `/admin/feedback`.

**Out**

- Public ratings or review text on puzzle cards.
- Replying to feedback from inside the app (the owner replies by email).
- A difficulty vote. Revisit once there are ratings to look at.

## Notes

- **Public repo:** no feedback text, emails or rating counts from production in tracked files, reports or screenshots. Use made-up rows locally.
- **Crons:** verify retention on a local database only (INSTRUCTIONS §3.1).
- The deferred constraint trigger is the first in the project to check across join tables. Write it with `/db-trigger` and cover every rejected shape in the `db` tests.

## Acceptance criteria

- [ ] **AC1**: The schema has no polymorphic relation, and the database rejects feedback with two subjects or a reason that doesn't fit its subject.
  - _Verify (db):_ db tests insert feedback with both join rows, with a puzzle-only reason on the site, and with a rating without a solve, and expect each to fail. Valid puzzle, type and site feedback commit. Deleting a user or a puzzle cascades.
- [ ] **AC2**: A player can report a problem with a puzzle before and after solving, signed in or out, and the answer they entered is not sent.
  - _Verify (e2e):_ a spec opens the report from `PuzzleMenu` on a phone and from the solve chrome at 1280, submits it, and finds the row locally with its `feedback_puzzles` link. The request payload holds no attempt state.
- [ ] **AC3**: A signed-in player can rate a solved puzzle, change the rating and take it back. Signed out, or before solving, the buttons do not show.
  - _Verify (e2e + db):_ the spec rates, switches, unrates and checks `puzzle_ratings` each time. `setPuzzleRating` with no solved attempt is rejected.
- [ ] **AC4**: Nothing ever asks for feedback.
  - _Verify (e2e):_ solving a puzzle, signing in and visiting a type page open no dialog or toast about feedback. No email template mentions feedback.
- [ ] **AC5**: Type and site feedback work from the type page link and `/feedback`, and `submitFeedback` is rate-limited.
  - _Verify (unit + e2e):_ the sixth submission in an hour is refused with a message. Screenshots of `/feedback` and the report dialog at 1280 and 390, in Paper and Ink.
- [ ] **AC6**: `/admin/feedback` and the rating views are admin-only, and a wrong-answer report emails the owner.
  - _Verify (unit + browser):_ each new data export rejects with no session and with no `admins` row. Signed out and as an ordinary account, the page shows not-found with no data in the HTML or RSC payload. A unit test shows a wrong-answer report calls `sendEmail` once to `CONTACT_EMAIL` and other reasons do not.
- [ ] **AC7**: Feedback and ratings appear in the account export, are deleted with the account, are covered by `/privacy`, and feedback past 2 years is pruned.
  - _Verify (db):_ export, deletion and retention tests on local data.
- [ ] **AC8**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ submit site feedback as the `@e2e.test` account on the preview, then read-only `run_sql` on `preview/<branch>` shows the row.
- [ ] **AC9**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
