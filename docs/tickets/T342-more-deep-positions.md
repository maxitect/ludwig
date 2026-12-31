---
id: T342
title: "Reverse Chess: compose more deep positions, two days at most, aiming for four with three different ideas"
milestone: M2
epic: E6
depends_on: [T336, T343]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §5.1", "docs/research/deep-retro.md"]
skills: []
---

# T342: More deep positions

## Context

The user wants the deep kind of Reverse Chess puzzle. T336 removed the obstacle: a legal game to a composed position can now be found. What is missing is good positions. There is one original (T343 publishes it), and a wider machine search kept none of 56,829 boards. The user agreed to one more try with a fixed limit (2026-12-31). It may well fail, and saying so is a complete result.

## Decisions

1. **Two days at most,** with about twenty hours of one search worker. Stop then, whatever there is.
2. **Aim for four positions with at least three different ideas,** none of them T343's idea with the pieces moved. Two or more that qualify are published. A single one is published only if its idea is new to the group.
3. **Deep means** what T336 said: at least three deductions that depend on each other, or a look-ahead of two moves or more.
4. **Original only.** No published problem and no close variant of one. The twelve in `fixtures/deep-retro-classics.ts` are test material.

## Scope

**In**

- **Build boards by hand around one named idea at a time,** and judge each with `scripts/dev/deep-retro-compose.ts check "<FEN>"`. T336 thinks this is a better bet than random boards. Ideas to start from: a pocket that shuts behind a king; a check that no ordinary move could have given; a cage that can never be opened.
- The composer in the background, with its wider limit of 22 candidates.
- A legal game for each board kept: the finder with all six settings first, then a plan by hand (`deep-retro-plan.ts`).
- If a good position needs the cage rule, the verifier may call `certifyWithCages` in place of `certify`. Every existing puzzle must verify as before.
- For each one that qualifies: the content file with its game, proof steps, title, difficulty and date; its entry in `content/reverse-chess/REVIEW.md`; and a search for an earlier publication, as T343 did it.
- Dates: Mondays after the group's last release, one idea a week.
- Section 12 in `docs/research/deep-retro.md`: what was tried, for how long, what each search leaves out, and whether a further try is worth it.

**Out**

- New rules in `deep-retro.ts`, new questions, Unwind and Proof Game.
- Showing castling rights on the solve page. Keep to positions that do not need them.

## Notes

- **Read first:** `docs/research/deep-retro.md` section 11, and the reports of T336, T335 and T343.
- **Prove by hand that a board can be reached before spending time on it.** Four of the first five that the composer kept could not be.
- A failure of the finder says little: it reached T343's position with one seed of four.
- One search worker, under `nice`, paused while any gate runs. Checkpoint the results in a committed fixture.
- `puzzles:verify` does not check that a position stays unique without castling rights. Write `-` for the rights, as T336 did.

## Acceptance criteria

- [ ] **AC1**: Each published position is deep, original, reachable and unique.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0, and no FEN holds castling rights.
  - _Verify (code):_ the reviewer works through every proof by hand, and reads what was searched for an earlier publication.
- [ ] **AC2**: No two share an idea and its key fact, with each other or with the rest of the group.
  - _Verify (code):_ a table in the report, as in T335.
- [ ] **AC3**: The note says what was tried and what it cost, and ends in a recommendation. If nothing was published, it says why.
  - _Verify (code):_ read section 12.
- [ ] **AC4**: Each puzzle opens on its day and answers 404 before it.
  - _Verify (deploy):_ on the preview.
- [ ] **AC5**: Existing puzzles are unaffected, and gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
