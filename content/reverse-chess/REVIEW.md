# Reverse Chess legality review

Every position here is the end of a proof game: a sequence of legal moves from the standard starting position, replayed move by move in chess.js while the content files were generated. The retro solution is read off the last move(s) of that game, so each puzzle is reachable by construction. `pnpm puzzles:verify` then proves the solution is the only one.

All ten puzzles are original. They were produced by randomised search over legal games, not taken from any published collection of retro problems.

Ladder (SPEC section 5.1):

| Rung | Slugs |
| --- | --- |
| 1. Last move forced because the king is in check | `pawn-check` |
| 2. Captures with uncapture | `knight-taken`, `bishop-taken`, `knight-trade` (Mode B) |
| 3. Promotion, en passant, castling | `underpromotion`, `promotion-capture`, `passing-pawn` (Mode B, en passant), `last-castled` (Mode B, castling) |
| 4. Most candidate un-moves create an impossible check | `nothing-hidden`, `seventh-heaven` |

Mode A: `pawn-check`, `knight-taken`, `bishop-taken`, `underpromotion`, `promotion-capture`, `nothing-hidden`, `seventh-heaven`. Mode B: `knight-trade`, `passing-pawn`, `last-castled` (two plies each).

## pawn-check

Position `rnbqkbnr/pppp1p2/7p/6p1/7P/4pPPN/PPPPPK2/RNBQ1B1R w kq - 0 6`.
Proof game: 1.h4 g5 2.f3 e5 3.g3 h6 4.Nh3 e4 5.Kf2 e3+.
White is in check from a pawn that has just arrived on e3; the only way to have given check is e4-e3. 5.Kf2 was legal because no black piece attacked f2 at that point; the pawn on e3 is the only black unit giving check, so it must have moved last.

## knight-taken

Position `r1bqk1nr/pppp1ppp/4p3/n7/3P4/P1bQ3N/1PP1PPPP/R1B1KB1R w KQkq - 0 6`.
Proof game: 1.a3 Nc6 2.d4 e6 3.Nc3 Na5 4.Qd3 Bb4 5.Nh3 Bxc3+.
Black's bishop took the knight on c3 with check. White has eight pawns, both bishops, both rooks and the queen, but only one knight (h3), so the captured piece was White's other knight and the uncapture is a white knight.

## bishop-taken

Position `rnbqkb1r/p1pp1ppp/7n/1p3P2/7P/N1PP4/PP1pP1P1/R2QKBNR w KQkq - 0 10`.
Proof game: 1.Nh3 Na6 2.Ng1 Nh6 3.c3 e5 4.f4 e4 5.d3 b6 6.Na3 e3 7.h4 Nb8 8.Bd2 b5 9.f5 exd2+.
The e-pawn walked to e3 and captured the bishop on d2 with check. The white light-square bishop is still on f1 and the dark-square bishop is the captured piece, so the uncapture is a bishop.

## underpromotion

Position `rnbq1Bnr/2ppk1pp/p3p3/1pb5/8/8/PP1P1PPP/RNBQKBNR b KQ - 0 8`.
Proof game: 1.c4 e6 2.c5 Bxc5 3.e3 b6 4.e4 a6 5.e5 f6 6.exf6 b5 7.f7+ Ke7 8.f8=B+.
White's c-pawn was captured on c5 (2...Bxc5) and the e-pawn promoted via f6-f7-f8 to a third bishop, so White's eight pawns are accounted for: six on the board (a2, b2, d2, f2, g2, h2), the c-pawn captured and the e-pawn promoted. The new bishop stands on the dark square f8 beside White's original dark-squared bishop on c1, which is fine for a promoted piece. The promotion itself was a capture-free push to f8, so the unpromote has no uncapture.

## promotion-capture

Position `rnbRkbnr/p1pp1pp1/8/5p1p/1p6/1P1B4/P1PP2PP/RNBQK1NR b KQkq - 0 9`.
Proof game: 1.e4 b5 2.f4 e6 3.f5 exf5 4.e5 Ne7 5.e6 Ng8 6.e7 b4 7.b3 h6 8.Bd3 h5 9.exd8=R+.
The white e-pawn promoted by capturing Black's queen on d8 and became a rook. White has lost the f-pawn (captured on f5), so a ninth pawn is never needed. The black queen is the uncaptured piece, and the move is unpromote plus uncapture.

