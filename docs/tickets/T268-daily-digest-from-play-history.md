---
id: T268
title: "The daily digest: today's dailies and picks from your play history, every morning to everyone who opts in"
milestone: M13
epic: E17
depends_on: []
migrations: true
requires_human: false
preview: true
spec: ["SPEC §7.4", "SPEC §7.7"]
skills: ["/zod4", "/db-trigger"]
---

# T268: The daily digest: today's dailies and picks from your play history, every morning to everyone who opts in

## Context

On 2026-12-14 the owner asked why no digest emails were going out. The 08:00 cron was running and recording each run, but nobody qualified. `runFavouriteDigest` (`src/lib/email/dispatch.ts`) only sends when a user has favourited a type and a new non-daily puzzle of that type has been published since their last run, or when they reached a streak milestone yesterday. Both opted-in users had no favourite types and no milestone due. Dailies are excluded on purpose (`selectFavouriteDigests` in `src/lib/data/notifications.ts`).

The owner decided the digest should be a daily email: today's dailies, plus puzzles picked from the player's history by the same scorer as the Desk's "Recommended for you" shelf (`src/lib/recommend.ts`, `getRecommendations()` in `src/lib/data/recommendations.ts`). Read both, `src/app/api/cron/favourite-digest/route.ts`, `src/app/api/cron/streak-nudge/route.ts`, `src/lib/email/templates/favourite-digest.tsx` and `src/lib/email/unsubscribe.ts` first.

## Scope

**In**

### 1. What the email holds

- **Today's dailies:** every puzzle in `daily_puzzles` and `gear_daily` for today's London date, with its title, type and link. A daily the user has already completed is marked as done, not dropped.
- **Picked for you:** the top few non-daily puzzles from `recommend()` for that user, with the same reason line the Desk shows. A puzzle the user has completed is never picked (the scorer already excludes these; keep it that way). Cold-start users get the scorer's discovery picks, so every opted-in user gets suggestions without setting favourites.
- **Milestone:** keep the streak milestone line from the current digest (`STREAK_MILESTONES`).
- **New in your favourite types:** drop this section. Favourites already weigh 40 in the scorer, so new puzzles of a favourite type come through "Picked for you". Say so in the report if a case turns up where they don't.
- Because dailies are always there, every opted-in, verified user gets one email per London day. The "nothing to send, just mark the run" path goes away, except on a day with no dailies, which should not happen; log it as an error if it does.

### 2. Recommendations without a session

- Split `getRecommendations()` so the cron can call the same query for a given `userId`, and the Desk keeps calling it through `requireUser()`. The scorer stays a pure function and is not copied.
- The cron builds every user's picks without one query set per user where that is cheap to avoid: `getCandidates()` is the same for everyone and is read once per run. Say in the report how many queries one run makes for N users.

### 3. Names

- The setting is no longer about favourites. Rename `notify_favourites` and `favourites_digest_at` (migration), the cron path `/api/cron/favourite-digest` (update `vercel.json`), `runFavouriteDigest`, the template, and the settings and admin copy to "daily digest".
- **Unsubscribe links already sent carry the `favourites` kind.** Keep accepting `favourites` as an alias of the new kind, so an old email's link still works.
- Users who already opted in stay opted in. The default stays off.

### 4. Streak nudge

- Unchanged: it still goes at 17:00 only to users whose streak is at risk. Check that nobody gets the nudge and a digest that both say the same thing; the report says how the two differ.

### 5. Docs

- SPEC §7.4 for the renamed columns and §7.7 for the new email. Update `/privacy` if it describes the digest as favourites-only.

**Out**

- New scoring weights or signals. If a weight looks wrong in the email context, note it in the report.
- Choosing the send time per user, or a weekly option.
- Tracking opens or clicks.

## Notes

- **Crons:** never call `/api/cron/*` on a preview without INSTRUCTIONS §3.1's method and the owner's approval. The 08:00 route returns `{skipped:"preview"}` there unless `CRON_ON_PREVIEW=1` (T261). On 2026-12-11 a preview cron emailed 3 real subscribers.
- **Public repo:** screenshots of the email use the local database with made-up users. No subscriber counts in tracked files.
- **The 08:00 route does more than the digest** (trail reminders, trail posts, retention, Web Analytics import). Keep each isolated with `Promise.allSettled` as now.

## Acceptance criteria

- [ ] **AC1**: An opted-in, verified user gets one email per London day with today's dailies and their picks, and a second run the same day sends nothing.
  - _Verify (unit + db):_ with `sendEmail` mocked, two runs on one day send once per user; a user with no favourites and no history still gets dailies and discovery picks; completed dailies show as done; no picked puzzle is one the user completed.
- [ ] **AC2**: The cron's picks match the Desk's for the same user and moment.
  - _Verify (db):_ for a seeded user, the cron's picks equal the first N of `getRecommendations()` signed in as that user.
- [ ] **AC3**: The rename keeps every existing opt-in and every sent unsubscribe link working.
  - _Verify (db + unit):_ after the migration, opted-in users are still opted in; a token made with kind `favourites` unsubscribes from the digest.
- [ ] **AC4**: The email reads well.
  - _Verify (browser):_ rendered email screenshots, Paper and Ink where the template supports both, for a cold-start user, a regular with a milestone, and a user who has done today's dailies.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
