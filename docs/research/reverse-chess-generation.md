# Generating Reverse Chess Mode A positions: spike result (T212)

Research only. The search tool is `scripts/dev/gen-reverse-chess.ts`; nothing here is registered, seeded or added to `content/`.

## 1. Recommendation

**No, not by this kind of search. Neither generate dailies nor curate from generated candidates.**

Across about 26,000 candidate positions from three sources, the verifier proved 112 distinct positions to have exactly one last move, and **none of them is a good puzzle**. Every one is either a position where the en passant square sits in the FEN (a pawn just made a double step, and the FEN says so), or one where the side to move is in check. Both are the "forced by the surface" cases the ticket calls trivial. No position with a capture, promotion, castling or an en passant capture was ever unique: of 3,644 positions after a capture, none had exactly one surviving retro move.

The reason is structural, not a matter of yield. A capture needs an uncaptured piece, and the engine admits any of five piece types on the origin square unless material rules out all but one. A middlegame still has most of its pieces, so the material rules rule out nothing. The 15 hand-made positions work because their authors removed material until exactly one retro move survives, and that removal is the craft. Random play or real games do not do that.

What would be worth a second spike, if the daily is still wanted: a **constructive** generator that plants a capture or promotion and then deletes pieces from the board in a way that keeps the played move legal and the answer unique, gated by `enumerateRetro` (the shape of the gear generator: plant, cover, gate). It is untested here. Its cost is unknown, so no follow-up build ticket is drafted: a "build" ticket would promise something this spike did not show.

Hours per hundred for curation: not applicable. The kept pool is not a pool of puzzles, so curation would be authoring.

## 2. Method

Both sources read a position after every ply from ply 7 on, and for each:

