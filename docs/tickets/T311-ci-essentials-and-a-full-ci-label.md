---
id: T311
title: "CI runs typecheck and lint by default, in about two minutes: every test suite runs only on a pull request labelled `full-ci`, a draft runs nothing, and the build cache stops filling the cache limit"
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §8.2", "PLAN §5.3"]
skills: []
---

# T311: CI runs the essentials by default

## Context

The user (2026-12-22): CI takes too long and uses up the free budget, the local scripts already run most of it, so CI should drop to the essentials, with a `full-ci` label that turns the heavy tests on for a pull request. The label is off by default.

T196, T198, T200 and T201 made each suite faster. This ticket changes which suites run at all. The numbers below come from `gh run view --json jobs` on 22 December.

| Run | Event | Jobs (minutes) | Runner-minutes |
|---|---|---|---|
| 51112244979 | pull request | validate 1.9, unit 0.5 to 0.6 ×3, db 4.8, e2e 12.7 and 15.2 | about 37, of which e2e 28 |
| 51107776056 | pull request | validate 1.7, unit 3.1 to 5.8 ×3, db 5.3, e2e 14.1 and 16.9 | about 51, of which e2e 31 |
| 51081444137 | push to `main` | validate 1.9, unit 3.1 to 4.8 ×3, db 4.8, e2e 14.6 and 16.1, trail 3.5 | about 52, of which e2e 34 |

What the data shows:

- **The end-to-end jobs are 60 to 75% of every run.** In an e2e shard the Playwright step is about 12.5 minutes, the browser packages about 2 minutes and the build 23 seconds.
- **Almost every pull request runs both e2e shards.** A change to shared code makes `scripts/ci-changes.mts` select every spec, and most tickets touch shared code. In that case `ticket:gates` skips its own e2e step ("CI runs every spec"), so CI is the only place those specs run.
- **A pull request runs CI two to four times** (T305: four runs, T293: three, T302: two), once per push by the implementer and the reviewer. There were 42 runs on 22 December.
- **A push to `main` repeats the pull request's run in full**, and a later push cancels it (51112075040 was cancelled after 24.7 minutes, 51072275394 after 18.6).
- **The cache is over its limit**: 10.96 GB against GitHub's 10 GB. 33 `next-` caches hold 9.80 GB, because the key ends in the commit sha and every e2e job saves a new copy of about 300 MB. The build it speeds up takes 23 seconds.
- GitHub bills each job rounded up to a whole minute, so `changes` (0.2), `all-checks` (0.1) and three unit shards of 0.5 minutes cost five minutes between them.

CHIRPdb's workflow (`.github/workflows/ci.yml` there, `changes` job) already does three of the things below: draft pull requests skip every job, a `ci:full` label read live with `gh pr view` turns the heavy jobs on, and a push to `main` has its own concurrency group so a newer push never cancels it.

## Scope

**In**

- **Find out what is billed.** The repository is public, and GitHub does not charge standard-runner minutes on public repositories, so the budget being used may be cache storage or something else. Read the account's usage report (`gh api /users/<login>/settings/billing/usage` needs the `user` scope: ask the orchestrator, who asks the user to run `gh auth refresh -s user`). Put what is billed in the report. Do the rest of the ticket whatever the answer: it cuts minutes and storage both.
- **Two tiers in `ci.yml`.**
  - **Essentials**, on every pull request that is not a draft and on every push to `main`: typecheck and lint, and nothing else. The user's limit (2026-12-22): a run with `unit` and `db` would take about 7 minutes, which is too long. The target is about 2 minutes of wall time and at most 3 billed minutes, so fold `changes`, `validate` and `all-checks` into as few jobs as the required check allows (each job bills a whole minute).
  - **Full**, which is `unit`, `db` (with `puzzles:verify`), the `e2e` shards and the `trail` target, gated by path as today: only on a pull request that carries the `full-ci` label, and on `workflow_dispatch` for a chosen ref. A push to `main` no longer runs them.
  - Read the label live in `changes` (`gh pr view --json labels`), as CHIRPdb does, so "Re-run all jobs" after adding the label picks it up. Do not listen for the `labeled` event: any other label would then start a run and cancel the one in progress. If the label cannot be read, run the full tier.
  - A change to `ci.yml`, `scripts/ci-changes.mts`, `package.json` or the lockfile no longer forces any suite without the label. The gate runs every spec locally for such a change (below).
  - Create the label: `gh label create full-ci`.
