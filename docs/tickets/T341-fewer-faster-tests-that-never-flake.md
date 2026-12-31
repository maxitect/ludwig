---
id: T341
title: "Fewer, faster tests that never flake: delete or replace every test that fails without a bug, and cut the full gate to seven minutes"
milestone: M5
epic: E1
depends_on: [T280, T311]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §8.2"]
skills: []
---

# T341: Fewer, faster tests that never flake

## Context

The user (2026-12-31): fix the flaky tests, remove those that cannot be made reliable, or replace them with a simpler, consistent test where one is really needed. Tests are required, but they take far too long, so cut the fat.

**The suite has more than doubled the gate's time in nine days.** Both rows are full `pnpm ticket:gates` runs that selected every spec:

| Date | Specs passed | e2e, main batch | Whole gate |
|---|---|---|---|
| 22 December (T311) | 985 | 6.3 min | 441 to 467 s |
| 31 December (T333, T337, T338, T339) | 1,222 to 1,231 | 9.9 to 11.8 min | 954 to 1,024 s |

The two are not perfectly comparable, because the machine's load differed. A change to what the `@visual` specs guard adds a second batch: 277 tests in 3.6 minutes for T339, 328 in 10.2 minutes for T338 at a load of about 40, and 331 in 6.6 minutes when T338 ran it again at a load of about 10. That second T338 gate spent 15 minutes in its two main batches (8.7 and 6.6), and a trail build came on top.