## nothing-hidden

Position `rnb2bnr/1pp5/p3kppp/1q1ppP2/2PPN1PP/1P2B2R/P3P3/RN1QKB2 b Q - 0 12`.
Proof game: 1.b3 e6 2.d4 d5 3.f4 h6 4.Nh3 Qd7 5.g4 g6 6.c4 Ke7 7.Ng5 a6 8.Ne4 e5 9.h4 Ke6 10.Rh3 Qb5 11.Be3 f6 12.f5+.
The white f-pawn gives check to the king on e6. Almost every other piece that could have moved last would have left Black in check before the move, so the check is what makes the answer unique. Rooks and king keep the queenside castling right (Ra1 and Ke1 never moved).

## seventh-heaven

Position `r1bqkbnr/4pp2/pp3np1/2p4p/4PQ2/1PN1B3/P1PpBPPP/R3KR2 w Qkq - 0 13`.
Proof game: 1.Nf3 g6 2.Ne5 d5 3.Nc4 h6 4.Nc3 Nd7 5.d3 b6 6.b3 dxc4 7.e4 Ndf6 8.Qd2 c5 9.Be2 a6 10.Rf1 h5 11.Qf4 cxd3 12.Be3 d2+.
A black pawn on d2 gives check to the king on e1. The pawn came from d3 (it captured nothing), and the white queen left d2 on move 11. White's kingside rook has moved (Rf1) but the Ra1 and king still hold queenside castling rights.

## knight-trade (Mode B, two plies)

Position `rnbqkbr1/1ppppppn/p7/8/8/2P5/PP1PPPPP/RNBQKB1R w KQq - 0 5`, goal "Black has all eight pawns".
Proof game: 1.Nh3 a6 2.c3 Nf6 3.Ng5 Rg8 4.Nxh7 Nxh7.
The last two plies are 4.Nxh7 (White's knight takes the h7 pawn) and 4...Nxh7 (Black's knight retakes). Taking both back restores the black h-pawn, so Black has eight pawns again. The verifier shows no other two-ply chain reaches eight black pawns.

## passing-pawn (Mode B, two plies, en passant)

Position `rnbq1bnr/1p2pkp1/p2P3p/2p2p2/P1B5/7N/1PPP1PPP/RNBQK2R b KQ - 0 7`, goal "a black pawn on d7".
Proof game: 1.e4 c5 2.Bb5 h6 3.Nh3 f5 4.e5 a6 5.a4 Kf7 6.Bc4+ d5 7.exd6+.
The last move is en passant (e5xd6) after Black's d7-d5. The d-pawn standing on d7 is reached only by undoing the en passant capture and then the double push. Undoing exd6 as a plain push d5-d6 instead leaves no black pawn that can reach d7 in one more take-back.

## last-castled (Mode B, two plies, castling)

Position `rnbqk2r/ppppppbp/6p1/8/8/5NPP/PPPPPPBn/RNBQ1RK1 w kq - 3 6`, goal "White can still castle kingside".
Proof game: 1.Nf3 Nf6 2.g3 g6 3.Bg2 Bg7 4.h3 Ng4 5.O-O Nh2.
The last two plies are 5.O-O and 5...Nh2. Castling rights only come back by un-castling, so the second take-back must undo O-O; the first must take the knight back from h2 to g4, because a knight on h2 attacks f1 and White could not have castled across an attacked square.

## Proof Game (T081)

Each position below is the end of a game of exactly N plies from the standard starting position, replayed in chess.js while the content file was generated, so it is reachable by construction. `pnpm puzzles:verify` runs a forward search from the starting position and proves the game is the only one of N plies that ends at the position (move order included). All three are original, found by randomised search over games whose side moves one piece or pawn at a time and kept only when the search found exactly one game.

