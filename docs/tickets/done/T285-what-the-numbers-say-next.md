---
id: T285
title: "What the numbers say to do next: a review of search, traffic, play and feedback data, ending in a ranked plan and its tickets (spike)"
milestone: M13
epic: E17
depends_on: [T325]
migrations: false
requires_human: true
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T285: What the numbers say to do next

## Context

The site now keeps its own record of search (T267), page views (T264), play events (T255), shares (T276), feedback and ratings (T270), and a per-path funnel (T277). The trail opens on 20 December and the special airs on 26 December, so the busiest fortnight the site will have is about to be counted. This spike reads all of it once the trail has run and says what to build next, in order, with reasons.

**The repository is public. No figure from this review goes in a tracked file, a commit message or a PR.** The findings go in `.private/T285-review.md` in the main checkout (git-ignored). The report in `docs/tickets/reports/T285.md` holds the method and the list of tickets filed, with no numbers. The tickets filed say what to build and why in words ("most searchers who see this page do not click"), never with counts.

Read `docs/analytics.md`, SPEC §7.7, the `/admin` pages' data access (`src/lib/data/admin*.ts`), and the earlier reviews in `.private/` (`2026-12-09-traffic-vs-outreach.md`, `quick-play-popularity.md`, `T186-traffic-baseline.md`) first.

## Scope

**In**

- **Run it after the trail has finished:** not before 28 December, so the whole trail and two days after the special are in the data. A first pass may run earlier if the user asks, marked as partial.
- **Read-only SQL on Neon `main`** (always pass the branch id) and the `/admin` views. Cover, for the last 30 days and for the trail's days on their own:
  - **Search:** queries and pages by impressions, clicks and position; pages with many impressions and few clicks; queries the site ranks for but has no page that answers; what changed after T272's snippets.
  - **Arrivals:** referrers, `/go/<tag>` counts, direct against search against social; which efforts brought players and which brought nobody.
  - **The funnel, per path (T277):** view to start to solve, by puzzle type, by entry page, signed in against signed out, phone against desktop. Where people leave.
  - **Play:** types by starts, solve rate and time; dailies against the library; quick play's share; the trail step by step (who started step 1, who reached the accusation); returning players and streaks; the installed app's share if it can be told apart.
  - **After the solve:** shares per solve, prints, ratings, sign-ups, digest opt-ins.
  - **Feedback (T270)** and Sentry: what players and errors say in their own words.
- **Say how sure each finding is.** Small numbers are small numbers: give the count behind every rate, and mark any finding that rests on fewer than about 30 events as a hint, not a result. Known gaps (headless browsers not counted, consent, the 1 December spike already settled) are stated once, not re-argued.
- **End in a plan:** at most eight things to do next, ranked, each with the finding it rests on, the cheapest version that would test it, and how its effect would be measured afterwards. Include "stop doing" items if the data supports any.
- **File the tickets** for the top items the user agrees to (the user reads the private review first; that is the human step), following `_TEMPLATE.md`, colocating with open tickets on the same area (T274, T278) where one exists.

**Out**

- Building any of it.
- New tracking. If the review cannot answer a question because nothing records it, that is a finding; T278 may already cover it.
- Outreach plans, contacts or recipients in any tracked file.

## Notes

- Never suggest quoting traffic or referrer findings to outside contacts.
- Same-day figures are partial; leave today out of every range.
- Charts help: draw them into the private review (static images or the `/admin` views' screenshots), not into the repo.

## Acceptance criteria

- [ ] **AC1**: The private review covers every area in Scope, with the query behind each figure.
  - _Verify (cli):_ `ls .private/T285-review.md` in the main checkout; each section names its SQL or `/admin` view, and each rate has its count.
- [ ] **AC2**: Nothing tracked holds a figure.
  - _Verify (code):_ `git diff origin/main --stat` lists only the report and ticket files; `git diff origin/main | grep -nE "[0-9]+ (views|visits|clicks|impressions|solves|players|users)|[0-9]+%"` has no hit that is a real figure.
- [ ] **AC3**: The plan ranks at most eight next steps, each tied to a finding and a way to measure it.
  - _Verify (cli):_ the plan section of the private review.
- [ ] **AC4** (human): The user has read the review and chosen which steps become tickets.
  - _Verify (cli):_ the report records the user's choices and the ids of the tickets filed, which are in the README index.
