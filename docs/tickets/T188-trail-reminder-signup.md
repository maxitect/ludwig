---
id: T188
title: "Trail reminder: leave an email address on the teaser, confirm it, and get one email when the first clue opens"
milestone: M9
epic: E13
depends_on: [T187]
migrations: true
requires_human: false
preview: true
spec: ["SPEC §5.3", "SPEC §7.3 (opt-in emails)", "SPEC §7.4", "SPEC §7.5", "SPEC §7.7"]
skills: ["/zod4", "/db-trigger", "resend:email-best-practices"]
---

# T188: Trail reminder: leave an email address on the teaser, confirm it, and get one email when the first clue opens

## Context

The teaser (T187), public from 5 December, gathers interest for two weeks before the first clue. Visitors who will not make an account should still be able to ask for a reminder. The count of confirmed addresses is also a number for the January follow-up with the show's producers.

## Scope

**In**

- **The form** on `/snowed-in`, under the start date: one email field, a button ("Remind me") and a sentence of consent wording: one email when the first clue opens, nothing else, address deleted afterwards. No account needed. Signed-in users see their address prefilled.
- **Double opt-in.** Submitting sends a confirmation email with a link. The address counts only once that link's page has been opened and its Confirm button pressed (a POST, because mail scanners prefetch links; the unsubscribe page from T157 is the model). The form's response is the same whether the address is new, pending, confirmed or belongs to an account.
- **One table,** `trail_reminders`: the address (unique, stored lower-cased), `created_at`, `confirmed_at` null, `reminded_at` null. No user FK: an address is not an account.
- **The reminder,** one email on step 1's release date to every confirmed address not yet reminded: the trail's title, two sentences, a link to `/snowed-in`, an unsubscribe link. Sent from the existing `/api/cron/favourite-digest` route (08:00 daily, T157), which calls one new function after its own work. No new cron and no new route. The function is idempotent, a failed send is not recorded so the next run retries, and a failure in it must not fail or block the digest (and the reverse). It does nothing before the release date and nothing once every row is reminded.
- **Unsubscribe** at any time through a signed link in both emails (HMAC as in `src/lib/email/unsubscribe.ts`); it deletes the row.
- **Deletion.** The same function deletes every row, confirmed or not, 14 days after the air date. Unconfirmed rows older than 7 days are deleted on each run.
- **Abuse limits:** the existing rate limiter on the form action, per IP and per address; an address gets at most one confirmation email a day.
- **Privacy wording:** the About page (or the privacy text, wherever the opt-in emails are described today) says what is collected, why, and when it is deleted.
- Tests: the action (same response in every state, rate limit), confirm and unsubscribe (bad token, prefetch changes nothing), the reminder function (before the date, on it, a second run, deletion) and the digest route still passing its own tests with the function failing, and table integrity.
- SPEC: the table in §7.4, the emails and the deletion rule in §7.3, and in §7.7 that the digest cron also sends the trail reminder.

**Out**

- Reminders for each later clue, or any other email to these addresses. One email, then deletion.
- Adding these addresses to the favourites digest or to any Resend audience or broadcast.
- A reminder option in account settings. An account holder uses the same form.
- Analytics events for sign-ups; the count comes from the table.

## Notes

- **No new cron.** SPEC §7.7 says the two T157 crons are the only ones, and that stays true. The reminder and the deletion live in their own module under `src/lib/email/` or `src/lib/data/`, not inside the digest's code; the route only calls them.
- The release date comes from `src/config/trail.ts`. If the air date moves after the reminder has gone, nobody is emailed again.
- The digest cron fires at some point in the hour from 08:00 UTC (SPEC §7.7), which is after London midnight all winter, so the first clue is open when the email arrives. Compare London dates, as the digest does.
- Use the existing sender, layout and signature ("Ludwig"), and React Email templates beside the others in `src/lib/email/templates`.
- Never log an address. Reports and screenshots use `@e2e.test` addresses only; on previews and in development those are not sent to Resend (see `.claude/rules/auth.md` for how the app treats them, and follow it).
- Reading the confirmed count on production for the campaign is a read-only query and needs no approval.
- Migration ticket: serialise with T182.

## Acceptance criteria

- [ ] **AC1**: The form gives the same response in every state and stores a pending row.
  - _Verify (browser + db):_ submit a new `@e2e.test` address, the same one again, and one that belongs to an existing account; the three responses are identical; `select count(*) from trail_reminders` shows one row per distinct address with `confirmed_at` null. Screenshots in both themes at 1280px and 390px.
- [ ] **AC2**: An address is confirmed only by the button.
  - _Verify (browser + db):_ open the confirmation link: `confirmed_at` is still null. Press Confirm: it is set. A tampered token shows "This link is not valid." and changes nothing.
- [ ] **AC3**: The reminder goes once, on or after the release date, to confirmed addresses only.
  - _Verify (unit):_ with the clock before the date the function sends nothing; on the date it sends to the confirmed row and sets `reminded_at`; a second run sends nothing; a pending row is never sent to; a failed send leaves `reminded_at` null.
- [ ] **AC4**: Unsubscribe and deletion work.
  - _Verify (unit + db):_ the unsubscribe POST deletes the row; a run 14 days after the air date leaves the table empty; a run deletes a pending row older than 7 days and keeps a newer one.
- [ ] **AC5**: The form is rate limited.
  - _Verify (api):_ repeated submissions from one client receive the limiter's response after the configured number, and a second confirmation email for the same address within a day is not sent.
- [ ] **AC6**: No cron was added, the digest route is still protected and the migration is on the preview.
  - _Verify (code + deploy):_ `vercel.json` still lists exactly the two T157 crons; `vercel curl --yes --deployment <preview-url> /api/cron/favourite-digest` without the bearer returns 401; Neon MCP `run_sql` on the preview branch lists `trail_reminders`.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
