---
id: T335
title: "Reverse Chess: a short set of last moves that need the whole history of the game, each with a written proof"
milestone: M2
epic: E6
depends_on: [T333]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.6", "SPEC §5.1", "docs/research/deep-retro.md"]
skills: []
---

# T335: The set

## Context

T333 lets the site hold a last-move puzzle that needs the whole history of the game. This ticket chooses the positions and writes their proofs. T328 found enough of them for a short set, and warned that they rest on only a few ideas. So the set is kept small and varied: a player who has solved one must not be able to answer the next by repeating it.

This set is the way in, and not the deep end: its proofs are one or two deductions, at most one move further back. Its wording must not promise more. T336 looks for the truly deep positions, and any it finds join the same group.

## Decisions

1. **Eight to twelve puzzles, from four ideas, at most four of any one:**

   | Idea | What the player must see | Where the positions are |
   |---|---|---|
   | Captures counted | The pawns have used up every piece the other side has lost | `fixtures/deep-retro-kept.json`, and new searches |
   | Never left home | A piece shut in from the start cannot be the one on the board, so that one was promoted | Numbers 10 and 11 in the note, and new searches |
   | An extra piece | Whatever was taken would have been an extra queen, rook, bishop or knight, and no pawn could have become it | Numbers 12 to 20, and new searches |
   | No move before | The side that moved earlier has nothing on the board that could have moved, so the last move took the piece that did | Positions A, B and C in the note, and the `home` search |

2. **No warm-ups.** Leave out a position whose whole proof is one sentence, such as "it cannot have taken anything, because nothing is missing" (numbers 1 to 9 in the note).
3. **No two puzzles share both an idea and its key fact.** The report has a table with one line per puzzle: the idea, the key fact in one sentence, and the answer's piece and capture. Two lines that read the same mean that one puzzle goes. T216 dropped half its set for this reason.
4. **Fewer is acceptable.** If only six are truly different, ship six and say so. Below six, stop and report it: the set is not worth a group on the hub.
5. **Difficulty is set by hand, 3 to 5,** after solving each position from the board alone. T328's formula overrates a repeated idea and underrates the shut-in pieces, so use it only to question a rating. This replaces the plan in T328 to rate them all 5.
6. **Released one idea at a time, a week apart (user, 2026-12-31).** All the puzzles of the first idea come out on the day the ticket ships, and those of one more idea each Monday after it. Start with the easiest idea. Neither the hub nor a title names the idea, because it would give the answer away.

## Scope

**In**

- The content files, each with its FEN, answer, game in `meta.workings`, proof steps, title, difficulty, source note and `publishedAt`.
- The proofs, written by hand from the certificate. Two to five steps, each one deduction, in words a club player follows without the code. Every wrong candidate the certificate removes is answered by a step. Candidates that fall for one reason share a step.
- Titles in the site's own voice. A title must not give away the idea or the piece.
- A section in `content/reverse-chess/REVIEW.md` for the set: position, game, idea and proof for each.
- One end-to-end test that solves one of them and reads its proof.

**Out**

- New rules, or any change to the verifier: T333 and T328.
- Published problems. They are other people's work, and none has a game that reaches it.
- Positions composed first and then given a game: T336.

## Notes

- **The search output was not kept.** The 64 look-ahead positions were in T328's worktree, which is gone. Find them again with the commands in section 4 of the note (`deep-retro-yield.ts home`, 20 minutes on one core). Use at most three workers.
- **Pick for the board as well as the proof.** Random play leaves odd positions. Prefer those where the pieces that matter can be seen, on a phone too, and where the tempting wrong answer is a natural one.
- **Source notes.** A position from a Lichess game says so: "Position from a game in the Lichess open database, CC0". One found by random play is original, as the first ten are.
- **Dates.** Four ideas take three Mondays after the ship day. Six 3D rooms (T334) open on Mondays from 4 January to 8 February 2027, and The Missing Moon is planned for 19 January. Sharing a Monday with a room is fine. A dated puzzle must open on its day with no deploy, and answer 404 before it.
- **Quick play.** Reverse Chess is part of the chess kind in `src/config/quick-play.ts`. Check whether the picker can hand one of these to a player who has never solved a Reverse Chess puzzle. If it can, record it in the report. Do not change the picker here.
- Check that no position repeats an answer already in `content/reverse-chess/`, square for square.

## Acceptance criteria

- [ ] **AC1**: Between eight and twelve puzzles are in `content/reverse-chess/` (or fewer, under decision 4), each needing the new rules, with at most four of one idea.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0. The report's table lists the idea and key fact of each.
- [ ] **AC2**: The puzzles are truly different.
  - _Verify (code):_ the reviewer reads the table and the boards, and finds no pair that decision 3 rules out.
- [ ] **AC3**: Every proof is right and complete.
  - _Verify (code):_ the reviewer works through every proof by hand against the board. Each candidate in the certificate is answered by a step, and no step claims more than the board shows.
- [ ] **AC4**: The proofs can be followed.
  - _Verify (code):_ no step uses a rule's code name or an unexplained term. A square, a piece and a reason are named in each.
- [ ] **AC5**: The set is on the hub in order of difficulty. Each idea's puzzles open together on their day, one idea a week, and not before.
  - _Verify (code):_ the report's table gives each puzzle's date, and no date holds two ideas.
  - _Verify (browser):_ screenshots of `/reverse-chess` and one solved puzzle in both themes at 1280px and 390px. A puzzle with a later date is a 404 and is not listed.
- [ ] **AC6**: One of them can be solved from the board to its proof.
  - _Verify (browser):_ the end-to-end test, on the desktop and mobile projects. It passes whatever today's date is.
- [ ] **AC7**: It works on the preview.
  - _Verify (deploy):_ the first puzzles answer 200, a later one 404, and the hub lists only those that are out.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
