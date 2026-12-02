---
id: T210
title: "Word ladder generator, and a generated daily word ladder"
milestone: M11
epic: E15
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §2.3", "SPEC §4.6", "docs/research/generators.md"]
skills: []
---

# T210: Word ladder generator and daily

## Context

The word ladder is one of the most played word games and has five puzzles. It needs no authored text: a start word, an end word and a shortest path through the `words` dictionary. That makes it a generated type like sudoku, so its daily can come from the existing pipeline (T100, T111) with no content files.

## Scope

**In**

- A generator registered in `src/puzzles/generators.ts` under `word-ladder`, on the T100 pipeline (seed, difficulty, pinned version): picks a start and end word of equal length and a shortest ladder between them by breadth-first search over the dictionary.
- **Fair words only:** start, end and every rung of the stored ladder come from common words (the allow-list from T206 if merged; otherwise a frequency filter described in the report). Players may still use any dictionary word, as the checker allows today.
- **Difficulty** from ladder length and word length; state the mapping in `docs/research/generators.md`.
- `word-ladder` added to `dailyTypes`, after measuring generation time for a 400-day window the way T149 did, and whatever per-type wiring the daily flow needs.
- Regeneration tests as for the other generators.

**Out**

- Rewriting the five curated ladders.
- Changing the checker's rule that any valid ladder is accepted.

## Notes

- The top-up runs in the Vercel build with a 900-second budget shared by every daily type (`scripts/top-up-dailies.ts`). Precompute the adjacency once per run, not per puzzle.
- A pair with many shortest ladders is fine; a pair whose only ladders pass through obscure words is not.

## Acceptance criteria

- [ ] **AC1**: The generator is deterministic, and every puzzle it makes is a shortest ladder of common words.
  - _Verify (unit):_ tests over a fixed sample of seeds at each difficulty: same seed, same puzzle; BFS confirms no shorter ladder exists; every word is in the common list.
- [ ] **AC2**: A 400-day window generates inside the budget.
  - _Verify (cli):_ the report gives the wall time of `pnpm puzzles:top-up-dailies` on an empty local database before and after, and the word ladder's share.
- [ ] **AC3**: Today's ladder is on the Daily shelf and the Desk, and plays.
  - _Verify (browser + db):_ `daily_puzzles` has a word-ladder row for today; solve it at 390px and 1280px. No console errors.
- [ ] **AC4**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
