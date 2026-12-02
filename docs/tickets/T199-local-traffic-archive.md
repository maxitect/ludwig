---
id: T199
title: Archive daily traffic into a local SQLite file with a launchd job (low priority)
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: true
preview: false
spec: []
skills: []
---

# T199: Archive daily traffic into a local SQLite file with a launchd job

## Context

Vercel Web Analytics keeps a limited window on the Hobby plan, and traffic figures must never be committed (the repo is public; user, 2026-12-02). The user wants an archive on this laptop: a local SQLite file filled by a launchd job, not the app database or a cron job (user, 2026-12-02). **Extremely low priority**: run it only when nothing else is ready.

## Scope

**In**

- `scripts/dev/traffic-archive.mts`: fetches complete days only (up to yesterday, Europe/London) and writes them to `.private/traffic.sqlite` (the main checkout's `.private/`, excluded via `.git/info/exclude`). It catches up on every missed day since the last row and is idempotent (upsert by day and path), so re-runs never duplicate.
- Data per day: page views and visitors, site-wide and per path, from Vercel Web Analytics through the Vercel CLI (`vercel api …` on the analytics endpoint the Vercel MCP's `aggregate_pageviews` uses; confirm the endpoint first and say which in the report). Optionally, read-only from production Neon: new accounts, and attempts and solves per trail step (the queries in `docs/analytics.md`).
- A launchd agent plist (kept in `.private/`, with a `pnpm traffic:install` or documented `launchctl bootstrap` step) that runs the script daily and catches up after sleep.
- A short section in `docs/analytics.md` on how to install, run and query the archive. No figures in the repo.

**Out**

- Storing anything in the app database or a hosted service.
- Dashboards.

## Notes

- Use Node's built-in `node:sqlite` if the local Node supports it, to avoid a new dependency; otherwise ask.
- Never print or store secrets; the CLIs' own auth is enough.
- `requires_human`: the user loads the launchd agent on their own machine if the agent can't.

## Acceptance criteria

- [ ] **AC1**: A run fills `.private/traffic.sqlite` with every complete day available, and a second run adds no rows.
  - _Verify (cli):_ run the script twice; `sqlite3 .private/traffic.sqlite "select count(*) …"` is the same both times, and the latest day is yesterday.
- [ ] **AC2**: The launchd job is loaded and runs.
  - _Verify (cli):_ `launchctl print gui/$(id -u)/<label>` shows the job and a last exit status of 0 after a kicked run (`launchctl kickstart`).
- [ ] **AC3**: No traffic figure is in any committed file.
  - _Verify (cli):_ `git diff origin/main...HEAD` contains queries and docs only.
- [ ] **AC4**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
