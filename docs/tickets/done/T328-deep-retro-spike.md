---
id: T328
title: "Spike: can the verifier certify deep retrograde analysis positions, and rate them?"
milestone: M2
epic: E6
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.1", "docs/research/reverse-chess-generation.md"]
skills: []
---

# T328: Spike: deep retrograde analysis

## Context

Every Reverse Chess position on the shelf is solved by looking one move back: the last move is the only one that does not leave an impossible check or impossible material (SPEC §5.1, `enumerateRetro`). Players who know retro problems have called the set a warm-up (feedback, 2026-12-16), and the genre goes far deeper: positions whose answer rests on counting pawn captures, on a bishop that never left its home square, or on a side that has no possible earlier move, sometimes many moves back. The example given was a composition that asks the solver to prove fifty moves have passed without a capture or a pawn move. The user wants a shelf of these for players who want a real challenge (2026-12-28).

The verifier cannot prove such a position today. Its rules are local, so in a deep position several last moves survive and `puzzles:verify` rejects the file. This spike finds out, with numbers, whether a stronger verifier can certify deep positions and give each one a difficulty, before any shelf is promised.

## The idea to test

The verifier does not have to solve a deep position the way a person does. It has to certify the authored answer, and two facts together do that:

1. **The position is reachable by construction.** It is the end of a legal game replayed in chess.js, as every position in `content/reverse-chess/` already is. So at least one last move is real.
2. **Every other candidate is eliminated by a sound rule.** A rule is sound when it only ever rejects a prior position that no legal game can reach. If sound rules leave exactly one candidate, that candidate is the last move, and the proof is complete however incomplete the rule set is.

A position the rules cannot reduce to one candidate is rejected, never admitted with a guess. A richer rule set admits deeper positions; it never admits a wrong one.

The difficulty then comes from the certificate and not from a solving engine: which rules were needed to remove the other candidates, and how far back the search had to look.

## Scope

**In**

- **Sound elimination rules**, as pure functions beside `materialPlausible` in a spike branch, each with unit tests on a position it must reject and one it must keep. Try at least these, in this order:
  1. Pawn-capture accounting: the fewest captures a side's pawns need to stand on their files, against the number of enemy pieces missing.
  2. Home-square cages: a bishop behind unmoved pawns (b2 and d2 for c1, and so on) never left, so a bishop of that colour elsewhere is promoted and one missing was taken at home. The same for a rook or king shut in by unmoved pawns and pieces.
  3. Promotion accounting that follows from 1 and 2: a promoted piece needs a pawn that could reach a promotion square, with the captures that takes.
  4. Castling rights: a right in the FEN means the king and that rook never moved, which removes any history that needs them to.
  5. No earlier move: a prior position is rejected when the side that would have moved before it has no legal retro move at all, searched to depth k with rules 1 to 4 applied at every step. Measure k = 1, 2, 3.
- **A certificate** from the verifier for a kept position: the candidates it started with, and for each one removed, the rule that removed it and the depth. No change to `puzzles:verify`'s pass or fail contract.
- **Candidates from three sources**, counted separately:
  - the Lichess games T216 sampled, filtered for positions where the local verifier leaves two or more survivors and the new rules leave one;
  - random legal play steered towards sparse, locked positions (few pieces, blocked pawns, pieces shut in), where deep arguments live;
  - ten well-known composed retro problems whose question is the last move or the last N moves, each with a proof game found or written for it. These test how far short of the genre the rules fall. Record the composer, source and year of each.
- **The "last N single moves" question.** Check whether a chain of N forced take-backs (each the only legal one) can be verified with `goalChains` and the new rules, and what a goal kind for it would need. Design only.
- **The fifty-move question.** The hard problem a player pointed to asks the solver to prove that fifty moves have passed without a capture or a pawn move, so that a draw can be claimed. That is a lower bound on the reversible moves at the end of every possible history. In a locked position few pieces can move, so the set of positions reachable by taking back reversible moves may be small enough to search in full: the bound holds when every take-back of a capture or pawn move, from every position within 99 plies back, is removed by rules 1 to 5. Measure whether that search finishes on two or three composed examples, and say what answer shape and tables the question would need. Design and measurement only.
  - **First test case:** Julio Sunyer, 1930, `8/3p2pK/1p1p2p1/b7/QP1N4/RPP4P/RBpPPP1p/b1Bk4 b - - 0 1` (check the FEN against a published diagram before use; it was read from an image). Black plays Ke1 and claims the draw. The published proof has two halves, and the note should report on each separately:
    1. _The last irreversible move was a1=B._ This comes from accounting: White is missing two pieces, taken on d6 and g6, so the black pawns on c2 and h2 never captured; Black is missing six, taken on c3, h3, twice on the b-file and twice by the h-pawn on its way to f8=B. Every other pawn move, capture and promotion is then shown to come before a1=B. Rules 1 to 3 should reach most of this; record which steps they cannot.
    2. _White needed at least fifty moves after it._ The rooks, knight, queen and king must pass each other through a cage to reach the diagram. This is a shortest-path bound: search back from the diagram over reversible take-backs until un-promoting on a1 first becomes legal, and report the distance. Seven white pieces and the black king and bishops move, so the state space may be too large to search in full; report its size and whether the search ends.