1. Build the FEN with the half-move clock reset to 0.
2. Call `enumerateRetro(fen)` (T026/T027). It is the verifier's own enumeration, and `verifyReverseChess` is exactly "one survivor that matches the authored ply". The goal-chain pruning of T076 applies to Mode B only and is not used.
3. Keep the position if there is exactly one survivor. The script also checks that the survivor is the move actually played, and throws if not (it never did). So every kept position is legal and reachable by construction, which is better than the hand review the curated positions need.
4. Classify: themes (capture, promotion, en passant, castling, check, ep square shown) and a mobility count (how many of the mover's pieces have a pseudo-legal move). **Trivial** = in check, or ep square shown in the FEN, or at most one mobile piece.

Sources:

| Source | What it does |
|---|---|
| `random` | Uniform random legal play from the start, 12 to 72 plies, every ply from 7 on is a candidate |
| `captures` | The same, but 50% of moves are drawn from captures and promotions when any exist (to test whether more captures help) |
| `lichess` | Real games from `lichess_db_standard_rated_2013-01.pgn.zst`, every ply from 7 up to the second to last |

Lichess licence (checked on <https://database.lichess.org/> during the ticket): "Database exports are released under the Creative Commons CC0 license. Use them for research, commercial purpose, publication, anything you like. You can download, modify and redistribute them, without asking for permission." Only 147 games of the January 2013 file were read, in 150 s.

## 3. Measurements

Each run was 120 to 150 s on a laptop with other jobs running. Commands and raw output are in the T212 report.

| Source | Tried | Kept (unique) | Tried / min | Kept / min | Trivial of kept | Non-trivial |
|---|---|---|---|---|---|---|
| random | 8,814 | 50 | 3,525 | 20 | 50 | 0 |
| captures | 9,568 | 44 | 4,784 | 22 | 44 | 0 |
| lichess | 8,291 | 18 | 3,315 | 7 | 18 | 0 |

(Kept counts are before de-duplication across runs: 112 distinct positions in all.)

Spread of kept positions:

- **Ply count** (random, captures, lichess): 0 to 9: 2, 5, 0; 10 to 19: 13, 11, 2; 20 to 29: 16, 12, 2; 30 to 39: 11, 9, 3; 40 to 49: 4, 5, 3; 50 to 59: 3, 1, 1; 60 to 69: 1, 1, 2; 70 or more: 0, 0, 5 (lichess only).
- **Themes**: ep square shown in 47 of the 50 random, 43 of 44 captures and 12 of 18 lichess; check in the other 3, 1 and 6. Captures, promotions, en passant captures and castling: **0**.
- **Survivor count** (captures run, after de-duplication): quiet last move, 4 or more survivors 5,871, exactly 1: 44, exactly 3: 1; last move a capture, 4 or more survivors: 3,644, anywhere from 1 to 3: 0; last move a promotion, 4 or more: 7.

Two reading notes. The first is that "ep square shown" positions are a gift of the FEN: `chess.js` prints the square only when the pawn just double-stepped, so the answer is one pawn move. The second is that positions with one survivor but a quiet non-pawn last move did not occur at all in these runs.

## 4. Twenty kept positions

All twenty are in `src/puzzles/reverse-chess/fixtures/generated-spike.ts`, and `generated-spike.test.ts` runs the verifier over them (21 tests). The answer is the move that was played, which is also the verifier's single survivor. Ply is the half-move count of the source game. Because the pool has only two kinds of position, the twenty are the eight check positions (the whole distinct pool had 10) plus twelve spread by ply across the ep-square positions.

| # | Source, ply | Position (FEN) | Answer | Why it is or is not a good puzzle |
|---|---|---|---|---|
| 1 | random, 22 | `rn3bnr/1pq1p2p/2kp1pp1/p4bN1/1Pp1PP1P/3K2P1/P1PP4/RNBQ1B1R w - - 0 12` | c4+ (Black pawn to c4 gives check) | Not good: the check names the pawn at once |
| 2 | captures, 24 | `rnb3nr/1p1k1p1p/4p1p1/P2N4/2pP2P1/3K4/PP2PP1P/R2Q1BNR w - - 0 13` | c4+ | Not good: same pattern as 1, pawn check from c4 |
| 3 | random, 33 | `1rb4r/pp1nk1pn/4pP2/2ppP1q1/PbP2P1p/2N4N/RP1P1K1P/2BQ1BR1 b - - 0 17` | f6+ | Not good: the checking pawn is the only candidate |
| 4 | random, 34 | `2bq1b1r/1Pp1nk2/2n1p2p/p2p4/3P1p2/2N1KPBP/P1P1P1P1/R3QBNR w - - 0 18` | f4+ | Weak: a pawn check again, but more of the board is tangled |
| 5 | lichess, 47 | `r6r/pk1b2pp/P4n2/1p1p4/1P3B2/2N5/5PPP/R3R1K1 b - - 0 24` | a6+ | Not good: the checking pawn is plain |
| 6 | lichess, 71 | `8/pr6/4pkpp/2p3P1/2PpKP1P/8/P1R5/8 b - - 0 36` | g5+ | Weak: a pawn check in a rook endgame; some work to see that g5 is the pawn |
| 7 | lichess, 76 | `8/8/R7/3k4/1P3Qp1/6Pp/6KP/8 w - - 0 39` | h3+ | Trivial: one mobile Black piece |
| 8 | lichess, 77 | `8/pp3kp1/2p3P1/5K1P/8/8/P7/2b5 b - - 0 39` | g6+ | Trivial: sparse board, check from the one pawn that can reach it |
| 9 | random, 8 | `rnbqkbn1/1p1ppppr/8/pPp4p/4P3/N7/P1PP1PPP/R1BQKBNR w KQq c6 0 5` | c5 | Trivial: the c6 square in the FEN shows the double step |
| 10 | captures, 10 | `rn1qkbnr/pp2pp2/6pp/2pP1b2/8/N4P2/PP1PP1PP/R1BQKBNR w KQkq c6 0 6` | c5 | Trivial: ep square shown |
| 11 | captures, 13 | `rnbqk2r/ppp2pp1/5n1p/3p4/3Pp1P1/b1P5/PP2P2P/RNBQKBNR b KQkq d3 0 7` | d4 | Trivial: ep square shown |
| 12 | random, 16 | `r1bqkbnr/2pp1p1p/p7/1p2pPp1/1nP3P1/2N4B/P2PP2P/1RBQK1NR w Kkq e6 0 9` | e5 | Trivial: ep square shown |
| 13 | random, 20 | `rnbq2nr/p4p1p/3bk3/1Pppp1p1/1P4P1/4P2P/2PPKP2/RNBQ1BNR w - c6 0 11` | c5 | Trivial: ep square shown |
| 14 | random, 22 | `r2qkb1r/pppnp2p/6pn/3p1pP1/5Pb1/P2P3N/1PP1P2P/RNBQ1BKR w q f6 0 12` | f5 | Trivial: ep square shown |
| 15 | captures, 26 | `r1bqkbn1/2ppp2r/p6p/2p2Pp1/P7/7P/R1PPPP1R/1N1QKBN1 w q g6 0 14` | g5 | Trivial: ep square shown |
| 16 | random, 29 | `rn1qkb2/N1pbn1p1/4Qp1r/p2pp2p/1pPP1P2/3KP3/PP2N1PP/R1B2B1R b q c3 0 15` | c4 | Trivial: ep square shown |
| 17 | lichess, 34 | `rnr5/1p1bkp1p/p2p1n1q/2pPp1p1/4P1P1/2N4P/PPPNQPB1/1K1R3R w - c6 0 18` | c5 | Trivial: ep square shown |
| 18 | random, 38 | `1rb2bnr/pp1pkp2/n4q1p/PPp1p1p1/2P3P1/2N4P/3PQP2/RNB1KR2 w Q c6 0 20` | c5 | Trivial: ep square shown |
| 19 | captures, 44 | `4rknr/p7/6p1/2p1p1Pp/4K2P/1P5N/PR1P3R/8 w - h6 0 23` | h5 | Trivial: ep square shown; a sparse board only makes it quicker |
| 20 | random, 51 | `1nb4r/6pp/1pk2N2/pNp3P1/3pPrP1/PPPP2qP/1B6/R1QK1B1R b - e3 0 26` | e4 | Trivial: ep square shown |

None of the twenty has a capture, a promotion, castling or an en passant capture; none could be made a good puzzle by choosing differently, because the pool has none.

## 5. What the numbers say about the daily

- Speed is not the obstacle. The verifier's single-move enumeration runs at about 3,500 to 4,800 positions a minute (one core, one thread), and the goal-chain search that dominates Mode B is not on this path.
- Yield of anything usable is zero from random play, from capture-biased play and from real games, in about 26,000 positions. A sample of 147 real games is small, and a full month would give more positions, but the capture result (0 of 3,644 with fewer than four survivors) shows the same structural block, so more volume is not expected to change it.
- The trivial cases are cheap to detect, which any later generator can use as a filter (`ep square shown`, in check, one mobile piece).

If the daily is wanted, the next step is a design spike for the constructive generator described in section 1, bounded to one day, whose success measure is non-trivial kept positions per minute (target: at least one a minute with a capture or promotion as the last move). Mode A only; Modes B to D are out of scope here.
