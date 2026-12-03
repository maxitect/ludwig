# Generating Reverse Chess Mode A positions: spike result (T212)

Research only. The spike tool was `scripts/dev/gen-reverse-chess.ts`, since replaced by `scripts/dev/curate-reverse-chess.ts` (T216); nothing here is registered, seeded or added to `content/`.

## 1. Recommendation

**Curate from filtered real games: a first set of about 40, and more only if a larger and more recent sample keeps giving new ideas. Do not generate dailies, and do not promise a 400-day window from this source.** The follow-up build ticket is drafted as `docs/tickets/done/T216-reverse-chess-curated-from-games.md`.

The evidence, in four lines:

- **Blind search fails.** About 26,000 positions from random play, capture-biased play and real games gave 112 unique positions, all quiet pawn moves where the answer is written in the FEN (an en passant square) or is a pawn check. No capture or promotion was ever unique (section 3).
- **Filtering real games to captures and promotions that give check works.** About 66,000 games from three January to March 2013 Lichess files gave 66 distinct positions with exactly one last move, all sound by construction: about 1 per 1,000 games, about 2 per CPU-minute (section 3).
- **About a fifth of them are good puzzles.** Playing the solver over 50 of the 66, 12 are good, 32 weak and 6 reject (section 6); the 16 not reviewed are bishop captures of the structure already seen. The weak ones are the same idea on a thinner board, or a repeat of an earlier position's structure.
- **Variety is real but narrow.** The pool is three families (bishop takes a knight with check in an opening, a queen promotion that uncovers a second check, and a handful of pawn captures, underpromotions and en passant captures), so a daily drawn from it would repeat. The 12 good positions hold about 8 different deductions. Because "good" excludes repeats, the good rate will fall as a set grows, and how fast is not measured: 40 is a fair target for about 200,000 to 500,000 games, a hundred is unproven, and four hundred is not supported (section 5).

What would change the answer: a constructive generator (plant a capture or promotion with check, then delete pieces while `enumerateRetro` still gives one survivor) might give variety that real games do not. It is untested, and is the alternative if curation proves too repetitive.

## 2. Method

Every source reads positions from ply 7 on (the blind sources after every ply), and for each:

