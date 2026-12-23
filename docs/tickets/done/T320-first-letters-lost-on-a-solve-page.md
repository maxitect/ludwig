---
id: T320
title: "The first letters typed on a solve page are kept: nothing swaps the board under a player who has started"
milestone: M7
epic: E12
depends_on: ["T310"]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.5", "SPEC §7.1.1"]
skills: []
---

# T320: The first letters typed on a solve page are kept

## Context

T314's review found that letters typed just after a solve page loads are sometimes lost. `e2e/desk.spec.ts:14` shows it: signed in, with a part-solved anagram saved to the account, the player reopens the puzzle and types the rest at once. It failed 10 of 40 runs on a branch level with `main`, and 3 of 25 on T314's branch.

A likely cause, not proven: `src/components/puzzle/solve-chrome.tsx` picks up the device's saved copy after mounting and gives the board a new `key` (`resumeLocal ? "local" : "initial"`), which throws away what was typed in between. T310 (merged 23 December) changed when a device's copy is used for a signed-in player.

## Scope

**In**

- Find the cause, and the commit that brought it in. Prove it by a run that fails before and passes after.
- Fix it in the app: a move made before the saved copy is picked up is never lost, for signed-in and signed-out players, on every type (the swap is in the shared chrome).
- T310's guarantees stay: offline work replaces the account's copy only from the exact state it began from, and a guest's local progress still resumes.
- Check the other late swaps on the same page for the same fault: the on-screen pad mounting (T191), the offline states and the solved state.

**Out**

- Changing the spec to wait longer. If the spec needs a change, the report says why a player cannot meet the same thing.

## Acceptance criteria

- [ ] **AC1**: The report names the cause and the commit, with evidence.
  - _Verify (cli):_ the spec's failure rate with `--repeat-each=40` before and after the named commit.
- [ ] **AC2**: Letters typed as soon as the board accepts input are kept and saved, with a device copy present and without, signed in and signed out.
  - _Verify (browser):_ a new spec that delays the pick-up of the saved copy on purpose, so the race is certain: it fails on `main` and passes here.
- [ ] **AC3**: `e2e/desk.spec.ts:14` passes 40 of 40, and `e2e/offline.spec.ts` passes unchanged.
  - _Verify (cli):_ both runs in the report.
- [ ] **AC4**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