| Slug | N | Position | Game |
| --- | --- | --- | --- |
| `four-steps` | 8 | `rnbqkbnr/ppp1pppp/4P3/8/8/3p4/PPPP1PPP/RNBQKBNR w KQkq - 0 5` | 1.e3 d6 2.e4 d5 3.e5 d4 4.e6 d3 |
| `two-promotions` | 10 | `rnbNkbnr/pp1p1ppp/8/8/8/8/P1P1PPPP/RNbQKBNR w KQkq - 0 6` | 1.d4 c5 2.d5 c4 3.d6 c3 4.dxe7 cxb2 5.exd8=N bxc1=B |
| `the-long-walk` | 14 | `rn1qkbnr/p1p2ppp/8/1n1N4/8/8/1P1PPPPP/RNB1KBNR w KQkq - 3 8` | 1.a4 d5 2.a5 d4 3.a6 d3 4.axb7 dxc2 5.bxc8=N cxd1=N 6.Nxe7 Nc3 7.Nd5 Nb5 |

- `four-steps` (short, no captures): two pawns walk up the board, one each. Every white move is the e-pawn, so the order is forced, and the same holds for Black's d-pawn.
- `two-promotions` (medium): the player must infer four captures (a pawn on e7, a queen on d8, a pawn on b2 and a bishop on c1 stand where something was taken), two promotions to undo and the pieces that come back.
- `the-long-walk` (14 plies, the longest): the same ideas as `two-promotions` over two more moves, with a promoted knight walking on. Castling rights stay as at the start in all three, so the forward replay confirms `KQkq` in each.

## the-lounge-game (The Snowed-In Case, step 5)

Position `rnb1k2r/1pp1qppp/3b1n2/p2P4/2PP4/1Q3p2/PP2KPPP/R1B2BNR w kq - 0 11`.
Proof game: 1.c3 e6 2.Qb3 e5 3.d3 d5 4.Nd2 Bc5 5.Ndf3 Qe7 6.e4 a5 7.exd5 Nf6 8.d4 e4 9.Ke2 Bd6 10.c4 exf3+, replayed move by move in chess.js while the file was composed.
The white king on e2 is in check twice, from the pawn on f3 and from the queen on e7, so the last move was the pawn leaving the e-file: had it come from g4 or f4, or had any other piece moved, the queen would already have been giving check with Black to move. It came from e4 by a capture. White has all eight pawns (the e-pawn stands on d5 after 7.exd5), both bishops, both rooks and the queen, but only one knight (g1), so the piece taken on f3 was the other knight. The king has moved, so White has no castling rights and the FEN gives none. Found by randomised search over short games ending in a black capture with check, kept because the verifier found one surviving retro move.

The first position composed for this step (6...Bxc3+ from b4, taking a knight) was dropped in review: its answer was the same move, square for square, as `knight-taken`.

## Lichess set (T216)

The `lichess-*` files are Mode A positions taken from real Lichess games (CC0 open database, October 2026), so each is reachable by construction and the game id in `meta.sourceNote` replaces the manual legality review above. They were found by `scripts/dev/curate-reverse-chess.ts`: the last move is a capture or promotion that gives check, the position has at least 12 pieces, and `puzzles:verify` finds exactly one surviving retro move. Difficulty is set by hand: queen promotions with double check 2, bishop, queen and pawn captures 3, en passant and underpromotion 4.

The set holds five mechanisms, so it is cut and released to keep one idea from sitting beside itself:

- **Cut to 20.** 41 positions passed the filters. 21 were dropped in review as the same deduction on the same geometry as a kept position or as a puzzle already on the shelf (a colour or wing mirror counts as the same): 7 queen promotions that uncover a rook or queen on the king's rank, 5 en passant captures from a rook file, 4 bishop promotions beside the king, 3 pawn captures of a knight and 2 bishop captures of a knight on c6. Two of them gave an existing answer away: `JLthHQVU` (exf3+, a knight taken, king on e2) is the answer of `the-lounge-game` square for square, and the two c6 captures mirror `knight-taken`. An earlier candidate (Bxc3+ from b4, a knight taken) was dropped for the same reason.
- **Released in four batches,** on 3, 10, 17 and 31 December 2026, each with at most one position per mechanism (the last has two pawn captures and two en passant captures, not next to each other). The titles are numbered in release order and the shelf sorts by title, so no two neighbours share a mechanism. No batch falls on 24 December, when `the-lounge-game` opens on the trail, and the one pawn capture with a discovered second check (`3hHpZV86`), the device of that step, waits for the batch after it.

