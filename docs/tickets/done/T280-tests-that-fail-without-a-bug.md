---
id: T280
title: "Tests that keep failing: audit the specs that failed gates and main in sessions fifty and fifty-one, then fix the app, fix the test or delete it"
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §8.2"]
skills: []
---

# T280: Tests that keep failing

## Context

Several tests failed again and again in the last two sessions. Some block `ticket:merge` (no `gates.ok`) and pass on a rerun; one fails every time on `main`; one failed on `main` in CI. Nobody has found out which of them point at a real fault. This ticket finds out, test by test. The answer may be the app, the test, or that the test should not exist.

The known list (add any other test that fails twice while working on this):

1. **`e2e/casebook-pick-up.spec.ts`, `e2e/casebook-stage.spec.ts`, `e2e/casebook-book.spec.ts`** (`@visual`, local only). Timing and frame checks failed the gates four times in session fifty-one under load and passed on rerun.
2. **`e2e/scene-difference-live.spec.ts`**, "the whole game fits one screen" (`@visual`): fails on touch at 390x844 and 360x780 before any solve ("the solver scrolls inside", 44 px), on `main` too. This one looks like a real layout fault in the solver on small phones.
3. **`e2e/accusation-trail-playthrough.spec.ts`**: failed on `main` in CI on 14 December (f8a1664) and on 18 December ("Solved in" not visible, desktop), passed on the runs between. T276's follow-up #266 fixed one cause of "Solved in" being hidden on phones; whether the desktop failure is the same cause is not known. The trail opens on 20 December, so do this one first.
4. **`e2e/desk.spec.ts`**, "lists an unfinished puzzle until it is solved": timed out once in CI on `waitForResponse` (session twenty-nine); **`e2e/napkin-maths.spec.ts`**, "a keyboard solve…": failed once on a preview. Check whether either has failed since (`gh run list`, failed job logs); drop from the list if not.
5. **Local gate flakes under load** named in session forty-two's handover: `desk-drawers.spec.ts:66`, `desk-scene` context-loss specs, `offline.spec.ts:77`.

Read `docs/tickets/INSTRUCTIONS.md` §2.1, `scripts/ci-changes.mts` (`visualGuards`), `playwright.config.ts`, and the reports of T228, T240, T256 and T258 (earlier flake hunts, and what they found) first.

## Scope

**In**

- **For each test, a verdict backed by evidence**, in the report's table:
  - run it alone 10 times, and 10 times under load (three other Playwright runs or `stress-ng`-style CPU load at the same time), and record pass counts;
  - for each failure, read the trace and say what was late or wrong;
  - verdict is one of: **app bug** (fix the app here if the fix is small and in one place, otherwise file a ticket and mark the test `fixme` with the ticket id), **test bug** (fix the test: wait on the event, not the clock), **wrong tier** (move it between CI and `@visual`), or **delete** (it guards nothing a cheaper test does not).
- **`accusation-trail-playthrough` first.** Pull the failed CI traces for both dates (`gh run download`), find the cause, and fix it. If it is an app fault, the fix ships in this ticket whatever its size: the trail is live from 20 December.
- **`scene-difference-live` fit on small phones.** Confirm by screenshot at 390x844 and 360x780 on touch. If the solver does scroll inside, fix the layout (`src/config/solve-layout.ts`, the scene-difference solver) so the whole game fits, as T260 intended.
- **Casebook `@visual` timing checks.** They assert frame-step and pixel-diff limits on a machine that is running other agents. Decide per assertion: keep it with a limit measured on a quiet machine and a skip when the machine is under load (the `@perf` specs' benchmark-and-skip rule from T247 is the model), or move it to `@perf`, or delete it. A gate that fails one run in three is worse than no gate.
- **Gate behaviour.** If a `@visual` spec is kept but known to depend on load, `scripts/dev/gates.ts` may retry that spec once and say so in the stamp. No blanket retries, and none in CI.
- Update SPEC §8.2 and INSTRUCTIONS §2.1 where a tier or rule changes.

**Out**

- New tests for features that have none.
- Speeding CI up (T196, T198, T200 did that).

## Notes

- Earlier hunts found real bugs behind "flakes" twice: a Check press lost before hydration (T256) and a leaked route handler (T240). Start from "the test may be right".
- Never fix a timing failure by raising a timeout without saying what is slow and why that is acceptable.
- Run at most one Playwright run of your own at a time, apart from the deliberate load runs, and stop your servers when done.

## Acceptance criteria

- [ ] **AC1**: Every listed test has a verdict with evidence.
  - _Verify (cli):_ the report's table has, per test: runs alone and under load with pass counts, the cause of each failure seen, the verdict and the commit that carried it out.
- [ ] **AC2**: `accusation-trail-playthrough.spec.ts` passes 20 times running with the trail released, and the cause of the two `main` failures is named.
  - _Verify (cli):_ `TRAIL_AIR_DATE=2020-01-07` seed, then `pnpm exec playwright test e2e/accusation-trail-playthrough.spec.ts --repeat-each=20 --project=desktop` passes; the report quotes the failing trace's decisive lines.
- [ ] **AC3**: 3D spot the difference fits one screen on a small phone, or the report shows the test was wrong.
  - _Verify (browser):_ screenshots at 390x844 and 360x780 on the mobile project, both themes, with the region's `scrollHeight - clientHeight` printed; the spec passes.
- [ ] **AC4**: The gates pass three times running on this branch with two other agents' gates running at the same time.
  - _Verify (cli):_ three `pnpm ticket:gates` runs under that load, all `PASS`, with the e2e spec list from each stamp.
- [ ] **AC5**: No test was silenced without a reason on record.
  - _Verify (code):_ `git diff origin/main -- e2e | grep -n "fixme\|skip\|retries"`; each hit is named in the report with its ticket id or reason.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