- **Drafts run nothing.** `on.pull_request.types: [opened, synchronize, reopened, ready_for_review]`, and `changes` skips a draft, so every job after it skips. `all-checks` must still report on a draft in a way `ticket:merge` reads as "not run", never as green.
- **One CI run per ticket, where possible.** The implementer opens the pull request as a draft. The reviewer marks it ready after the last code push, which starts the one run. Update `.claude/agents/ticket-implementer.md`, `.claude/agents/ticket-reviewer.md` and the orchestrate skill to say so.
- **The local gate covers what CI drops.** `ticket:gates` already runs `pnpm test --changed origin/main`, `test:tree`, the build and `puzzles:verify`, and `ticket:merge` already refuses a branch without a `gates.ok` stamp for its current tree, so Vitest moving out of CI loses nothing for a ticket branch. A pull request made outside the ticket scripts has no stamp: it takes the label. Today `ticket:gates` skips e2e when CI would run every spec. After this ticket nothing would run them, so:
  - first measure, over the last 30 merged pull requests, how many had "e2e runs every spec" and which files caused it. Put the table in the report;
  - narrow the "shared" rule in `scripts/ci-changes.mts` where the table shows it is too wide (a file that only one or two specs can reach should pick those specs, as `visualGuards` does for the visual tier);
  - for a branch that still selects every spec, the gate runs every spec locally (the user, 2026-12-22: locally, not under the label). The skip "CI runs every spec" goes, and the stamp lists the run as it does for a selection. `full-ci` is then a manual extra that no script requires;
  - a branch that changes the trail also gets the trail specs in the gate: a second build and start with `TRAIL_AIR_DATE` in the past, as the CI `trail` target does, only when `e2e_trail_specs` is not empty;
  - for every other branch the gate runs the selected specs locally, as it does now, and CI runs no e2e.
- **Pushes to `main`.** The essentials only. Two pull requests that pass alone and break together are then caught by typecheck and lint, or by the next branch's gate (`ticket:merge` makes a branch that shares files with `main` sync and pass its gates again), or by a manual full run (`workflow_dispatch`). Give a push its own concurrency group (per sha) so a later docs push cannot cancel it.
- **The cache.** Drop the `.next/cache` step or key it without the sha, whichever the timings support (measure the build with a cold cache on a runner). Delete the existing `next-` caches with `gh cache delete`. Check that the `vitest-unit-<shard>-<sha>` caches still earn their keep: there are over 100 of them.
- **Fewer billed minutes in the full tier.** On a pull request the three unit shards run 0.5 to 0.6 minutes each when `--changed` selects few files: use one unit job then and keep the shards for full Vitest runs, or show why not. The `db` job takes 4.8 to 5.3 minutes even on a pull request that changes no schema: say where the time goes (the `db` project ran 199 seconds on 51081444137) and cut it if there is a plain cause.
- **Documents.** `CLAUDE.md` (CI section), `docs/tickets/INSTRUCTIONS.md` (§1 table, §2.1, §3.1), `docs/SPEC.md` §8.2 and `docs/PLAN.md` §5.3 where they say CI runs the end-to-end suite on every change.

**Out**

- Deleting or rewriting any test. The specs stay; what changes is where they run. Relaxed by the orchestrator on 22 December for two specs only, `e2e/solved-footer.spec.ts` and `e2e/desk-holding.spec.ts`: both failed every-spec runs, so the gate could not pass until they waited on the right condition.
- The `@visual` tier (T198) and its guards.
- Vercel build minutes and preview deployments (`scripts/dev/vercel-ignore.mjs`).
- A scheduled full run on `main`. The user chose no scheduled runs in T198; `workflow_dispatch` is the manual way to run the full tier on `main`.

## Notes