## The Whole Story (T335)

Last moves that one move of looking back cannot settle. Each position ends the game in `meta.workings`, which `puzzles:verify` replays, so each is reachable by construction. Seven were found by random play. `visiting-hours` (T343) was composed, and its game written by hand.

**Every one holds without castling rights.** The solve page does not show them, so each certificate was run again with the rights removed and still leaves one move. The "no move before" positions found by random play fail this: they rest on a rook or king that has never moved. `visiting-hours` carries the idea one move further back and uses no rights.

| Slug | Idea | Key fact | Answer | Opens |
| --- | --- | --- | --- | --- |
| `second-post` | Captures counted | White's pawns have made two captures, which is everything Black has lost, so the bishop's move took nothing. | bishop e6-f7, nothing | 2027-01-01 |
| `morning-paper` | Captures counted | A capture from c5, en passant included, would be a third when Black has lost only two men. | pawn d5-d6, nothing | 2027-01-01 |
| `cold-tea` | An extra piece | Black has lost nothing, so the d-pawn, facing Black's d7 pawn, cannot have promoted. | bishop d2-e1, nothing | 2027-01-04 |
| `house-call` | An extra piece | The b5 pawn has used Black's one missing man, and a capture from e3 would need another lost by White. | pawn c3-d2, pawn | 2027-01-04 |
| `the-coat-stand` | Never left home | The f8 bishop was taken at home, so no White pawn has captured, yet White has two b-pawns. | pawn e6-e5, nothing | 2027-01-11 |
| `teatime-caller` | Never left home | The f1 bishop was taken at home, so a bishop on c2 would have been a ninth pawn's promotion. | queen d1-c2, nothing | 2027-01-11 |
| `last-orders` | Never left home | The h3 bishop must be the f1 one, so g2 was vacated before this move. | pawn g3-g4, nothing | 2027-01-11 |
| `visiting-hours` | No move before | A queen, rook or bishop on d8 would leave Black only a king move from f8, into a double check that no one move gives. | pawn e7xd8=Q, knight | 2027-01-18 |

### second-post

Position `rn1qk1nr/pb2bBPp/2p2P2/1p1pp3/1P6/P3P3/2PP1P1R/RNBQK1N1 b Q - 0 15`.
Proof game: 1. g4 g6 2. a3 d5 3. h4 b6 4. b4 e5 5. h5 Bd6 6. Bh3 f6 7. g5 c6 8. Bd7+ Kf7 9. Be6+ Kf8 10. e3 b5 11. hxg6 Bb7 12. g7+ Ke7 13. gxf6+ Ke8 14. Rh2 Be7 15. Bf7+.

1. Black's king on e8 is in check from the bishop on f7, so that bishop has just arrived, from e6, g6 or h5. From g6 or h5 it was aimed at e8 already, so it could only have come from there by taking whatever stood in the way on f7.
2. White still has all eight pawns, which began on eight different files. Two now share the f-file, on f2 and f6, and none is left on the h-file. That takes at least two captures.
3. Black has 14 men on the board, so only two have ever been taken, and White's pawns account for both. So the bishop on f7 took nothing: it came from e6.

### morning-paper

Position `rn2qbnr/pb1pk3/2pP4/1p2ppPQ/1P3P2/B3P3/P1P1N1P1/RN2KB1R b KQ - 0 11`.
Proof game: 1. b4 b5 2. d4 h6 3. e3 Bb7 4. h4 f5 5. f4 g5 6. d5 h5 7. hxg5 e5 8. Qxh5+ Ke7 9. Ba3 c6 10. Ne2 Qe8 11. d6+.

