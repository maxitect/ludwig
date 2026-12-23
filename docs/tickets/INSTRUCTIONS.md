# Ticket Execution Instructions

This file is the shared reference for the agentic build. The roles live elsewhere:

- **Orchestrator:** the `/ludwig-orchestrate` skill, `.claude/skills/ludwig-orchestrate/SKILL.md`. It runs `pnpm preflight` itself and rewrites `PROMPT.md` (git-ignored) when the session ends.
- **Implementer:** `.claude/agents/ticket-implementer.md` (Sonnet, own worktree).
- **Reviewer:** `.claude/agents/ticket-reviewer.md` (Opus, in the implementer's worktree).

Everything about _what_ to build and _how the code should look_ lives in:

- `docs/SPEC.md`: the product, puzzle rules, design system and data model. Tickets cite sections as `SPEC §x.y`.
- `docs/PLAN.md`: milestones, principles and the definition of done (`PLAN §5.3`).
- `CLAUDE.md` and `.claude/rules/*.md`: coding rules. These load automatically.
- `.claude/skills/`: `/new-puzzle-type`, `/db-trigger` and `/zod4`.

Do not restate those documents in reports or code comments. Follow them.

The ticket index and dependency order are in `README.md`, in this folder.

## 1. Scripts

Each prints one `PASS` line, or `FAIL: <step>`, the last lines of output and the path of the full log. Read the log only when the tail isn't enough.

| Script | Who runs it | What it does |
|---|---|---|
| `pnpm ticket:setup <id>` | implementer, in its worktree | Names the branch `ticket/<id>-<slug>`, installs, creates `ludwig_<id>`, writes `.env.local`, migrates and seeds. Idempotent |
| `pnpm ticket:gates --specs <names>` | implementer, and reviewer between rounds | The same steps with only the named e2e specs; leaves `gates.narrow`, which satisfies the Stop hook and never `ticket:merge` |
| `pnpm ticket:gates` | reviewer, once on the final code | typecheck, lint, test, build (migrating and seeding first), `puzzles:verify`, then the e2e specs the branch selects; records the tree they passed on, and the specs run, in `.verification/<id>/gates.ok` |
| `pnpm ticket:stop-check` | implementer's Stop hook | Blocks finishing until the report is committed, a narrow or full gate passed on the current code and the PR is open and pushed |
| `pnpm ticket:status` | orchestrator | In-flight tickets (PR, report, verdict, worktree) and the tickets whose dependencies are all done |
| `pnpm ticket:merge <id>` | orchestrator | Verdict, ready-for-review, gate stamp, staleness, mergeability and CI checks, then squash-merge, sync `main` and sweep |
| `pnpm ticket:archive` | orchestrator | Moves every ticket the README marks `done` into `docs/tickets/done/` (`git mv`) and rewrites links to it. Idempotent; run it with each status update |
| `pnpm ticket:cleanup` | orchestrator, preflight | Sweeps every merged ticket's worktree, branches, databases, dev server and Neon preview branch |

## 2. Verification

### 2.1 Gates

**One full run per ticket (user, 2026-12-23).** The implementer runs `pnpm ticket:gates --specs <names>` with the specs for what they touched; the reviewer runs the full `pnpm ticket:gates` once, at the end, on the final code. Reviews nearly always change code, so an implementer's full run was thrown away, and it held up every other gate. A test that fails is a failed AC, in either run.

The last step, `e2e`, is where the end-to-end suite runs: CI runs it only on a pull request labelled `full-ci` (T311). It runs the Playwright specs the branch selects (`scripts/ci-changes.mts`, against the merge base with `origin/main`) on the desktop, mobile and iphone projects (the Firefox `landing-fallback` project is visual-only and Firefox is not installed on the dev machines, so it runs nowhere since T198). It builds nothing: it starts the build the gate just made with `pnpm start` on the ticket's port (`3000 + id`) with `VERCEL_ENV=preview`, and stops the server when it ends. The `build` step migrates and seeds the ticket database first, because the build prerenders from it. It reads the branch's commits, so commit before running the gates. A change to shared code, CI or dependencies selects every spec, and they all run here: allow about 7 minutes on a quiet machine. A change to the trail also gets the trail specs against a second build with `TRAIL_AIR_DATE` in the past, on a database of its own (`ludwig_<id>_trail`, dropped by the sweep, so released dates never reach the ticket database, which every build prerenders from); the step then removes `.next`, so rebuild before the next `pnpm start`. With no app files changed it skips silently. The stamp records which, and `ticket:merge` and the Stop hook refuse one that is for other code, that lacks a spec or trail run the branch selects, or that is the old "skipped (CI runs every spec)". The report's Gates line lists the e2e specs that ran (or says "every spec"), or why the step skipped.

**One full e2e run at a time.** The step (not a `--specs` run, which uses two workers and doesn't wait) takes a lock in the main checkout (`.verification/e2e.lock`), so a second gate waits for the first. The kernel holds the lock (`lockf`) and frees it when the gate ends, crashes or is killed. The file stays behind and names the last holder: never delete it.

**Visual tier (T198).** Tests tagged `@visual` (the landing's camera and wall animation in `landing-walls.spec.ts`, the size and screenshot sweeps in `desktop-layout.spec.ts`, and the 3D desk's drawer interactions in `desk-drawers.spec.ts`, whose listing, lock and shelf checks stay in CI) never run in CI: its e2e jobs pass `--grep-invert=@visual`, and no scheduled run exists. They run locally only, through `pnpm test:e2e:visual` (against a running `pnpm start`; set `PLAYWRIGHT_BASE_URL`; it also runs the `@perf` scrub test on the `mobile-perf` project, which the gate does not) and through the ticket gate: when the branch touches what a visual spec guards (`visualGuards` in `scripts/ci-changes.mts`: the marketing routes and what the landing imports, which is the brand, shell and trail components, the button and the shared chess board, for `landing-walls`; the puzzle, shell, brand and ui components, shared solver code and the `(app)` routes for `desktop-layout`; the desk and three.js components and the Desk section for `desk-board` (the drawing board's touch and keyboard runs); the desk and three.js components, the Desk's data and `content/desk.ts` for `desk-drawers`; `globals.css` and the root layout for both; or the spec itself), the `e2e` step runs that spec in full, also when every spec runs, where the other @visual tests are left out as CI leaves them out. Implementers and reviewers of such tickets must see those specs in the Gates line. New slow animation, frame-sampling or size-sweep tests get `{ tag: "@visual" }` on their `describe`, and a guard entry if they belong to a new file.

**Load (T280).** Other agents' gates share the machine, and a WebGL scene's first frame then takes longer than a test budget sized for a quiet one. The `@visual` describes that wait on that frame (`desk-scene`, `desk-drawers`, `casebook-pick-up`) retry once, and the gate's stamp says how many tests passed only on the retry. The Casebook's frame-step specs also measure first and skip their limits when the load is above 1 per core (`machineBusy()` in `e2e/helpers/load.ts`). Every other `@visual` spec the branch's guards select runs in full whatever the load: if one fails on a busy machine, read its trace, and re-run the gate when the machine is quieter rather than skip it. The `test` step is `pnpm test --changed origin/main` followed by `pnpm test:tree`, because the tests that read the source tree (kitchen-sink coverage, raw tokens, browser storage) are never selected by `--changed`.

Ticket files live in `docs/tickets/` until their README status is `done`, then in `docs/tickets/done/`. Resolve a ticket path in both.

### 2.2 Methods

Each AC names one or more methods. Each method has a set of tools you must use; mocks are not a substitute.

| Method | How to verify | Evidence to capture |
|---|---|---|
| `db` | Query the local database directly: `psql "$DATABASE_URL" -c "…"`. Use transactions for negative tests (`BEGIN; … ; ROLLBACK;`) | The exact SQL plus its output, including error messages for expected failures |
| `api` | Run the dev server (section 3) and call it with `curl -i`. For a deployed preview, use `vercel curl` (section 3.1). For Better Auth, use `POST /api/auth/sign-up/email` and `/sign-in/email` with JSON, keep cookies with `-c/-b cookies.txt`, and post Server Actions through the page (a browser test) rather than by hand-crafting action IDs | The command plus the status line and relevant headers and body |
| `browser` | Prefer an isolated headless `@playwright/test` script against the dev server (section 3). With the Playwright MCP: `browser_navigate`, `browser_snapshot` before interacting, then `browser_click`/`browser_type`, and `browser_console_messages` to check for errors. Take a `browser_take_screenshot` for anything visual | The snapshot excerpt or screenshot path, and console errors (must be none unless the AC allows them) |
| `next` | Next devtools MCP: `nextjs_index` and `nextjs_call` to inspect routes, build and runtime errors | The tool output excerpt |
| `unit` | Vitest. The named test file must exist and pass | The test names and the pass output |
| `cli` | Run the named script or command | The command plus its output and exit code |
| `deploy` | Platform tools (section 3.1) against the PR's preview, or production after merge: `vercel inspect --logs`, Vercel MCP `get_runtime_logs`, `vercel curl`, a share link plus a headless browser, and Neon MCP `run_sql` on the deployment's branch | The command or tool call plus its output, including the deployment URL and Neon branch name |
| `code` | Static check of the source with `grep` or by reading files, for structural rules such as "no `jsonb` columns" or "no solution columns selected in `load.ts`" | The command plus its output |

General rules:

- **Visual ACs** (brand, layout) need a screenshot in **both themes** (Paper and Ink) and at **two widths**, 1280px and 390px.
- **Negative ACs** ("X must fail") need proof that the failure happens _and_ that the valid path still succeeds.
- **Server logs.** Before reporting, check the dev server output for errors and warnings, and use the `next` method to confirm there are no runtime errors.

---

## 3. Local environment

There is one local Postgres container, from `compose.yaml` (created in T001). Each ticket gets an isolated database and port, so implementers can run in parallel:

| Item | Value |
|---|---|
| Database | `ludwig_<id>`, e.g. `ludwig_t019`, on the shared container `ludwig-db-1`. Dropped by the merge sweep |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | `postgres://ludwig:ludwig@localhost:5432/ludwig_<id>` in the worktree's `.env.local` |
| Dev server port | `3000 + <numeric id>`, e.g. T019 uses 3019. Run `RESEND_API_KEY= pnpm dev --port <port>` in the background, and stop it when you're done. The empty key keeps test reports out of the owner's inbox; the e2e suite refuses to run against a local server that would send |
| `BETTER_AUTH_URL` | `http://localhost:<port>` |
| Verification artefacts | `.verification/<id>/` inside the worktree, which is git-ignored: screenshots, cookies, logs |

`pnpm ticket:setup <id>` does the setup. Never hand-roll it; if it fails, fix the cause and re-run it.

Rules:

- Never print `.env.local` or `BETTER_AUTH_SECRET`, and never modify the main checkout's `.env.local`.
- `.env.neon.local` holds the Neon production credentials as a reference for the user. Never read, copy or source it. The local app and tests always run against local Postgres, never Neon; production migrations only run in the Vercel build.
- Never `docker compose down` or recreate the container. If it's stopped, run `docker compose up -d` from the repo root.
- Kill only your own dev server, by port: `lsof -tiTCP:<port> -sTCP:LISTEN | xargs kill`. Never `pkill -f next`.
- **Browser checks:** parallel agents hijack the shared Playwright MCP tab, so prefer an isolated headless `@playwright/test` script. Themes are `data-theme="paper"` and `data-theme="ink"`.

### 3.1 Vercel and Neon tools

The Vercel and Neon MCP plugins and CLIs are installed and authenticated for the orchestrator and every implementer. You **should** use them: they are the default way to learn anything about deployments and the hosted database. Never ask the user for logs, env var names, deployment status or database state that these tools can fetch.

| Tool | What it's for |
|---|---|
| Vercel MCP (`mcp__plugin_vercel_vercel__*`) | Projects, deployments, build and runtime logs (`get_runtime_logs`), env var names, share links for protected previews (`get_access_to_vercel_url`). Team `team_711GDPInJ7HPDPbaBtUXNPZh` (`maxitects-projects`), project `prj_LjiTaW3OEqx9y01sCWPpXeBUM86I` (`ludwig`) |
| Vercel CLI (`vercel`, authenticated) | `vercel inspect <url> --logs` for build logs; `vercel curl --yes --deployment <url> <path> -- <curl args>` to call a protected preview; `vercel env ls --project ludwig` (names only) |
| Neon CLI (`neonctl`, authenticated) | `neonctl branches list --project-id bold-term-80947033`, `neonctl connection-string <branch> --project-id ...` (never print or commit it), and branch inspection |
| Neon MCP (`mcp__plugin_neon_neon__*`) | Org `org-muddy-term-88500580` (Vercel-managed), project `bold-term-80947033` (`ludwig-db`, eu-west-2). `main` is production; each preview deployment gets its own branch, named `preview/<git-branch>` |

Rules:

- **Previews are opt-in.** `scripts/dev/vercel-ignore.mjs` skips every preview build unless the ticket frontmatter has `preview: true` or the head commit message contains `[preview]`. Everything else is verified locally (§3), and `deploy` ACs are verified on production after merge. For opted-in tickets, every pushed PR branch gets a preview deployment and its own Neon branch. Verify deployed ACs there: `vercel curl` for API checks, a `get_access_to_vercel_url` share link for browser checks. Sign up test users on previews only. Each push costs a preview build and a CI run, so push as few times as possible (the agent files).
- **CI tiers, drafts and docs-only pushes.** CI runs typecheck and lint; the test suites run only on a pull request labelled `full-ci` (CLAUDE.md, CI). A draft runs nothing, so the implementer opens the pull request as a draft and the reviewer marks it ready after the last push. On a ready pull request, a docs-only push restarts CI and cancels the run in progress; `ticket:merge` waits for a completed, successful `all-checks` on the PR head and never merges on a partial run. Still, keep docs-only commits (report, review verdict) unpushed after the last code push: `ticket:merge` carries them onto `main`, and every push to a labelled pull request is a full run.
- **Neon reads:** read-only SQL (`run_sql` with `SELECT`) on any branch, including production `main`, is allowed for verification. Pass `branch_id` for preview branches.
- **Neon writes:** writing SQL is allowed on preview branches. On production `main`, any write, delete or schema change, and every destructive Neon operation (deleting branches, resetting, dropping), needs the user's explicit approval first. Implementers ask the orchestrator, and the orchestrator asks the user. The one standing exception: the orchestrator deletes a merged ticket's preview branch during cleanup (`pnpm ticket:merge` and `pnpm ticket:cleanup`).
- **Vercel changes:** reads are always fine. Changing project settings, env vars, protection or domains needs the user's approval, except that the orchestrator may add a missing per-environment secret generated with `openssl rand` and piped straight in, without printing it.
- **Secrets:** never print secret values, never decrypt env vars, and never copy credentials into the repo.

**Cron routes and email on previews (T261):**

- A preview's Neon branch is a copy of production, so it holds real subscribers. `sendEmail` only sends to `CONTACT_EMAIL` and reserved domains outside production, and logs every other recipient by domain only. `/api/cron/*` returns `{ "skipped": "preview" }` on a preview unless `CRON_ON_PREVIEW=1` is set.
- **Dry-run a cron locally by default (T253's AC5 method).** It needs no Vercel change and touches no real data. Against your own `ludwig_<id>` database, after `pnpm build`:
  1. Add one confirmed fake subscriber: `psql "$DATABASE_URL" -c "INSERT INTO trail_reminders (email, confirmed_at) VALUES ('fake-subscriber@example.com', now());"`.
  2. Start the server as a preview, with a made-up key so nothing could be delivered: `VERCEL_ENV=preview CRON_ON_PREVIEW=1 RESEND_API_KEY=re_fake CRON_SECRET=local-cron-secret TRAIL_AIR_DATE=<6 days from today> pnpm start --port <port>`.
  3. Call it: `curl -H "Authorization: Bearer local-cron-secret" http://localhost:<port>/api/cron/daily-digest`, and read the server output for `[email] skipped outside production: to=*@example.com`.
  4. Stop the server and delete the row.
- **On a preview, only with the user's approval for that run.** Otherwise never call a cron route on a preview and never set `TRAIL_AIR_DATE` on one. First confirm that `vercel env ls preview --project ludwig` lists no `RESEND_API_KEY` and that the deployment was built after it went. Then set the branch-scoped `CRON_ON_PREVIEW=1`, `TRAIL_AIR_DATE` and a throwaway `CRON_SECRET` (the stored one can't be read), redeploy, call the route with `vercel curl`, read `get_runtime_logs`, and remove the three variables.
- **Never delete subscriber or user rows to prepare a run.** Neon's `run_sql` falls back to the default branch, production, when `branch_id` is missing, so a slip would delete real accounts. `branch_id` takes a `br-…` id, not a name: look it up with `neonctl branches list --project-id bold-term-80947033`, check it is the `preview/…` branch, and pass it on every call. Without the key nothing can be sent, whatever rows the branch holds.

**Test users:**

- Create them through the Better Auth sign-up endpoint, using `<id>-<n>@test.local` emails and password `correct-horse-battery`.
- Never insert into `user` or `account` directly.
- Vitest integration tests may create users server-side with `auth.api.signUpEmail({ body })`. That goes through Better Auth, which is allowed. Raw inserts are not.

---

## 4. Report format

`docs/tickets/reports/<id>.md`:

```markdown
# <id> report: <title>

Status: DONE | BLOCKED
Branch: ticket/<id>-<slug>
Verify cycles: <n>

## Summary table

| AC | Result | Method | Evidence |
|---|---|---|---|
| AC1 | PASS | db | see AC1 below |
| AC2 | FAIL→PASS (cycle 2) | browser | .verification/<id>/ac2-paper-1280.png |

## Gates

typecheck ✔ · lint ✔ · test ✔ (N passed) · build ✔ · puzzles:verify ✔/n.a. · e2e ✔ (<specs run>) / skipped (<reason>)

## Evidence

### AC1
<command>
<trimmed output>

## Deviations and follow-ups

- Anything out of scope noticed, any SPEC ambiguity, and any SPEC.md edit made (cite the section).

## Review

Verdict: ALL CLEAR | NOT CLEAR
PR: #<n>
Rounds: <n>

| Finding | Severity | Resolution |
|---|---|---|
| <short title> | critical/warning/suggestion | fixed in <sha> / open: <reason> |

Re-verified: AC<n> (<method>) PASS, … · gates ✔
```

- Evidence must be real output, trimmed to the decisive lines. Never paraphrase it.
- If an AC is `BLOCKED`, say what was tried, the root-cause hypothesis and what is needed to unblock it.

---

## 5. Ticket file format

See `_TEMPLATE.md`. The frontmatter keys are `id`, `title`, `milestone`, `epic`, `depends_on`, `migrations`, `requires_human`, `preview`, `spec` and `skills`. `preview: true` opts the ticket's PR branch into Vercel preview deployments (see §3.1); it is only for tickets that touch auth, env, config, routing, caching or migrations. Acceptance criteria are numbered `AC1…ACn`. Each AC has a `Verify (<method>)` line that says exactly what to run and what result is expected.
