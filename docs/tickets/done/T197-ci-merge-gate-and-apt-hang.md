---
id: T197
title: Merge only on a finished all-checks, and stop the apt install hanging a shard for 30 minutes
milestone: M5
epic: E1
depends_on: [T196]
migrations: false
requires_human: false
preview: false
spec: ["PLAN §5.3"]
skills: []
---

# T197: Merge only on a finished `all-checks`, and stop the apt install hanging a shard

## Context

Two CI faults showed up in session thirty-seven (2026-12-02), right after T196:

1. **`ticket:merge` merged T195 (#182) before its checks had run.** The reviewer's last push was docs-only (head `9df8ea6`). The concurrency group (`ci-${{ github.ref }}`, `cancel-in-progress: true`) cancelled the e2e shards on the code commit `209794a` (run 46779724890). `ticket:merge` then ran 18 seconds after the new run started, when the PR showed only `changes` (pass) and the Vercel checks: the later jobs did not exist yet, so nothing counted as pending and `checksGreen()` in `scripts/dev/merge.ts` passed. The full run on `main` afterwards (46780772216) was green, so nothing broke, but the gate did not gate.
2. **`playwright install-deps` hangs on a slow apt mirror.** It ran into the 30-minute e2e job timeout three times: shard 2 of run 46758469759 (22m32s in that step), shard 4 on T196's first attempt, and shard 3 of the `main` run 46772695618 after T196 merged (29m16s in that step, no test run). T196's apt-archive cache helps only on a hit; a miss still waits on the mirror with no limit.

## Scope

**In**

- `checksGreen()` waits for the PR head's `all-checks` check run to exist and complete, and passes only on its success. Absent `all-checks` counts as pending, whatever paths the PR touches. Drop the "merged with checks still running" shortcut unless the change is docs-only by `scripts/ci-changes.mts`'s own rules.
- A docs-only push no longer throws away a code commit's CI: either the merge gate accepts a green `all-checks` on the newest commit with code changes when every later commit is docs-only, or the workflow does not cancel an in-progress run for a docs-only push. Pick one, say why in the report.
- The apt step fails fast and retries: a step `timeout-minutes` (a few minutes, sized from the hit and miss timings in the logs) and a retry (for example a second attempt with a different mirror or `Acquire::Retries`), so a slow mirror costs minutes, not the job.
- The implementer and reviewer protocol (`docs/tickets/INSTRUCTIONS.md`): no docs-only push after the last code push while its CI runs, or the gate change above makes it harmless. Say which.

**Out**

- Which specs run where (T198).

## Notes

- `prChecks()` reads `gh pr checks`; jobs that GitHub hasn't created yet are absent, not pending. The `all-checks` job is the single result to read (CLAUDE.md, CI).
- Take timings from `gh run view --json jobs` step data, not estimates.

## Acceptance criteria

- [ ] **AC1**: `ticket:merge` does not merge a PR whose head has no completed, successful `all-checks`.
  - _Verify (cli):_ a unit test of the check logic with a fixture where only `changes` has reported returns pending; with `all-checks` failed it fails; with `all-checks` success it passes.
- [ ] **AC2**: A docs-only push after a code push does not leave the PR mergeable without e2e results for the code.
  - _Verify (cli):_ on this ticket's PR, push a code commit then a docs-only commit; show from `gh run list` and the merge script's output that the merge waits for, or uses, a completed `all-checks` covering the code.
- [ ] **AC3**: The apt step has a time limit and a retry, and a full run passes with it.
  - _Verify (cli):_ `gh run view <run> --json jobs` on the PR's full run shows every e2e shard green and the install step under its limit.
- [ ] **AC4**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