**A failed gate costs a whole new run.** On 31 December T339 needed three full gates and T338 at least two, and every failure so far examined was a time limit or a test that fails on `main` too. `ticket:merge` needs the stamp, so each one held up a finished ticket. (Not counted here: gates that failed on the ticket's own work.)

**This has been tried before.** T220, T228 and T256 worked on one layout test three times. T240, T258, T280 and T311 fixed others. Most fixes gave a test more time or one retry, and several of the same tests still fail. So this ticket starts from deletion: a test stays only if it earns its time.

## Decisions

1. **Every test in the list below gets one of three verdicts: delete, replace or fix.** "Raise the time limit" and "retry" are not verdicts. Neither is "passes alone".
2. **A test that an earlier ticket already tried to fix, and that still fails, is deleted or replaced.** It is not fixed again, unless the cause is now known and is removed.
3. **Replace with the cheapest test that would catch the same fault:** first a unit test of a pure function or of the data, then a component test, and a browser test only for what needs a browser. One browser test per behaviour, in one project and one theme, unless the fault could differ between them.
4. **A failure may be a real bug.** T256 (a Check press lost before hydration), T280 (rooms that jumped 73 px without WebGL) and T330 (a save cut off before its answer) were found this way. Read the trace before deleting. Fix a small app fault here, and file a ticket for a large one.
5. **Never dropped:** solutions not reaching the client, sign-in and authorisation, saving and restoring play, one solve per puzzle type, consent, dated releases, and accessibility of each kind of page. They may be tested more cheaply.

## The known list

Counts are from ticket reports, the orchestrator's handovers and the gate logs. "Load" is the one-minute load average on ten cores.

**Fails without load, or on `main` too. Do these first.**

| Test | What is known |
|---|---|
| `desk-scene.spec.ts:171`, "a pile in hand survives the desk changing under it" (`@visual`) | On 31 December, at a load of 17 to 30, it failed 7 of 37 attempts on `main` and 10 of 37 on T338's branch, always on `toHaveCount`: the pile's link appears after the assertion's 5 seconds. Why it takes that long is not known. Its describe already has a retry (T280) |
| `desk-holding.spec.ts`, "is never shown with reduced motion" (mobile) | About 3% on `main` (3 of 96 at loads of 8 to 21), 14 of 152 at 17 to 35. Seen in T290, T292, T313, T324. T311 fixed a different test in this file |
| `solved-footer.spec.ts:132`, "the hole is still growing" | Waits a fixed 250 ms, then assumes the stamp exists: about 1 in 10. T311 fixed two races in this file; T292 saw 3 failures of 3 at a load of 7 to 11 |
| `casebook-book.spec.ts:286`, Plain view | `[data-book-region]` matches two elements after switching back from Plain view. Seen in sessions fifty-two and fifty-three, T284, T286 and T287. A reviewer judged that it is not a double mount; that was never proved |
| `desk.spec.ts:14`, `circle9.spec.ts:64`, `acrostic.spec.ts:8`, "Solved in" not shown | Letters typed just after load were lost (T314, T315, T316). T320 fixed the cause in the app, and `desk.spec.ts:14` then passed 40 of 40. Confirm that the other two are settled; the acrostic loses the Enter and not a letter, so it may differ |
| `landing-walls.spec.ts`, AC2 (`@visual`) | Sub-pixel limit: 0.0507 against 0.05 |
| `desktop-layout.spec.ts`, AC9 | Measures the solved stamp in mid-spring, at a fixed 600 ms |
| `desktop-layout.spec.ts:345` | Clicks Check 23 ms after a drop, and dnd-kit ignores clicks for 50 ms |

**Runs out of its 30 seconds, or a shorter wait, when the machine is busy.**

| Test | Seen in |
|---|---|
| `footer-layout-shift.spec.ts:56`, signed-in pages (one sign-up and four page loads in one test, at three sizes) | T297, T316, T326, and T339 twice |
| `a11y.spec.ts`, signed in on `/`, `/casebook` and `/settings` | T287, T302 (twice), T339 |
| `casebook-stage.spec.ts:52` (`@visual`) | T287 (four runs), T302, T321. In T338 it failed on an assertion instead, then passed 5 of 5 alone. The same assertion (`not.toHaveAttribute`) was the only failure of 903 in T343's first full gate, at a load near 27, for a change that only added a puzzle file |
| `casebook-flat.spec.ts` (:98, :129) | T330 (twice), T339 |
| `desk-board.spec.ts` (:106, :364 and others, `@visual`, mobile) | T287 (five runs), T298, T302, T307, T338 |
| `desk-device-tier.spec.ts:53`, `desk-trail.spec.ts:33`, `installed-app.spec.ts` | T330, T339, session notes |
| `desk-drawers.spec.ts:66`, the `desk-scene` context-loss tests, `casebook-pick-up.spec.ts` (`@visual`) | Session forty-two onwards. T280 gave them more time and one retry |
| `offline.spec.ts:77`, `sign-in-mobile.spec.ts:6`, `flow-1-signup-solve-casebook.spec.ts`, `nonogram.spec.ts:120` | T258, T280, T339 |
| `desktop-layout.spec.ts:552`, "crossword is one column", and its "Reverse Chess unwind" test | T300; session fifty-eight, after three earlier tickets |
| `consent-again.spec.ts`, "leaves Check uncovered"; `sightlines-brief.spec.ts:15` (`boundingBox()` is null); `rota` hydration wait (T314) | Once each |
| Unit: `goal-chains.test.ts`, `futoshiki/generate.test.ts`, `scripts/generate-daily.test.ts` (5 s), `visibility` (50 ms) and `enumerate` (200 ms) | T293, T297, T312, T328 |

**Failures the gate itself causes.**

- The gate's lock covers a full e2e run only. A narrow run (`--specs`), a build and Vitest all run beside it. When gates overlap, the Vitest `db` step also runs local Postgres out of connections.
- A gate that is stopped leaves rows in its test database, and may leave its Vitest running, and the next one fails (T322; suspected in T326).
- Anything left in `.verification/` fails lint. It has caught agents in several sessions, and T338's and T333's reviewers on 31 December. Ignoring the folder in ESLint is one line.
- `puzzles:verify` fails on a daily that a ticket added for a screenshot (T337).
- Agents of one session share a scratchpad. T338's agent wrote its `GATES PASS` into T336's `gate.txt`. Trust only the worktree's own `gates.ok`, and use a folder per ticket.
- A re-used `e2e-…` slug meets the server's cached page of the old row (T335). Use a new slug for each seed.
- `networkidle` appears 51 times in 24 files, `openPuzzle` among them, and it can come before hydration. Waiting for hydration is the pattern that works (T256, T311, and circle9 in October).
- `waitForTimeout` appears 132 times in 45 files. `scene-difference-live` has 20 and `casebook-pick-up` has 15.

## Where the time goes

From `playwright test --list` on the gate's three projects, 31 December: 1,440 tests outside `@visual` in 116 files, and 680 `@visual` in 18. These are counts and not times, so measure first.

- **`a11y.spec.ts` is 334 of the 1,440.** It audits every type's list page and one solve page, in two themes, on desktop and on a phone. The theme changes colours only, so contrast needs both and the other rules do not.
- **`desktop-layout.spec.ts` is 350 of the 680 `@visual` tests**, a sweep of every type at many sizes. `landing-walls.spec.ts` is another 140.
- **Most branches select every spec:** 21 of 30 pull requests after T311 narrowed the rule in `scripts/ci-changes.mts`.
- **Setup is repeated.** Many specs sign up through the browser before they start. A session made once, or through the auth API (as T258 did for one spec), would save a page load or more each time.
- **Vitest:** a branch that touches Reverse Chess ran 1,213 tests in 137 seconds. The generators' property tests are the slow ones.

## Scope

**In, in this order**

1. **Measure.** One full run with Playwright's JSON reporter and one with Vitest's, on a quiet machine. The report has time per file and per test, and what each gate step takes.
2. **Fix what the gate causes** (the list above), so that later measurements can be trusted. The lock covers every step that loads the machine or Postgres. A stopped gate cleans up after itself.
3. **Settle the known list**, one verdict each.
4. **Cut the fat.** Go through every spec file, slowest first. Delete a test that repeats another, checks the framework or the browser, checks a look that nobody would file a bug for, or guards a ticket's acceptance criterion that has not mattered since. Merge tests that load the same page to check one thing each. Bring sweeps down to the sizes and types that can differ. Move logic into unit tests.
5. **Select fewer specs per branch** where the import graph shows that it is safe.
6. **Keep it that way.** A short rule in SPEC §8.2, INSTRUCTIONS §2.1 and the two ticket agents' definitions:
   - a new browser test says what it catches that a cheaper test cannot;
   - no `waitForTimeout` as a wait for something, no `networkidle`, no pixel or frame limit in a gate;
   - a test that fails twice without a bug is deleted or replaced, not retried;
   - the gate prints its time and its ten slowest tests, and warns when it is over the budget in AC2.

**Out**

- Any change to what CI runs (T311).
- Any change to the app, apart from faults found here.
- A new test framework, or running tests on a paid service.

## Notes

- **Do not count on a quiet machine.** The user's other projects and up to three agents share it, and a load of 20 to 40 is usual. A test that passes only when it is quiet belongs in the list.
- Software WebGL is what makes the 3D specs slow: about five cores for one scene. Ask of each one whether the state behind the scene can be tested without drawing it. Desk and three.js interaction specs stay out of CI.
- Keep the old and new lists of test names, so that the reviewer can see what went.
- This ticket touches most of `e2e/`. Run it alone, or beside tickets that add no specs.
- Read the reports of T256, T280 and T311 first.

## Acceptance criteria

- [ ] **AC1**: Every test in the known list has a verdict (deleted, replaced or fixed) with its cause, or the reason why it is not worth finding.
  - _Verify (cli):_ the report's table, with the commit for each.
- [ ] **AC2**: A full gate that selects every spec takes at most seven minutes on a quiet machine (load below 5 at the start), and its `@visual` batch at most two minutes more.
  - _Verify (cli):_ two `GATES PASS` lines with their times and the load, beside the times from step 1.
- [ ] **AC3**: The suite is reliable under the load it really gets.
  - _Verify (cli):_ five full runs in a row with the `@visual` batch, at least two of them at a load of 20 or more, with no failure and no retry.
- [ ] **AC4**: Nothing in decision 5 lost its test.
  - _Verify (code):_ a table with each item, the test that guards it now, and how that test was shown to fail when the behaviour is broken.
- [ ] **AC5**: Every deleted test is listed with one line on what it guarded and what guards it now, or why nothing needs to.
  - _Verify (code):_ the reviewer compares the list with the diff of test names before and after.
- [ ] **AC6**: No `networkidle` is left in `e2e/`. Each `waitForTimeout` that is left has a comment that says why time itself is what is tested.
  - _Verify (cli):_ `grep -rn "networkidle\|waitForTimeout" e2e`.
- [ ] **AC7**: Two gates started together both pass, one after the other where they need to, and a gate stopped half way does not fail the next one. A file left in `.verification/` does not fail lint.
  - _Verify (cli):_ the commands and their output.
- [ ] **AC8**: The rules in step 6 are in SPEC §8.2, INSTRUCTIONS §2.1 and the agent definitions, and the gate prints its slowest tests.
  - _Verify (code):_ read the diff.
- [ ] **AC9**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
