---
id: T266
title: "Your data, your call: delete your account, download your data, and a privacy notice that covers UK GDPR in full"
milestone: M13
epic: E17
depends_on: []
migrations: true
requires_human: true
preview: true
spec: ["SPEC §4", "SPEC §7.3", "SPEC §7.4", "SPEC §7.7"]
skills: ["/zod4", "/db-trigger", "resend:email-best-practices"]
---

# T266: Your data, your call: delete your account, download your data, and a privacy notice that covers UK GDPR in full

## Context

Players with an account keep their play history so they can follow their own progress, and it stays until they ask for it to go (owner, 2026-12-11). Today there is no way to ask except by email, and no way to get a copy. The owner wants the site to comply in full: "anything to comply basically". This ticket gives players the UK GDPR rights in the app itself and brings the privacy notice up to the ICO's checklist.

Read the privacy section on `/about#privacy` (T176, T255), `docs/tickets/reports/T255.md` (consent records, Forget me), `docs/tickets/reports/T143.md` (email flows) and `.claude/rules/auth.md` first.

## Scope

**In**

### 1. Delete my account (right to erasure)

- **A "Delete account" section on `/settings`,** at the foot, in the design system's danger style:
  - It says plainly what goes: progress, solves, stats, favourites, settings, Desk unlocks, sessions and email preferences.
  - It says what stays: anonymous play counts that were never tied to the account, and backups until they roll off (below).
  - The player confirms with their password, or with a confirmation email if the session is not fresh, through an alert dialog that names the account.
- **Use Better Auth's own delete-user flow** (`user.deleteUser`, with its `beforeDelete` and `afterDelete` hooks and fresh-session or verification options) rather than hand-written SQL. Confirm its API in the version we pin.
- **Everything tied to the account goes in one transaction.**
  - Check every table that references `user` (`src/db/schema/core.ts`, `progress.ts`, the Better Auth tables, `admins`, and any per-type attempt tables under `src/puzzles/*/tables.ts`) and add `on delete cascade` where it is missing.
  - Rows keyed by email rather than user id also go when they match the account's email: the trail reminder list, and pending verification or reset tokens.
  - Rate-limit rows keyed to the account go too.
  - `consent_records` and `events` hold no account id (T255), so there is nothing to delete there. Say so in the report.
