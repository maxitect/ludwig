---
id: T186
title: "Trail launch: live cards on the home page and Desk, end-to-end spec, air-date runbook and traffic baseline"
milestone: M9
epic: E13
depends_on: [T185, T188, T195]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §5.3", "SPEC §7.7", "SPEC §8.2"]
skills: []
---

# T186: Trail launch: live cards on the home page and Desk, end-to-end spec, air-date runbook and traffic baseline

## Context

The trail is built and the teaser (T187) already links to it. This ticket turns the teaser's cards into live ones from the day step 1 is released, guards the trail with an end-to-end spec, and prepares the two things the campaign needs afterwards: a one-line change when the BBC announces the air date, and honest numbers for the January follow-up.

## Scope

**In**

- **Live cards.** The home page and Desk cards from T187 say "coming" until step 1's release date and from then say how many clues are open today (derived from `src/config/trail.ts`, never a literal date). The reminder form (T188) leaves the page on the same date.
- **After the air date** the card stays for 14 days (the New window) and then goes; the nav entry and the route remain.
- **End-to-end spec** `e2e/trail.spec.ts`, run with `TRAIL_AIR_DATE` in the past: the landing's states, the soft lock opening after a solve, a fact appearing in the case file, and the accusation. It solves through the same helpers the type specs use; it does not re-test each type.
- **Air-date runbook** in `docs/research/snowed-in-case.md`: where to check for the announcement (the sources in the README's M9 section), then change the constant, merge, then the checks to run on production (the seven `published_at` values by Neon MCP, the landing's dates) and how late the change can safely be made (step 1 releases six days before the air date).
- **Traffic baseline** in `docs/analytics.md` (create it if T177 has not): the Vercel MCP `aggregate_pageviews` calls for `/snowed-in` and the seven solve routes, and the SQL for attempts and solves per step, new accounts per day and confirmed reminder addresses (T188). Record the baseline week of 7 to 13 December in a private report outside the repo (it is public) so the launch week has something to be compared with.

**Out**

- Custom analytics events or UTM reporting (T177, blocked on the Hobby plan). Page views by route and counts from our own database are the measure.
- Emailing existing users about the trail. If wanted, it is a new ticket: the opt-in emails cover favourites and streaks only (T157).
- The January follow-up email itself.

## Notes

- **The air date is the agent's to find** (user, 2026-11-30). Follow the rule in the README's M9 section: search at the start of the ticket and again before opening the PR. If the BBC has announced the date, set the constant in this ticket. If it has not, the runbook says where to look and the report says when the last check was made and what it found. The user decides only whether to announce the trail anywhere.
- The cards read the same cached trail data as the landing, so they can lag London midnight by up to an hour (SPEC §7.7). Do not add a revalidation for this.
- Watch ISR writes: the landing and seven solve pages are a handful of entries, but a card on the home page must not add a new cache variant per visitor. Player-dependent parts stay behind `<Suspense>`.
- The Open Graph image must not use the show's title card, logo or cast photographs.
- Reads from production data for the baseline are read-only and need no approval; anything written to production does.

## Acceptance criteria

- [ ] **AC1**: Before step 1's date the cards are teasers and no puzzle is reachable.
  - _Verify (browser + api):_ with the default anchor and today's date before 19 December: the cards say the trail is coming and give the start date, and every step URL returns 404.
- [ ] **AC2**: From step 1's date the cards count the open clues.
  - _Verify (browser):_ with `TRAIL_AIR_DATE` set so that three steps are released, the home page and Desk cards say three steps are open and link to `/snowed-in`, and the reminder form is gone. Screenshots in both themes at 1280px and 390px.
- [ ] **AC3**: The end-to-end spec passes locally and in CI.
  - _Verify (e2e):_ `pnpm test:e2e trail` passes; the PR's `all-checks` result is success and the report states each job's result.
- [ ] **AC4**: Changing the air date is one line and the runbook's checks work.
  - _Verify (deploy):_ on the PR's preview, change the constant by one day, redeploy, and run the runbook's checks; all seven dates move and the landing shows the new dates.
- [ ] **AC8**: The air date was checked and the constant reflects the result.
  - _Verify (web):_ the report gives the date and time of the last search, the sources opened with their URLs, and either the announced date (with the constant set to it and the seven dates confirmed on the preview) or a statement that none of the sources gives one.
- [ ] **AC5**: The baseline queries return data.
  - _Verify (deploy):_ run each call and query in `docs/analytics.md` against production for 7 to 13 December (or the days available). The repo is public, so the output stays out of it: the report says only that each returned data, and the figures go in a private report outside the repo.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