- `all-checks` stays the one required check and the one result `ticket:merge` reads (T197). `ticket:merge` keeps its existing rule: a `gates.ok` stamp for the current tree that includes the e2e step when it applied. It no longer accepts "e2e: skipped (CI runs every spec)".
- This ticket's own pull request changes `ci.yml`. Label it `full-ci` so one run proves the full tier, and prove the essentials tier on a throwaway pull request that changes one file under `src/`, then close it.
- The full suite is about 25 minutes of Playwright across two CI shards (12.5 minutes each, four cores). Measure it locally on a quiet machine, set the worker count for the gate from that, and put the time in the report.
- Parallel agents load the machine and make local e2e runs slow and flaky (T280). A full local run adds to that, so narrow the selection first, and consider letting only one gate run its e2e step at a time (a lock file in the main checkout that the step waits on). Say in the report what was done about load.
- Report timings from `gh` data as ranges, and count billed minutes as each job rounded up.
- Push as few times as possible: every push to a labelled pull request is a full run.

## Acceptance criteria

- [ ] **AC1**: The report says what GitHub bills this account for (minutes, cache storage or neither), from the usage report, or says the report could not be read and why.
  - _Verify (cli):_ `gh api /users/<login>/settings/billing/usage` output, trimmed, in the report.
- [ ] **AC2**: A pull request without the label that changes a file under `src/` runs typecheck and lint only, `all-checks` succeeds, and the run takes under 3 minutes.
  - _Verify (cli):_ on the throwaway pull request, `gh run view <id> --json jobs,startedAt,updatedAt` shows no `unit`, `db` or `e2e` job that ran, `all-checks` as success, and the wall time.
- [ ] **AC3**: A pull request labelled `full-ci` runs `unit`, `db` and the e2e shards, and a failing suite there fails `all-checks`.
  - _Verify (cli):_ the same command on this ticket's pull request lists those jobs as success. For the failing case, the `all-checks` step's rule is unchanged: `git diff origin/main -- .github/workflows/ci.yml` shows the result loop intact.
- [ ] **AC4**: A draft pull request starts no test job, and marking it ready starts one run.
  - _Verify (cli):_ open the throwaway pull request as a draft and push once: `gh run list --branch <branch>` shows no run with a `validate` job. `gh pr ready`, then the list shows one run.
- [ ] **AC5**: A push to `main` runs typecheck and lint only, and a second push does not cancel it.
  - _Verify (deploy):_ after merge, `gh run list --branch main --event push --limit 3` and `gh run view <id> --json jobs` for the merge commit and for the docs commit that follows it.
- [ ] **AC6**: `ticket:gates` on a branch that selects every spec runs every spec locally and records them in the stamp, a branch that changes the trail also runs the trail specs against a build with the trail released, and `ticket:merge` refuses a stamp that says "skipped (CI runs every spec)".
  - _Verify (cli):_ run `pnpm ticket:gates` on a branch that changes a shared file and on one that changes a trail file: `.verification/<id>/gates.ok` lists the specs run, and the report gives each run's time. A unit test covers the merge check: full run stamped (allowed), old skip stamp (refused).
- [ ] **AC7**: The report holds the table of the last 30 merged pull requests (selected every spec or not, and the files that caused it), and the share that selects every spec after the selection is narrowed.
  - _Verify (cli):_ `node scripts/ci-changes.mts <merge-base>` output for each, summarised in the report.
- [ ] **AC8**: The cache holds no `next-` entry keyed by commit, and total cache use is under 2 GB after three runs.
  - _Verify (cli):_ `gh api repos/{owner}/{repo}/actions/cache/usage` and `gh cache list --limit 100`.
- [ ] **AC9**: An unlabelled pull request run bills at most 3 minutes.
  - _Verify (cli):_ the throwaway pull request's run against runs 51112244979 and 51107776056, each job rounded up to a minute, in the report.
- [ ] **AC10**: `CLAUDE.md`, `INSTRUCTIONS.md`, SPEC §8.2, PLAN §5.3 and the two agent files describe the tiers, the label, draft pull requests and the gate's new stamp.
  - _Verify (code):_ `grep -n "full-ci" CLAUDE.md docs/tickets/INSTRUCTIONS.md docs/SPEC.md .claude/agents/*.md` finds each.
- [ ] **AC11**: The workflow is valid, and the gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `actionlint .github/workflows/ci.yml` exits 0, and `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