1. Black's king on e7 is in check from the pawn on d6, so it has just arrived: pushed from d5, or capturing from c5, perhaps en passant.
2. White's eight pawns now stand on a, b, c, d, e, f and twice on g, with none on the h-file. So one of them, the pawn on g5, has already captured once.
3. Had the pawn on d6 just come from c5, there would have been two pawns on the c-file and none on the d-file: a second capture. Taking on d6, en passant or not, would make a third.
4. Black has 14 men, so White can only ever have captured two. The pawn on d6 took nothing: it was pushed from d5.

### cold-tea

Position `1nbqk1nr/r2ppp2/1p4pp/p1p5/P3P1P1/R1P2P2/1P3K1P/1NBQbBNR w k - 0 11`.
Proof game: 1. e3 b6 2. f3 g6 3. g3 Bh6 4. a4 a6 5. e4 Bxd2+ 6. Ke2 c5 7. c3 h6 8. g4 a5 9. Ra3 Ra7 10. Kf2 Be1+.

1. White's king on f2 is in check from the bishop on e1, which has just come from d2: with all eight Black pawns on the board, it is not a new one. Black has all sixteen men, so no White pawn has ever captured, and each is still on its own file.
2. White has its queen, both rooks, both knights and both bishops. Anything the bishop took on e1 would be one piece more than that, so it would have to be a promoted pawn.
3. Only White's d-pawn is missing, and Black's pawn on d7 has never moved. A pawn that cannot capture can never get past it, so nothing was promoted. The bishop took nothing on e1.

### house-call

Position `rnbqkb1r/3p1ppp/5n2/pP2p1P1/4P3/3B1P1P/1PPp4/RNBQK1NR w KQkq - 0 10`.
Proof game: 1. e4 b6 2. a4 c5 3. f3 a5 4. g4 c4 5. h3 c3 6. g5 e5 7. Be2 Nf6 8. Bd3 b5 9. axb5 cxd2+.

1. White's king on e1 is in check from the pawn on d2. It cannot have been pushed, with White's bishop on d3, so it has just captured on d2, coming from c3 or e3.
2. From e3, Black would have had two pawns on the e-file, so one had captured already. Put the man taken on d2 back and White has all sixteen, so nothing had been taken. It came from c3.
3. White's pawns on b2 and c2 have never moved. The one on b5 needed one capture to get there from a2, and at least two from any other file. Black is missing only one man, so it is the a-pawn, and no other White pawn has captured.
4. A queen, rook, bishop or knight taken on d2 would be one more than White began with, so it would be the missing d-pawn, promoted. Black's pawn on d7 has never moved, and the d-pawn could not get past it without capturing. So the pawn took a pawn: cxd2.

### the-coat-stand

Position `rnb1k1nr/1ppp2p1/7p/p3pp2/1P1K1PP1/1P1P4/P3q2P/RNBQ1BNR w kq - 0 12`.
Proof game: 1. g4 a5 2. b3 h6 3. f4 e6 4. d3 Qh4+ 5. Kd2 Bb4+ 6. c3 Qe1+ 7. Ke3 Qf2+ 8. Ke4 Qg2+ 9. Ke5 Qxe2+ 10. Kd4 f5 11. cxb4 e5+.

1. White's king on d4 is in check from the pawn on e5. It was pushed from e6 or from e7, or it has just captured there from d6 or f6.
2. On d6 or f6 it would share a file with the pawn on d7 or f5, so a black pawn had already captured. But put the man taken on e5 back and White has all sixteen, so nothing had been taken before. The pawn on e5 took nothing: it moved straight.
3. Had it come from e7, Black's bishop that began on f8 could never have left, with e7 and g7 unmoved. It is gone, so a White piece took it at home. No White pawn could: taking on f8 means coming from e7 or g7.
4. That bishop is Black's only missing man, so then no White pawn has ever captured. But White has two pawns on the b-file, on b3 and b4. So the pawn on e5 came from e6.

### teatime-caller

Position `rnb1kbnr/p2pp1p1/2p5/1p3p1p/5P1P/PQPK4/1PqPP1P1/RNB3NR w kq - 0 10`.
Proof game: 1. c3 h5 2. a3 c6 3. f3 b5 4. f4 f5 5. Qb3 Qb6 6. h4 Qf2+ 7. Kd1 Qxf1+ 8. Kc2 Qd1+ 9. Kd3 Qc2+.