- **A difficulty formula** from the certificate, tried on every kept position and compared with a hand ranking of the same positions by the implementer. Suggested inputs: the deepest rule needed, the lookahead depth, and how many candidates only a deep rule removes.
- **A research note**, `docs/research/deep-retro.md`: the yield per source and per rule, the verifier's time per position, twenty kept positions with the certificate and a written proof in plain words for each, which of the ten classics pass and why the rest fail, the difficulty comparison, and a recommendation.
- **The follow-up ticket**, drafted in the same PR if the recommendation is to build. See "What the build would need" below.

**Out**

- Adding any position to `content/`, or any shelf, route or hub change.
- New question kinds ("which piece is promoted?", "can White castle?", "whose move is it?"). Each needs its own answer tables and solver. Name the ones the kept positions would suit and leave them for a later ticket.
- Admitting a position on a cited solution alone. The one-solution rule stays proven by `puzzles:verify`; there is no exception for attributed classics (user, 2026-12-31). The note shows how many pass without one.
- Solving a position from nothing. The answer is always authored, from the game the position came from.

## Notes

- Three days at most. "The rules certify too few positions to fill a shelf, because…" is a complete result.
- **Soundness is the whole risk.** A rule that rejects a reachable prior makes the verifier prove a false uniqueness. Guard each rule with a property test: replay real games (the T216 sample), and at every ply assert that the rule accepts the true prior position. Any rejection is a bug in the rule.
- Depth-k lookahead multiplies the retro branching factor (17 to 43 candidates per position on the T032 pool). Reuse the `barren` memo pattern of `goalChains` and stop at a position budget, as `proofGames` does. Report where it stops being usable.
- Many classics will fail, and that is the measurement: they rest on arguments no finite rule list covers. The shelf does not need them. A position that needs two or three chained deductions is already far past the current rung 4.
- Composed problems are published works. Attribute every one, prefer original positions for the shelf, and treat the ten as test material for the note, not as content.

## What the build would need (for the follow-up ticket, not this one)

- The rules and certificate moved into `src/puzzles/reverse-chess/`, with `verify.ts` using them for Mode A and Unwind.
- `check.ts` must stay consistent with the verifier: Mode A compares with the authored move, so nothing changes there; Unwind accepts any chain that reaches the goal, so the new rules must apply in `stepRetro` too or a player could enter a chain the verifier ruled out.
- A written proof shown once the puzzle is solved. Reverse Chess has no epilogue today. A deep puzzle without its reasoning is unsatisfying, and the certificate is the outline of that text. Proof steps are ordered rows in a child table (no arrays, SPEC §7), so this is a migration.
- The shelf: a group on `/reverse-chess` for these positions, sorted easiest first, with difficulty 5 on the 1 to 5 scale and the certificate's formula deciding the order within it. The implementer picks a plain name, which the user may change later (2026-12-31).
- SPEC §5.1 updated: rungs 5 and up of the ladder, the new rules listed under the authoring script, and the sentence "Full retrograde legality is not computed" rewritten to say what is.

## Acceptance criteria

- [ ] **AC1**: Each elimination rule is sound on real games.
  - _Verify (unit):_ a property test replays at least 1,000 games from the T216 sample and, at every ply, each rule accepts the true prior position. The test and its count are in the report.
- [ ] **AC2**: The search reports its yield for all three sources and for each rule.
  - _Verify (cli):_ the command and its output (tried, kept by local rules, kept only with the new rules, per minute, time per position at k = 1, 2, 3) are in the research note.
- [ ] **AC3**: Every kept position has exactly one surviving last move under the new rules and more than one under the current verifier.
  - _Verify (unit):_ a test runs both over the twenty written-up positions and asserts the two counts.
- [ ] **AC4**: Each of the twenty has a certificate and a proof in words that a reader can follow without the code.
  - _Verify (code):_ `docs/research/deep-retro.md` holds them; the reviewer checks three proofs by hand against the board.
- [ ] **AC5**: The note says which of the ten classics pass, what each failure would need, and whether "last N single moves" and the fifty-move question can be verified.
  - _Verify (code):_ the note has those sections, with the composer, source and year of each classic.
- [ ] **AC6**: The note compares the difficulty formula with the hand ranking and ends in a recommendation; a follow-up ticket file exists if the recommendation is to build.
  - _Verify (code):_ both are in the PR.
- [ ] **AC7**: Nothing under `content/` or `src/app/` changes, and `puzzles:verify` passes as before.
  - _Verify (cli):_ `git diff --stat origin/main -- content src/app` is empty; `pnpm puzzles:verify` exits 0.
- [ ] **AC8**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
