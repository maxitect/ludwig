---
id: T262
title: "Admin dashboard: a private /admin page that charts T255's analytics, open only to accounts in an admins table"
milestone: M13
epic: E17
depends_on: [T255]
migrations: true
requires_human: true
preview: true
spec: ["SPEC §6", "SPEC §7.3", "SPEC §7.4", "SPEC §7.7"]
skills: ["dataviz"]
---

# T262: Admin dashboard: a private /admin page that charts T255's analytics, open only to accounts in an admins table

## Context

T255 records play events in our Postgres but leaves reading them to hand-run SQL. This ticket puts the answers on a page that the site's owner sees when signed in. The app has no notion of an admin today, so it adds one, kept in the database: an account is an admin when it has a row in `admins`. There will be one admin, the owner.

## Scope

**In**

- **Table** `admins`: `user_id` (primary key, foreign key to `user`, on delete cascade) and `granted_at`. A row is added or removed by SQL only. No Server Action, seed, env var or sign-up path writes it.
- **Authorisation:** `requireAdmin()` in `src/lib/data/user.ts` builds on `requireUser()`, so it checks the session row and not the cookie cache, then looks for the `admins` row. The page and every function in `src/lib/data/admin.ts` call it.
- **Page** `/admin`:
  - A visitor who is signed out, or signed in without an `admins` row, gets the same not-found page as an unknown URL.
  - `noindex`, absent from the sitemap, and not listed in `robots.txt`.
  - Admins get a link to it on `/settings`. Nobody else sees the link.
- **Figures,** over a chosen range of 7, 30 or 90 days:
  - tiles: starts, solves, hints, shares, new accounts, and the share of play events from consenting visitors;
  - starts and solves per day;
  - starts, solves and completion rate per puzzle type, split by signed in and signed out;
  - most-played puzzles;
  - the funnel from landing to start to solve per campaign (consenting visitors only);
  - starts by country and device;
  - a link to Vercel Web Analytics for page views and referrers.
- **Charts** reuse the parts in `src/components/casebook/` (T160), in the design system, each with a visually hidden table of its data.
- **States:** no events yet, and a failed query shown as an error in place of the chart that needed it.
- **SPEC:** `admins` in §7.4.3, the admin check in §7.3 and the dashboard in §7.7. Add `requireAdmin()` to `.claude/rules/auth.md`, and point `docs/analytics.md` at the page.

**Out**

- Granting or revoking admins in the UI, and any other admin feature (editing puzzles, managing users).
- Any list of individual users or visitors: aggregates only.
- Copying page views in from Vercel.
- Export, alerts or email reports.

## Notes

- The URL is not a secret, since the repo is public. The `admins` check is the protection.
- A flag on `user` would mean changing Better Auth's generated schema, and could surface in the session sent to the browser. A separate table avoids both.
- Leave `/admin` out of `proxy.ts`: redirecting to sign-in would treat it differently from an unknown URL. Under Cache Components a `notFound()` inside `<Suspense>` streams after a 200 status, so test for the absence of data and not only the status code.
- Never put the figures under a shared `use cache`. Load them once per visit and don't poll, because each query wakes Neon.
- Read complete days from `daily_event_counts` and today from `events`. Figures the rollup doesn't hold (per puzzle, per device, the funnel) come from `events`, which T255 keeps for 90 days; hence the longest range.
- Days are London days, as in the other stats views.
- The repo is public, and a preview's Neon branch is a copy of production. Take the report's screenshots on a local database with made-up events, never on a preview.

## Acceptance criteria

- [ ] **AC1**: Only an admin sees the dashboard.
  - _Verify (browser):_ on a local production build, open `/admin` signed out, signed in as an ordinary account, and signed in as an account with an `admins` row. The first two show the not-found page, with no figure in the HTML or the RSC payload; the third shows the dashboard.
- [ ] **AC2**: Every admin read authorises for itself.
  - _Verify (unit):_ each export of `src/lib/data/admin.ts` rejects for no session and for a session without an `admins` row.
- [ ] **AC3**: Removing the row removes access at once.
  - _Verify (browser + db):_ delete the `admins` row while signed in, then reload. The not-found page shows without signing out.
- [ ] **AC4**: The figures match the events.
  - _Verify (unit, db project):_ with a fixed set of events across two London days, each read returns the expected counts, rates and funnel, and no event is counted twice where the rollup meets today.
- [ ] **AC5**: The page is not discoverable.
  - _Verify (api):_ `/sitemap.xml` and `/robots.txt` don't contain `/admin`, the response carries `noindex`, and `/settings` links to it only for an admin.
- [ ] **AC6**: It reads well and is accessible.
  - _Verify (browser):_ local screenshots with made-up events in both themes at 1280px and 390px, for the full, empty and error states. No horizontal page scroll, and `axe` is clean.
- [ ] **AC7** (human): the user approves adding their account to `admins` on production, and sees the dashboard there.
  - _Verify (deploy):_ after the merge, with approval, insert the row on production `main`. The user confirms that `/admin` loads for them.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
