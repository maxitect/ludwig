---
id: T212
title: "Spike: can Reverse Chess positions be generated in volume?"
milestone: M11
epic: E15
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.1", "docs/research/generators.md"]
skills: []
---

# T212: Spike: generating Reverse Chess

## Context

Reverse Chess is the flagship and has 15 hand-made positions, each reviewed for legality and a unique answer (`content/reverse-chess/REVIEW.md`). A daily needs hundreds. Whether the retro engine and verifier (T026, T027, T076) can find sound positions by search, fast enough and good enough, is not known. This is a time-boxed spike that answers that with numbers before any daily is promised.

## Scope

**In**

- A search script in `scripts/dev/` that produces candidate Mode A ("The Last Move") positions and keeps those the existing verifier proves to have exactly one last move. Try at least two sources of candidates: random legal play from the start position stopped at a point where the last move is forced by the position, and sampled positions from real games (the Lichess database, subject to the licence check in T209).
- Measure: candidates tried and kept per minute, the spread of ply counts and themes (capture, promotion, en passant, castling, check), and how many kept positions are trivial (the last move is obvious from a check or a lone mobile piece).
- Twenty kept positions, chosen for variety, written up in `docs/research/reverse-chess-generation.md` with the position, the answer and one line on why it is or is not a good puzzle.
- A recommendation: generate dailies (with the generator design and the expected yield), curate from generated candidates (with the hours per hundred), or neither. If the answer is yes, draft the follow-up ticket in the same PR.

**Out**

- Registering a generator or a daily.
- Modes B, C and D.
- Adding any generated position to `content/`.

## Notes

- Two days of work at most. A clear "no, because" is a complete result.
- The verifier's goal-chain search is the slow part (T076, T201); reuse its pruning.

## Acceptance criteria

- [ ] **AC1**: The search runs and reports its yield for both candidate sources.
  - _Verify (cli):_ the command and its output (tried, kept, per minute) are in the report.
- [ ] **AC2**: Every kept position has exactly one last move by the existing verifier.
  - _Verify (unit):_ a test runs the verifier over the twenty written-up positions.
- [ ] **AC3**: The research note gives the twenty positions, the measurements and a recommendation.
  - _Verify (code):_ `docs/research/reverse-chess-generation.md` exists with those three sections; a follow-up ticket file exists if the recommendation is to build.
- [ ] **AC4**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
