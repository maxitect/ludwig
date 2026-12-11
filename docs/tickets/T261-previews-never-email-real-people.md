---
id: T261
title: Previews and local runs never email real people
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: true
preview: true
spec: ["SPEC §7.3", "SPEC §7.7"]
skills: ["resend:email-best-practices"]
---

# T261: Previews and local runs never email real people

## Context

Previews can email real people. Each preview's Neon branch is a copy of production, so it holds real subscribers and accounts, and `RESEND_API_KEY` is set for Preview as well as Production. A preview whose cron route is called, for example to dry-run T253's posts with a branch-scoped `TRAIL_AIR_DATE`, also runs `runTrailReminders` and would send real reminders. Links in those emails would point at the preview: an unsubscribe link would write to the preview database, not production.

`sendEmail` (`src/lib/email/send.ts`) only logs when the key is missing or the address is on a reserved domain. Every other path on a preview sends for real. The same exposure applies to:

- the favourites digest;
- the streak nudge;
- the trail confirmation;
- Better Auth's verification and reset emails;
- the T253 owner email (only dry-run by its own flag).

All of it is reachable from any preview, or from an agent's local run against a production copy.

## Scope

**In**

- **One guard in `sendEmail`:** outside `VERCEL_ENV === "production"` it sends only to an allowlist. That is `@e2e.test` and other reserved domains (which it logs as now), plus the owner's own address for manual tests (`CONTACT_EMAIL` from `src/config/about.ts`). Every other recipient is logged with its domain only and skipped, and the caller sees it as sent so flows keep working. Unit tests cover production, preview and development, and the allowlist.
- **Production-only key:** remove `RESEND_API_KEY` from the Preview environment in Vercel, unless T143's preview auth flows need it; the guard alone must be enough either way. This is a Vercel setting change, so it needs the user's approval. List the exact command in the report.
- **Cron routes on previews:** `/api/cron/*` returns early on a preview unless an explicit `CRON_ON_PREVIEW=1` is set, and even then email goes through the guard. Document how to dry-run a cron on a preview safely (T253's AC5 method) in `docs/tickets/INSTRUCTIONS.md` §3.1.
- **Email links:** every email built on a preview uses the production origin for unsubscribe links, or none at all, so a link never writes to a preview database. Check `authBaseURL` and each template's `baseUrl`.
- **SPEC §7.3** states the rule: only production emails real people.

**Out**

- Changing what production sends.

## Notes

- `sendEmail` already throws in production when the key is missing; keep that.
- Agents run crons and builds against copies of production data (preview branches, `ludwig_t*` local databases seeded from content only). Grep for every `sendEmail` caller and every Better Auth `sendVerificationEmail`/`sendResetPassword` hook, so none bypasses the guard.

## Acceptance criteria

- [ ] **AC1**: On a preview, a cron run with real subscriber rows sends nothing to a non-allowlisted address and logs the domain only.
  - _Verify (unit + deploy):_ unit tests for the guard, then a preview with `CRON_ON_PREVIEW=1` and a seeded fake subscriber at a real-looking domain. The runtime logs show the skip, and Resend's log shows no send.
- [ ] **AC2**: Production still sends.
  - _Verify (unit):_ with `VERCEL_ENV=production` the guard passes every address through.
- [ ] **AC3**: No email built on a preview links to a preview origin.
  - _Verify (unit):_ render each template with a preview `baseUrl` and assert every `href` origin is `SITE_URL`, or that there is no link.
- [ ] **AC4** (human): `RESEND_API_KEY` is Production-only, or the report says why Preview keeps it.
  - _Verify (cli):_ `vercel env ls preview | grep RESEND` prints nothing.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