1. White's king on d3 is in check from the queen on c2, which has just come from d1, the only open line to c2. What is left to settle is whether it took something on c2.
2. White has all eight pawns, so none was ever promoted: every other White piece is one it began with. It took no pawn there, which would make nine. The queen is on b3 and both rooks and knights are on the board, so only a bishop is left.
3. The bishop on c1 is shut in behind b2 and d2. The other began on f1, shut in behind e2 and g2, so it never left: it is gone because it was taken there. No bishop was on c2, so the queen took nothing.

### last-orders

Position `r6r/6bp/pp1p3n/P1p1pppk/2P3PP/NP3P1B/3PP3/R1B1K1NR b KQ - 0 19`.
Proof game: 1. a4 g5 2. c3 b6 3. g3 d6 4. a5 f6 5. Qa4+ Nc6 6. Qxc6+ Bd7 7. b3 Bg7 8. Qxd7+ Kf8 9. f3 a6 10. h4 c6 11. Qxd8+ Kf7 12. Bh3 e5 13. Qf8+ Kg6 14. Na3 f5 15. Qf7+ Kh6 16. c4 c5 17. Qf6+ Kh5 18. Qh6+ Nxh6 19. g4+.

1. Black's king on h5 is in check from the pawn on g4, which has just arrived. White's own men stand on f3 and h3, so it did not capture: it moved up one square from g3, or two from g2.
2. White's bishop on h3 is on a light square, so it did not begin on c1. White still has all eight pawns, so it is not a promoted one either: it is the bishop that began on f1.
3. Had the pawn just left g2, neither e2 nor g2 would ever have moved, and the f1 bishop could never have got out. It is out, on h3. So the pawn on g4 came from g3.

### visiting-hours

Position `2NQk3/pppp1pBp/4pKp1/8/8/8/8/8 b - - 0 28`.
Proof game: 1. Nf3 e6 2. Nd4 Qh4 3. Nb3 Qxh2 4. Nd4 Qxh1 5. Nb3 Qxg2 6. Nd4 Qxf1+ 7. Kxf1 Nc6 8. Kg2 Nxd4 9. Kg3 Nxc2 10. Kg4 Nxa1 11. d4 Nb3 12. d5 Nd4 13. Na3 Nxe2 14. Nc4 Nc3 15. Nb6 Nxa2 16. Nxc8 Nc3 17. Nb6 Nxd1 18. Nxa8 Nxb2 19. Nb6 Nd1 20. Nc8 Nxf2+ 21. Kg5 g6 22. d6 Be7+ 23. dxe7 Nd3 24. Bb2 Nb4 25. Bxh8 Nf6 26. Bg7 Nc6 27. Kxf6 Nd8 28. exd8=Q+.

1. Black's king on e8 is in check from the queen on d8, which is next to it, so White's move gave that check. The queen's only empty neighbour along a line is e7, and from e7 it would already have been checking. So a pawn has just promoted on d8.
2. d7 and c7 hold Black pawns, so the pawn came from e7 by taking.
3. Suppose it took a queen, rook or bishop, and set that board with White to move. Every square next to d8 is occupied, so the piece did not just move. No Black pawn did: a7, b7, c7, d7, f7 and h7 are on their first squares, and the squares e6 and g6 could be reached from (d7, e7, f7; f7, g7, h7) are all occupied.
4. So Black's king moved, from f8. There it was checked by the pawn on e7 and the bishop on g7 at once. Both are next to f8, so neither check is a discovery, and no single White move brings both.
5. So it took a knight, which can have come from c6.

Candidates: e7xd8 promoting, taking a queen, rook, bishop or knight. The certificate (`certify(fen, 2)`, not cut short) removes the first three by having no history two moves back and leaves the knight. The position has no castling rights, so it is the same with them removed.

**Earlier publication (31 December 2026).** None found. YACPDB was searched by position (the whole board, colours reversed, and smaller cores of it, with shifts and mirrors); the Retrograde Analysis Corner only by web search. The Die Schwalbe PDB, whose `robots.txt` bars automated clients, was searched by a person for the five pieces other than the pawns, in both colours: no problems found (the control search was not confirmed).