- **A confirmation email** to the deleted address, through `sendEmail` (T261's guard applies off production), saying the account and its data are gone.
- **Signed-out progress** in `localStorage` (T020) is cleared on the device that deletes the account. The settings page offers "Clear progress on this device" to signed-out players too.

### 2. Download my data (right of access and portability)

- **"Download my data" on `/settings`:** a JSON file built on request:
  - account (name, email, created, verified);
  - settings and favourites;
  - every attempt, with puzzle, type, started, solved, time, checks, hints, reveals and the saved state shape the player can read;
  - streaks and unlocks;
  - email preferences, and whether the address is on the trail reminder list.
- **Built by a data-access function** that calls `requireUser()` and reads only the caller's rows. Use one Server Action or route handler, rate-limited, with no caching.
- **Solutions never go in the export.** It holds only what the player entered, not the answer columns marked **(S)** in SPEC §7.4.4.

### 3. Correcting data (right to rectification)

- The display name is already editable (T065).
- **Add a change of email address,** with Better Auth's change-email flow (verification sent to the new address, notice sent to the old), if it isn't there already (T143 has password change).

### 4. A privacy notice that covers the ICO checklist

Move the privacy text out of `/about` into two pages of its own, `/privacy` (the notice below) and `/cookies` (every cookie and every item of browser storage the site uses). `/about` keeps one line linking to each; the footer and the cookie banner link to them; old `/about#privacy` links redirect. Both pages use a normal reading column like the rest of the site, wide enough on desktop (the present `max-w-xl` text column is too narrow, so check `/about` and the other text pages too and fix any that are, with one shared prose-page layout).

**`/cookies` must be complete and true.** The current text says the site sets "one cookie", which is wrong. Audit the code and a real browser session (signed out, signed in, after Accept, after Reject) and list each, with name, purpose, lifetime and whether it needs consent: `ludwig_consent`, `ludwig_vid` (consent), Better Auth's session cookies when signed in (`session: cookieCache` in `src/lib/auth.ts`; read the real names from a browser), the theme and reduce-motion cookies set from Settings, and the `localStorage` and `sessionStorage` keys (signed-out progress, notation, keyboard and install-hint choices, quick-play and launch-origin state). Say which are strictly necessary and exempt, and which rest on consent. Fix the cookie banner wording if "one cookie" appears there. A test should fail if code sets a cookie or storage key that the page doesn't list.

Rewrite the notice in the existing plain voice, in short paragraphs, keeping what T255 and T264 say about cookies and events. Add what is missing:

- **Who is responsible:** the site's owner as the controller, with the contact address (`CONTACT_EMAIL`). Name the owner only as the About page already does.
- **What we keep and why, with the lawful basis for each:**
  - an account and its play history: contract, to provide the account;
  - email reminders and digests: consent, and each can be switched off;
  - the visitor cookie: consent (T255);
  - anonymous play events and page counts: legitimate interests, to see how the site is used;
  - security logs and rate limiting: legitimate interests.
- **How long each is kept:**
  - an account's play history until the player deletes it or asks;
  - the visitor cookie and its records for 13 months;
  - anonymous events as T264 sets;
  - unconfirmed reminder addresses for 7 days, and the reminder list until 14 days after the air date (T188);
  - backups: Neon's point-in-time restore window. Check the project's setting and state it.
- **Who processes data for us,** and where:
  - Vercel: hosting, Web Analytics and Speed Insights;
  - Neon: the database, in `eu-west-2`;
  - Resend: email.

  Note any transfer outside the UK, and the safeguard each provider states. Check each provider's terms, and don't guess.
- **Your rights:** access, rectification, erasure, restriction, objection, portability, and withdrawing consent. Say how to use each, in the app where it exists and by email otherwise, and that the reply comes within one month.
- **The right to complain to the ICO,** with a link to `ico.org.uk/make-a-complaint`.
- **Children:** the site isn't aimed at children and doesn't knowingly collect their data. Decide in the report, with reasons, whether the ICO's Children's Code applies to a puzzle site of this kind. If it does, list what follows as a new ticket. Don't build it here.
- **When the notice last changed.** Bump `NOTICE_VERSION` only if the cookie banner's own wording changes.

### 5. Handling requests that arrive by email

- **A short runbook in `.private/`** (git-ignored, never committed) for the owner: how to verify a requester owns the address, the SQL or script that exports or deletes an account by email (reusing sections 1 and 2's functions through a `scripts/dev/` command that needs an explicit `--confirm` and a target connection), and the one-month deadline.
- `docs/analytics.md` or SPEC §7.3 points to the runbook's existence without its contents.

**Out**

- A data protection officer, a DPIA, or a records-of-processing document beyond what the notice says (say in the report whether the owner should keep one, with a sentence on why).
- Age verification.
- Deleting anonymous events, page counts or rollups, which hold no personal data.
- Changes to the consent banner (T255) beyond its link.

## Notes

- **The repo is public.** No email address, name or account id in tests, reports, commits or PRs; use `@e2e.test` accounts.
- **Never run the deletion or export on production data** while building. Production deletions happen only through the app, by the player, or by the owner from the runbook.
- **T264** adds per-account views to `/admin`. A deleted account must vanish from them. If T264 has merged, add a test; if not, leave a note in the report for T264.
- **Under Cache Components,** the settings page's per-user parts sit behind `<Suspense>`. The export and delete are dynamic and never cached.
- **Off production, email goes through T261's guard,** so local and preview runs only log.
- **Better Auth's delete-user flow** may need `deleteUser: { enabled: true }` and a verification email template. Add the template to `src/lib/email/templates/` in the house style.
- **Neon backups:** state the restore window as configured (project `bold-term-80947033`), read-only. Don't change it.
- **Read the ICO's guidance** on the right to be informed and on individual rights (ico.org.uk), and cite the pages you used in the report.

## Acceptance criteria

- [ ] **AC1**: A signed-in player can delete their account from `/settings`, and every row tied to it is gone.
  - _Verify (unit, db project + browser):_ an `@e2e.test` account with attempts, favourites, settings, unlocks, sessions, a reminder entry and email preferences is deleted. A query over every table that references `user`, and the email-keyed tables, finds nothing for it. The player is signed out and lands on a confirmation page.
- [ ] **AC2**: Deletion asks for proof and can't be done by accident or by anyone else.
  - _Verify (unit + browser):_ without the password, or with a stale session and no email confirmation, nothing is deleted. A forged request for another user's id is refused.
- [ ] **AC3**: A player can download their data as JSON, with no solution in it.
  - _Verify (unit + browser):_ the export of a seeded account holds every section above and only that account's rows. A test asserts that no (S) column or answer appears in it.
- [ ] **AC4**: A player can change their email address through verification.
  - _Verify (browser):_ locally, the verification link (logged, because it's off production) changes the address, and the old address gets the notice.
- [ ] **AC5**: The privacy notice covers the ICO checklist.
  - _Verify (browser):_ `/privacy` names the controller and contact, the lawful bases, retention for each kind of data, the processors and transfers, every right and how to use it, the ICO complaint link, children, and the date. The report has a checklist against the ICO page, item by item.
- [ ] **AC6**: Signed-out progress can be cleared on the device.
  - _Verify (browser):_ after playing signed out, "Clear progress on this device" empties T020's storage, and the casebook shows nothing.
- [ ] **AC7**: The email-request runbook exists in `.private/`, and its deletion and export command works on a local database.
  - _Verify (cli):_ the command run against `ludwig_t266` with `--confirm` deletes or exports one seeded account; without `--confirm` it only prints what it would do.
- [ ] **AC8**: The new settings sections read well and are accessible.
  - _Verify (browser):_ screenshots at 1280 and 390, Paper and Ink, and `axe` clean.
- [ ] **AC9** (human): the owner approves the new privacy notice and the deletion wording on the preview.
  - _Verify (deploy):_ share link to `/privacy`, `/cookies` and `/settings` on the preview, with the approval recorded in the report.
- [ ] **AC10**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.

- [ ] **AC11**: `/privacy` and `/cookies` exist, are linked, and are not cramped.
  - _Verify (browser + unit):_ both pages at 1280 and 390 in Paper and Ink read in a comfortable column; `/about#privacy` redirects; the cookie list matches a real browser's cookies and storage for each state, and the guard test passes.