1. Build the FEN with the half-move clock reset to 0.
2. Call `enumerateRetro(fen)` (T026/T027). It is the verifier's own enumeration, and `verifyReverseChess` is exactly "one survivor that matches the authored ply". The goal-chain pruning of T076 applies to Mode B only and is not used.
3. Keep the position if there is exactly one survivor. The script also checks that the survivor is the move actually played, and throws if not (it never did). So every kept position is legal and reachable by construction, which is better than the hand review the curated positions need.
4. Classify: themes (capture, promotion, en passant, castling, check, ep square shown) and a mobility count (how many of the mover's pieces have a pseudo-legal move). **Trivial** = ep square shown in the FEN, or at most one mobile piece, or in check after a quiet move (the checking piece is the answer). A capture or promotion that gives check is not counted trivial: the piece is plain, but its origin and what it took are not.

Sources:

| Source | What it does |
|---|---|
| `random` | Uniform random legal play from the start, 12 to 72 plies, every ply from 7 on is a candidate |
| `captures` | The same, but 50% of moves are drawn from captures and promotions when any exist (to test whether more captures help) |
| `lichess` | Real games from `lichess_db_standard_rated_2013-01.pgn.zst`, every ply from 7 up to the second to last |
| `lichess-forcing` | The same games, but only the plies where a capture or promotion gives check |

Lichess licence (checked on <https://database.lichess.org/> during the ticket): "Database exports are released under the Creative Commons CC0 license. Use them for research, commercial purpose, publication, anything you like. You can download, modify and redistribute them, without asking for permission." The blind `lichess` run read 147 games of the January 2013 file in 150 s; the `lichess-forcing` runs read 9,829 (2013-01, 240 s), 28,160 (2013-02, 780 s) and 27,930 (2013-03, 780 s).

## 3. Measurements

Each run was 120 to 780 s on a laptop with other jobs running. Commands and raw output are in the T212 report.

| Source | Tried | Kept (unique) | Tried / min | Kept / min | Trivial of kept | Non-trivial |
|---|---|---|---|---|---|---|
| random | 8,814 | 50 | 3,525 | 20 | 50 | 0 |
| captures | 9,568 | 44 | 4,784 | 22 | 44 | 0 |
| lichess | 8,291 | 18 | 3,315 | 7 | 18 | 0 |
| lichess-forcing, 2013-01 | 15,566 | 8 | 3,891 | 2 | 0 | 8 |
| lichess-forcing, 2013-02 | 45,993 | 33 | 3,538 | 3 | 0 | 33 |
| lichess-forcing, 2013-03 | 45,421 | 25 | 3,494 | 2 | 0 | 25 |

The three blind runs share no kept position: 112 distinct in all. "Tried" counts every candidate read, repeats included; repeats were 1 of 9,568 in the captures run and 89 of 9,440 in a second lichess run. For `lichess-forcing`, "tried" is the positions that passed the filter, out of about 640,000 plies read.

Spread of kept positions:

- **Ply count** of the blind runs (random, captures, lichess): 0 to 9: 2, 5, 0; 10 to 19: 13, 11, 2; 20 to 29: 16, 12, 2; 30 to 39: 11, 9, 3; 40 to 49: 4, 5, 3; 50 to 59: 3, 1, 1; 60 to 69: 1, 1, 2; 70 or more: 0, 0, 5 (lichess only).
- **Themes**: ep square shown in 47 of the 50 random, 43 of 44 captures and 12 of 18 lichess; check in the other 3, 1 and 6. Captures, promotions, en passant captures and castling: **0**.
- **Survivor count** (captures run, after de-duplication): quiet last move, 4 or more survivors 5,871, exactly 1: 44, exactly 3: 1; last move a capture, 4 or more survivors: 3,644, anywhere from 1 to 3: 0; last move a promotion, 4 or more: 7.
- **Survivor count, real games** (a second blind lichess run, 164 games, 9,351 distinct positions): last move a capture, 4 or more survivors 2,341, exactly 2: 4, exactly 1: 0. Real games come closer than random play: all four were Bxc6+ with the bishop able to have come from b5 or a4.
- **Survivor count, `lichess-forcing`**: capture with check, 4 or more survivors 14,963, exactly 3: 10, exactly 2: 118, exactly 1: 3; promotion with check, 4 or more: 318, exactly 1: 5. Ply of the 8 kept: 15, 15, 22, 65, 73, 83, 116, 133.

Three reading notes. "Ep square shown" positions are a gift of the FEN: `chess.js` prints the square only when a pawn just double-stepped and an enemy pawn can take it, so the answer is that one pawn move. The solver does not draw the en passant square, so in the app these would be worse than obvious: the player could not tell them from a single step. Positions with one survivor but a quiet non-pawn last move did not occur at all. And the blind lichess sample was too small to see what the filter found: unique captures and promotions turn up about once in 80,000 plies, and that run read about 8,300.

## 4. Twenty kept positions

All twenty are in `src/puzzles/reverse-chess/fixtures/generated-spike.ts`, and `generated-spike.test.ts` runs the verifier over them (21 tests). The answer is the move that was played, which is also the verifier's single survivor. Ply is the half-move count of the source game. The twenty are all eight `lichess-forcing` positions, six of the ten pawn-check positions and six ep-square positions spread by ply.

| # | Source, ply | Position (FEN) | Answer | Why it is or is not a good puzzle |
|---|---|---|---|---|
| 1 | lichess-forcing, 15 | `r1b1kb1r/1p2nppp/pqB1p3/2ppP3/Q2P4/2P5/PP2NPPP/RNB1K2R b KQkq - 0 8` | Bxc6+, taking a knight | Good: with the queen on a4, b5 is the only origin from which the bishop was not already giving check, and Black, with eight pawns and every other piece, can only have lost a knight |
| 2 | lichess-forcing, 15 | `r1b1kb1r/1p2nppp/p1B1p3/q1ppP3/P2P4/2P2N2/1P3PPP/RNBQK2R b KQkq - 0 8` | Bxc6+, taking a knight | Weak: the same idea as 1 with a pawn on a4; this motif repeats |
| 3 | lichess-forcing, 22 | `r1bqk2r/pp3ppp/4p3/3pPn2/3p1P2/3P1Qb1/PPPB2PP/R3KB1R w KQkq - 0 12` | Bxg3+, taking a knight | Good: from f2 the bishop was already giving check, and from h4 too unless g3 was occupied, and White, with eight pawns, can only be missing a knight |
| 4 | lichess-forcing, 65 | `1Q2q3/Q1k5/p6r/2B1P2p/2P5/1P3p2/P6P/3R2K1 b - - 0 33` | b8=Q+ | Good: the queen on a7 also gives check along the rank, so b7 held a pawn a move ago; the second queen is a hint |
| 5 | lichess-forcing, 73 | `1Q6/R1k2pp1/4p1bp/1r6/1P6/7P/5PP1/6K1 b - - 0 37` | b8=Q+ | Good: double check from the rook on a7, so the queen was a pawn on b7 |
| 6 | lichess-forcing, 83 | `4Q3/3k1R2/p2N4/1pp5/6P1/2PK4/6r1/8 b - - 0 42` | e8=Q+ | Weak: the same uncovered rook check as 5 |
| 7 | lichess-forcing, 116 | `8/3k4/3P3R/8/7P/8/r1K5/1q6 w - - 0 59` | b1=Q+ | Weak: the same idea again with seven pieces on the board, so quick |
| 8 | lichess-forcing, 133 | `7B/5nk1/6p1/8/6K1/8/8/8 b - - 0 67` | h8=B+ | Weak: a bishop in the corner behind the king it checks cannot have walked there; five pieces, so slight |
| 9 | random, 22 | `rn3bnr/1pq1p2p/2kp1pp1/p4bN1/1Pp1PP1P/3K2P1/P1PP4/RNBQ1B1R w - - 0 12` | c4+ (Black pawn to c4 gives check) | Not good: the check names the pawn at once |
| 10 | random, 34 | `2bq1b1r/1Pp1nk2/2n1p2p/p2p4/3P1p2/2N1KPBP/P1P1P1P1/R3QBNR w - - 0 18` | f4+ | Weak: a pawn check again, but more of the board is tangled |
| 11 | lichess, 47 | `r6r/pk1b2pp/P4n2/1p1p4/1P3B2/2N5/5PPP/R3R1K1 b - - 0 24` | a6+ | Not good: the checking pawn is plain |
| 12 | lichess, 71 | `8/pr6/4pkpp/2p3P1/2PpKP1P/8/P1R5/8 b - - 0 36` | g5+ | Weak: a pawn check in a rook endgame; some work to see that g5 is the pawn |
| 13 | lichess, 76 | `8/8/R7/3k4/1P3Qp1/6Pp/6KP/8 w - - 0 39` | h3+ | Trivial: one mobile Black piece |
| 14 | lichess, 77 | `8/pp3kp1/2p3P1/5K1P/8/8/P7/2b5 b - - 0 39` | g6+ | Trivial: sparse board, check from the one pawn that can reach it |
| 15 | random, 8 | `rnbqkbn1/1p1ppppr/8/pPp4p/4P3/N7/P1PP1PPP/R1BQKBNR w KQq c6 0 5` | c5 | Trivial: the c6 square in the FEN shows the double step |
| 16 | captures, 13 | `rnbqk2r/ppp2pp1/5n1p/3p4/3Pp1P1/b1P5/PP2P2P/RNBQKBNR b KQkq d3 0 7` | d4 | Trivial: ep square shown |
| 17 | random, 20 | `rnbq2nr/p4p1p/3bk3/1Pppp1p1/1P4P1/4P2P/2PPKP2/RNBQ1BNR w - c6 0 11` | c5 | Trivial: ep square shown |
| 18 | random, 29 | `rn1qkb2/N1pbn1p1/4Qp1r/p2pp2p/1pPP1P2/3KP3/PP2N1PP/R1B2B1R b q c3 0 15` | c4 | Trivial: ep square shown |
| 19 | captures, 44 | `4rknr/p7/6p1/2p1p1Pp/4K2P/1P5N/PR1P3R/8 w - h6 0 23` | h5 | Trivial: ep square shown; a sparse board only makes it quicker |
| 20 | random, 51 | `1nb4r/6pp/1pk2N2/pNp3P1/3pPrP1/PPPP2qP/1B6/R1QK1B1R b - e3 0 26` | e4 | Trivial: ep square shown |

Rows 9 to 20 are what blind search gives and none can be made a puzzle. Rows 1 to 8 are the whole filtered pool of the first run (2013-01), not a selection from it; the larger pool and a review of 50 are in section 6. The verdicts here are a reading, not a playtest.

## 5. What the numbers say about the daily

- Speed is not the obstacle. The verifier's single-move enumeration runs at about 3,500 to 4,800 positions a minute (one core), and the filter is cheap (one `inCheck` call per capture or promotion). Reading games costs about 36 per second per core.
- Blind search yields nothing usable from random play, capture-biased play or real games, in about 26,000 positions.
- **Yield of the filtered source**, over the three files read for this spike (30 CPU-minutes in all, two processes in parallel for the larger runs):

| File | Games read | Tried (filtered plies) | Kept | Kept per 1,000 games | Kept per CPU-minute |
|---|---|---|---|---|---|
| 2013-01 (first 9,829 games) | 9,829 | 15,566 | 8 | 0.81 | 2.0 |
| 2013-02 (780 s) | 28,160 | 45,993 | 33 | 1.17 | 2.5 |
| 2013-03 (780 s) | 27,930 | 45,421 | 25 | 0.90 | 1.9 |
| All | 65,919 | 106,980 | 66 | 1.00 | 2.2 |

  Each file holds 120,000 to 160,000 games, so a full 2013 file would give about 120 to 160 kept positions in about an hour of one core. A recent month has tens of millions of games, so volume is a matter of choosing how much to read, not of yield. These are 2013 games: the openings and the play are of that era, and a recent month will differ (stronger play, more engine-like endings), which no run here measured.
- **Quality is the limit, not volume.** 12 of 50 reviewed are good (section 6), which is 12 good positions from about 66,000 games, or one per 5,500 games. Two filters remove most of the rest before review: dropping positions with fewer than 12 pieces and repeats of a structure already seen leaves 15 of the 50, of which 12 are good.
- **What a set costs, as estimates.** If new ideas kept arriving at the rate of this sample, 40 good positions would need about 220,000 games (about 1.7 core-hours) and a review of about 50 filtered candidates, which is about 2.5 hours at an estimated 3 minutes each. A hundred would need about 550,000 games and about 6 hours. Without the filters the review is about 420 positions for a hundred, about 21 hours. The rate will not hold: a position counts as good only if it is not a repeat, the sample showed about 8 different deductions in 12 good positions, and each further position is more likely to repeat one. Nothing here measures how fast that happens, so these figures are lower bounds on cost, and the 3 minutes is not measured on a person (section 6).
- **A 400-day daily is not supported.** It would need 400 good positions that do not repeat, from a source that showed about 8 ideas in three months of games. A first set of about 40 is a fair target for the curated Mode A shelf, and the daily can draw from it or stay a different type.
- The trivial cases are cheap to detect and are already filters (`ep square shown`, a quiet check, one mobile piece).

## 6. Motifs, plies and a quality review

### Motifs and plies (66 distinct positions)

By kind of last move:

| Last move | Count |
|---|---|
| Pawn promotes to a queen | 28 |
| Pawn promotes to a bishop (underpromotion) | 3 |
| Bishop takes with check | 30 |
| Pawn takes with check | 5 (of which 3 en passant) |

Bishop captures are 30 of 66 and almost all one structure: a bishop takes a knight on c6, c3 or g3 in an opening, with the other side still having its eight pawns. By motif of the check (the 58 positions of the larger runs; the first 8 predate the motif count): promotion to a queen with double check 21, bishop takes a knight with check 26, en passant with a double discovered check 3, promotion to a queen with a single check 3, promotion to a bishop with check 2, and a pawn takes a bishop or knight with check 2, a bishop takes a bishop with check 1. The filter admits only captures and promotions, so castling and quiet moves cannot appear. Of what it admits there is **no** rook, queen or knight capture and no knight promotion.

By ply (twenty-ply bands): 0 to 19: 25, 20 to 39: 9, 40 to 59: 6, 60 to 79: 6, 80 to 99: 7, 100 to 119: 7, 120 to 139: 3, 140 to 159: 3. By pieces on the board: 25 to 32: 33, 17 to 24: 5, 9 to 16: 17, 8 or fewer: 11. So the pool is two clusters: opening positions with a bishop capture (ply under 25, nearly all pieces), and long endings with a queen promotion (ply over 60, few pieces), with little between.

**Variety verdict: three families, not three motifs repeated exactly.** Within each family the structure repeats; the 50 below contain at most about 8 genuinely different deductions.

### Quality review of 50 positions

How: the solver's role was played by the author of this section, who read each position, named the origin the verifier finds, and checked it against the engine's rejection reasons (for example `non_moving_side_in_check` for every other piece) and the checker squares from chess.js. Verdicts: **good** means the deduction takes at least two steps and is not named by the position (the hand-made set's bar), **weak** means it is sound but thin, or a repeat of an earlier structure, **reject** means the answer is whichever pawn can reach the square. Selection: all 36 non-bishop positions plus 14 of the 30 bishop captures (the first of each structure and a spread of the rest).

Result: **12 good, 32 weak, 6 reject**; reject 12%, accept-good 24%, accept-good-or-weak 88%.

Time: the 50 verdicts were written in about 2 minutes by the reviewing agent from the engine's outputs, and about 5 minutes with the probes. That is not a proxy for a person, who has no engine to hand and must work each deduction. The estimate for a person is **3 minutes a position** (find the check, list the candidate origins, test the material), so 50 positions is about 2.5 hours, and about **21 hours per hundred accepted** if only "good" is accepted and nothing is filtered first, about 6 hours with the filters in section 5, both assuming the good rate holds as the set grows, which it will not fully. These are estimates, not measurements on a person.

| # | Ply | Position (FEN) | Answer | Verdict | Why |
|---|---|---|---|---|---|
| 1 | 73 | `1Q6/R1k2pp1/4p1bp/1r6/1P6/7P/5PP1/6K1 b - - 0 37` | b8=Q+ | good | rook on a7 already checks through b7, so the pawn on b7 was the blocker; the first queen-uncover, 14 pieces |
| 2 | 22 | `r1bqk2r/pp3ppp/4p3/3pPn2/3p1P2/3P1Qb1/PPPB2PP/R3KB1R w KQkq - 0 12` | Bxg3+ | good | from f2 the bishop was already giving check, and from h4 too unless g3 was occupied; White's eight pawns leave only a knight to have been taken |
| 3 | 83 | `4Q3/3k1R2/p2N4/1pp5/6P1/2PK4/6r1/8 b - - 0 42` | e8=Q+ | weak | Rf7 behind e7, same uncovering idea as 1 on a thinner board |
| 4 | 15 | `r1b1kb1r/1p2nppp/pqB1p3/2ppP3/Q2P4/2P5/PP2NPPP/RNB1K2R b KQkq - 0 8` | Bxc6+ | good | b5 is the only origin that was not already checking, a4 holds the queen, and Black can only have lost a knight |
| 5 | 116 | `8/3k4/3P3R/8/7P/8/r1K5/1q6 w - - 0 59` | b1=Q+ | weak | seven pieces; the uncovered rook check is plain |
| 6 | 133 | `7B/5nk1/6p1/8/6K1/8/8/8 b - - 0 67` | h8=B+ | weak | five pieces; a lone check from the corner, promoted from h7 |
| 7 | 15 | `r1b1kb1r/1p2nppp/p1B1p3/q1ppP3/P2P4/2P2N2/1P3PPP/RNBQK2R b KQkq - 0 8` | Bxc6+ | weak | same as 4 with a pawn on a4 |
| 8 | 65 | `1Q2q3/Q1k5/p6r/2B1P2p/2P5/1P3p2/P6P/3R2K1 b - - 0 33` | b8=Q+ | good | queen on a7 also checks along the rank, so b7 held a pawn a move ago; 16 pieces |
| 9 | 119 | `r5Q1/4PR1k/P4K2/2N5/1p6/1N6/1P6/8 b - - 0 60` | g8=Q+ | weak | uncovered rook check from f7; endgame, quick |
| 10 | 136 | `2k5/p7/8/8/8/8/2K1q3/3q4 w - - 0 69` | d1=Q+ | reject | five pieces: two queens and a king, the answer is whichever pawn can reach d1 |
| 11 | 107 | `2Q5/1Q1k4/8/8/2K5/8/8/8 b - - 0 54` | c8=Q+ | reject | four pieces; nothing to rule out |
| 12 | 23 | `r1b1kbnr/1p3ppp/p1B1p3/3pP3/N2p4/q4N2/P1PB1PPP/R2QK2R b KQkq - 0 12` | Bxc6+ | good | bishop from b5 with the queen on a3 and the knight taken; one deduction more than 4 |
| 13 | 12 | `rn1qk1nr/1bpp1ppp/1p2p3/p3P3/2BP4/2b2N2/PPP2PPP/R1BQK2R w KQkq - 0 7` | Bxc3+ | good | Black bishop c3 with check; b4 is the one origin not already giving check, taken piece must be a knight |
| 14 | 11 | `r1bqkbnr/1pp2ppp/p1B5/3p4/P2Pp3/2N1P3/1PP2PPP/R1BQK1NR b KQkq - 0 6` | Bxc6+ | weak | repeat of 4's idea one move earlier |
| 15 | 37 | `r1b4r/p2pn2p/kPp2p2/8/4BB2/2N5/1PP1QPPP/R3K2R b KQ - 0 19` | axb6+ | good | en passant: the pawn leaves a5 and the b5 pawn goes, uncovering the rook on a1 and the queen on e2 at once; nothing else explains the pawn on b6 |
| 16 | 82 | `6k1/2N5/8/8/7R/2P3p1/PP2P1K1/5r1q w - - 0 42` | h1=Q+ | weak | eleven pieces but the origin is forced: the pawn stepped from h2 |
| 17 | 17 | `r1b1k2r/pp2bppp/1qB1p1n1/2ppP3/P2P4/1P3N2/1BP2PPP/RN1QK2R b KQkq - 0 9` | Bxc6+ | weak | repeat of 4 |
| 18 | 104 | `7k/6pp/2p5/2P5/8/8/2q1K3/3q4 w - - 0 53` | d1=Q+ | weak | eight pieces, two queens, the origin is forced |
| 19 | 141 | `4K1Q1/5Q1k/8/8/1p6/1P6/P1P5/8 b - - 0 71` | g8=Q+ | weak | eight pieces, queens stacked on the g-file |
| 20 | 14 | `rnb1k2r/pp3ppp/2p1pB2/q2p4/2PPP3/2b2N2/PP3PPP/R2QKB1R w KQkq - 0 8` | Bxc3+ | weak | repeat of 13 |
| 21 | 16 | `r1b1k2r/pp1n1ppp/2p1pn2/q2p2B1/2PP4/P1b1PN2/1P3PPP/2RQKB1R w Kkq - 0 9` | Bxc3+ | weak | repeat of 13 with a bishop on g5 |
| 22 | 29 | `r1bq1bnr/pp5p/2n3Pk/3BQ3/8/2NP4/PPP2PP1/R1B1K2R b KQ - 0 15` | hxg6+ | good | en passant with a double discovered check: the h5 and g5 squares clear the rook on h1 and the bishop on c1 |
| 23 | 146 | `8/8/7k/8/8/8/1q1K4/2q5 w - - 0 74` | c1=Q+ | reject | four pieces, trivial |
| 24 | 70 | `8/8/2p1k3/1p6/p2PP1R1/P1P5/1P3K1r/6q1 w - - 0 36` | g1=Q+ | weak | 13 pieces, rook behind the pawn; same as 1 |
| 25 | 81 | `2Q5/1Q1k2p1/7p/4p3/3p4/1p1P3P/1P3PP1/5RK1 b - - 0 41` | c8=Q+ | weak | same as 1 with queens on b7 and c8 |
| 26 | 115 | `4Q3/3Q1k2/8/p7/1p6/1P6/P2KB3/8 b - - 0 58` | e8=Q+ | weak | nine pieces, queen pair |
| 27 | 15 | `r3kr2/ppp1qppp/2B1pn2/3p1b2/P7/1PP1P3/3P1PPP/RN1QK1NR b KQq - 0 8` | Bxc6+ | weak | repeat of 4 with the bishop on f5 |
| 28 | 113 | `6Q1/5k1Q/8/8/8/7P/6P1/6K1 b - - 0 57` | g8=Q+ | reject | six pieces; queen and king only |
| 29 | 147 | `3K1Q2/4R1k1/8/8/8/8/8/8 b - - 0 74` | f8=Q+ | reject | four pieces |
| 30 | 84 | `8/ppp3p1/2k5/3p4/7r/2N5/PP4K1/2n2r1q w - - 0 43` | h1=Q+ | weak | 14 pieces but a single check, so the pawn came straight from h2 |
| 31 | 8 | `rnbqk1nr/1ppp1ppp/4p3/p7/2PP4/P1b5/1P2PPPP/R1BQKBNR w KQkq - 0 5` | Bxc3+ | weak | repeat of 13 on move 5 |
| 32 | 20 | `r3k1nr/pp1n1pp1/2p1p1p1/q2pP3/3P4/P1bQBN2/1PP2PPP/R3K2R w KQkq - 0 11` | Bxc3+ | weak | repeat of 13 |
| 33 | 99 | `2Q5/1k1Q4/4K3/8/1P6/8/8/8 b - - 0 50` | c8=Q+ | reject | five pieces, two queens and a king |
| 34 | 35 | `r2q1rk1/1p2n1pP/p1np3p/2p1p2P/4p3/2PP1N2/PP2BP2/R2QK2R b KQ - 0 18` | gxh7+ | good | a pawn takes a bishop on h7 with check; the g-pawn is the only pawn that could have, and the material allows only a bishop |
| 35 | 55 | `3Q4/2R1kp1p/p4np1/8/3P4/P4P2/1P4PP/6K1 b - - 0 28` | d8=Q+ | weak | same device as 1, rook on c7 |
| 36 | 78 | `6k1/2p3Pn/3p3P/8/4PpP1/3P4/K1q5/1q6 w - - 0 40` | b1=Q+ | weak | 13 pieces, origin is forced by the other black queen |
| 37 | 72 | `6k1/p3R3/6p1/1p4P1/3p2P1/PP6/2r1K3/3q4 w - - 0 37` | d1=Q+ | weak | rook behind the pawn, 13 pieces, same as 1 |
| 38 | 56 | `6rr/2Rbkp2/p4q2/8/4B2p/2PQ2P1/P2P1PK1/4R2q w - - 0 29` | h1=Q+ | weak | 19 pieces but the pawn came straight from h2, the only square |
| 39 | 85 | `3Q4/2Q1k1p1/5pp1/8/8/6PP/3P1P2/6K1 b - - 0 43` | d8=Q+ | weak | 11 pieces, queens, same as 33 |
| 40 | 22 | `rnb1k2r/ppp2ppp/8/4p1q1/1PBPPn2/P4Pb1/1B1P2PP/RN1QK1R1 w Qkq - 0 12` | Bxg3+ | weak | repeat of 2 |
| 41 | 126 | `8/8/8/3b4/ppk5/8/4K1q1/5q2 w - - 0 64` | f1=Q+ | weak | seven pieces, two queens |
| 42 | 52 | `6rr/PQpk1p2/2pp4/4p3/2P1P3/3P4/1P3K1q/R5q1 w - - 0 27` | g1=Q+ | good | 18 pieces; the piece on h2 checks through g2, so the pawn on g2 was the blocker and promoted straight ahead |
| 43 | 96 | `6k1/6p1/p6p/2p4P/4b3/4n3/4K1r1/5q2 w - - 0 49` | f1=Q+ | weak | 11 pieces, the origin is forced |
| 44 | 78 | `8/8/1P3p2/2Q2pk1/8/5P2/5K1P/1R4b1 w - - 0 40` | g1=B+ | weak | underpromotion with check, but ten pieces and one candidate |
| 45 | 14 | `rnb1k2r/pp1p1ppp/4p3/q1p3B1/2PPQ3/2b1P3/PP3PPP/R3KBNR w KQkq - 0 8` | Bxc3+ | weak | repeat of 13 |
| 46 | 47 | `1B1r1b1r/p1k2pp1/6n1/2pPp1Pp/Q2qP3/7P/5PB1/R1R3K1 b - - 0 24` | b8=B+ | good | underpromotion with 23 pieces: the bishop on b8 gives the only check, so it arrived by promotion from b7 |
| 47 | 55 | `r3Q3/pp1k1Rpp/8/8/3q4/7P/1P4P1/7K b - - 0 28` | e8=Q+ | weak | 13 pieces, same device as 1 |
| 48 | 25 | `rnbq1rk1/1p4pP/p2p1p1p/3p4/3P1p1P/P4P2/1PPQP3/R3KBNR b KQ - 0 13` | gxh7+ | weak | repeat of 34, taking a knight |
| 49 | 104 | `8/8/3Npk2/7p/5P2/6P1/2r1K2P/1R1q4 w - - 0 53` | d1=Q+ | weak | 11 pieces, one queen already on the first rank |
| 50 | 43 | `2r4r/p1R4p/2p2pPk/2n5/2B5/1P3P2/P1PB1b2/2K4R b - - 0 22` | hxg6+ | good | en passant with a double discovered check, the same shape as 22 with a bishop on d2 |
