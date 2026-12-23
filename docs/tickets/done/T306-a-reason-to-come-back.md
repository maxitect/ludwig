---
id: T306
title: "A reason to come back: tomorrow's daily for players without an account, the email opt-in on the sign-up form, and a few well-placed prompts to sign up before progress is lost"
milestone: M13
epic: E17
depends_on: []
migrations: true
requires_human: true
preview: true
spec: ["SPEC §7.3", "SPEC §7.7", "SPEC §4.5"]
skills: ["db-trigger", "zod4"]
---

# T306: A reason to come back

## Context

Most players never make an account, and most do not return on a second day. Everything that brings a player back today needs an account: the digest, the streak, the favourites email. A signed-out player's progress lives in one browser and is lost on another device or when the browser clears it, and nothing tells them so. Few accounts take the digest.

Two things are wanted: a hook that works without an account, and a small number of prompts to sign up, placed where signing up plainly helps the player.

## Scope

**In**

- **Design note first**, at the top of the report: the hooks and prompts chosen, where each appears, how often, and what stops each from nagging. Then build.
- **A hook without an account.** Weigh these and build the best one or two:
  - **Tomorrow's daily by email:** on the solved footer of a daily, one line and an address field, "Send me tomorrow's". Double opt-in and one-press unsubscribe, in the pattern of the trail reminder (T188). It sends the day's dailies each morning through the digest's job (T268). A new table for these addresses; an address that later signs up is folded into the account's digest setting.
  - **The installed app:** moved to T308, which offers the install on the solved footer under this ticket's limits. Nothing to build here; count it as one of the day's prompts.
  - **A streak without an account:** the count kept locally and shown on the solved footer of a daily ("2 days running"), with the line that an account keeps it across devices.
  - **A calendar reminder or web push:** say why not, if not.
- **Prompts to sign up**, each at a moment when the benefit is concrete, each dismissible for good:
  - after a signed-out player's third solve, on the solved footer: their progress is kept only in this browser; an account keeps it everywhere (the merge on sign-up exists, T020);
  - on a local streak of two days or more;
  - on the signed-out Casebook and Desk, where the page is mostly empty without an account;
  - when a signed-out player opens a puzzle they began on this device some days ago.
  One quiet line and a link each: no modal, no toast, no blocking the puzzle, and never before or during a solve.
- **Limits, written into SPEC §4.5 beside the feedback rule:** at most one prompt on a page, at most one new prompt a day per browser, a dismissed prompt never returns, and nothing shows to a signed-in player. The feedback rule (nothing ever asks for feedback) is unchanged.
- **The email opt-in is on the sign-up form.** The setting lives in Settings today, where few players go. The form gains one checkbox, "Email me the day's puzzles each morning", unticked by default (a pre-ticked box is not consent under UK GDPR and PECR), with a line saying it can be turned off in Settings or from any email. Ticked, it sets `notify_digest` when the account is created; the first email goes only after the address is verified. The checkbox is a form field, not a column: extend the sign-up schema with it. A player who arrives from an emailed-daily address sees it ticked, since they already chose it.
- **For accounts that exist already**, and for anyone who left the box empty: one quiet line on the Desk and on a daily's solved footer offering the morning email, under the same limits as the sign-up prompts, dismissed for good.
- **Privacy.** The address list is personal data: the privacy notice (SPEC §7.3, T266) gains it, with retention and erasure; `sendEmail`'s guard outside production applies (T261); deletion requests cover it. The user reads the notice's change before merge (the human step).
- **Counting.** Sign-ups by prompt and subscriptions by source go to the existing events (a kind per prompt shown and per prompt followed, no visitor id without consent), shown on `/admin`. The report gives the query that will judge it after a fortnight.

**Out**

- Changing the digest's content or the signed-in emails.
- Social sign-in.
- Any prompt for feedback, ratings or shares.

## Notes

- Never call a cron route on a preview; dry-run the morning job locally as INSTRUCTIONS §3.1 describes.
- Dismissals and counts for signed-out players live in `localStorage` under the keys the storage test allows; add the keys to it.
- The solved footer must not grow or shift (SPEC §4.5 holds its height and CLS under 0.01): the prompt takes a reserved line or replaces one.
- On a trail step the footer already carries the case-file line; no prompt there.

## Acceptance criteria

- [ ] **AC1**: The design note lists each hook and prompt, its place, its trigger and its limit.
  - _Verify (cli):_ First section of `docs/tickets/reports/T306.md`.
- [ ] **AC2**: A signed-out player who solves a daily can leave an address, confirm it, receive the next morning's dailies and unsubscribe in one press.
  - _Verify (db):_ The row after sign-up, after confirmation and after unsubscribe; a negative test that an unconfirmed address is never selected for sending.
  - _Verify (cli):_ The local cron dry-run logs one skipped send to the confirmed fake address and none to the unconfirmed one.
  - _Verify (browser):_ The flow at 390px and 1280px in both themes.
- [ ] **AC3**: Each sign-up prompt appears at its trigger and nowhere else, never to a signed-in player, never during a solve, never on a trail step.
  - _Verify (browser):_ A spec per prompt: absent before the trigger, present after, absent when signed in.
- [ ] **AC4**: The limits hold: one a page, one new a day, dismissed for good.
  - _Verify (unit):_ The rule function's cases.
  - _Verify (browser):_ Dismiss, reload and re-trigger: it stays gone.
- [ ] **AC5**: Signing up from a prompt keeps the local progress and any emailed-daily address becomes the account's digest setting.
  - _Verify (browser):_ Solve three signed out, follow the prompt, sign up, and find the three in the Casebook.
  - _Verify (db):_ The address row is gone and `notify_digest` is set.
- [ ] **AC5b**: The sign-up form has the morning-email checkbox, unticked by default; ticking it sets `notify_digest` on the new account, leaving it sets nothing, and no digest is sent to an unverified address.
  - _Verify (browser):_ The form at 390px and 1280px in both themes; sign up once with it ticked and once without.
  - _Verify (db):_ `user_settings.notify_digest` for both accounts; the digest job's selection excludes the unverified one.
- [ ] **AC6**: The solved footer does not move when a prompt shows.
  - _Verify (browser):_ CLS under 0.01 on a signed-out solve that triggers the prompt, in the panel layout and in solve mode.
- [ ] **AC7** (human): The user has read the privacy notice's change.
  - _Verify (cli):_ The report records it.
- [ ] **AC8**: Prompts shown and followed, and subscriptions, are counted and on `/admin`.
  - _Verify (db):_ The event rows after AC2 and AC3's runs.
- [ ] **AC9** (deploy): The flow works on the PR's preview and no email leaves it.
  - _Verify (deploy):_ `vercel curl` the subscribe endpoint on the preview; runtime logs show the send skipped outside production.
- [ ] **AC10**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
