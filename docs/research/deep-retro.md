# Deep retrograde analysis: can the verifier certify and rate it? (T328)

Research only. Nothing here is registered, seeded, added to `content/` or used by `puzzles:verify`.

**Afterwards (2026-12-31):** the user chose the short set on three or four ideas that section 1 describes. T333 puts the rules in the verifier, and T335 is the set. T336 looks again for truly deep positions, by composing them and finding a game to each: section 11. It found one original one with a game, and games for all four published problems that the rules settle.

## 1. Recommendation

**Do not build the shelf yet. No follow-up ticket is drafted.** The rules are sound on every position tried and can certify deep positions. What is missing is a supply of *varied* ones that are reachable by construction.

- **The rules can go deep.** In four of twelve published problems they leave one last move, and look-ahead (rule 5) finishes all four, at k = 1 or 2 (section 7).
- **Ordinary play almost never reaches such positions.** The first four searches kept 376 positions, all settled one move back: 291 by counting pawn captures, 83 by promotion accounting, 2 by a shut-in piece. Look-ahead finished none of them. That describes those searches and not the rule: they ran it on only 12,748 of 195,371 positions (section 4).
- **A search aimed at look-ahead finds plenty, all with one idea.** Games in which both sides stay at home gave 64 positions finished by look-ahead at k = 1 in 20 minutes on one core. The proofs chain two deductions. But in every one a pawn has just taken the last knight that could have moved (section 6, "Look-ahead positions"). A player who has solved one can answer the rest from the pawn that left its file.
- **Wider play did not add variety.** Letting other pieces out gave 3 more in 24 minutes, with the same idea.
- **The other kept positions are shallower still.** Section 6, numbers 1 to 9, are a checking pawn and one sentence: "it cannot have taken anything, because nothing is missing".
- **The fifty-move question cannot be verified** (section 9): the rules let an irreversible take-back stand three to five plies back, far short of the published bound, and searching every reversible history instead does not finish.

So there is enough for a shelf by count, with about three ideas in it: the capture count, the extra piece that needs a promotion, and the side with no earlier move. This is a judgement about variety and not a limit of the verifier. If a short set on those three ideas is wanted, the rules support it today.

**What would change the answer:** a source of original, reachable positions with the geometry of the published problems (a king deep in a camp whose pawns have hardly moved). Random play aimed at it gave none in 192 positions, although look-ahead removed 527 candidates there. (That trial and the wider play above were one-off variants of `home`, run in review and not kept as scripts.) The untried way is to compose the position first and then find a proof game to it. The proof-game half is the hard part, since Proof Games (T081) are searched only up to 16 plies. A second would be a rule for "this cage can never be opened", which several of the failing problems need.

## 2. The rules

`src/puzzles/reverse-chess/deep-retro.ts`. A rule may reject a position only when no legal game from the start reaches it. A take-back is removed when the position it gives breaks a rule, so sound rules that leave one candidate prove it is the last move, given that the position is reachable.

| Order | Name in certificates | What it says | Why it is sound |
|---|---|---|---|
| 4 (run first) | `castling` | A right in the FEN needs king and rook at home. Both squares then count as never vacated | A right is lost for good when either moves |
| 1 | `pawn-captures` | A side's pawns, from distinct start files, need at least so many captures to stand where they do; that cannot exceed the number of enemy units gone. Pawns still on their start square block the way | A pawn changes file only by capturing, and each capture removes a different enemy unit. A pawn on its start rank has never moved |
| 2 | `cage` | A piece shut in by never-vacated squares never left. So another of its kind that cannot be a different original is promoted (pawns plus promoted at most eight), a shut piece that is absent was taken at home (which pawns may be unable to reach), and a king cannot stand outside what it can reach, which excludes squares a never-moved enemy pawn attacks | The squares used as walls have been occupied, or attacked, since the start. Shut-in pieces are added only once proven by walls already proven |
| 3 | `promotion` | Every officer is one of the seven originals, or one start file's pawn walked to a promotion square from which it could reach where it stands. The cheapest such assignment, pawns included, must fit the captures | Each pawn gives at most one piece. Walks and moves ignore every temporary obstacle, so costs are never overstated |
| 5 | `no-earlier-move` | A position is rejected when no chain of k earlier moves, each leaving a position that passes rules 1 to 4, leads into it (k = 1, 2, 3) | A reachable position other than the start has a real predecessor. A search that runs out of its position budget keeps the candidate |

Limits, stated because each only makes the rules weaker: the enemy pawns that must pass each other on one file are not accounted; captures are not tied to the colour of square or to which unit was taken; a piece that can only shuffle inside a pocket is not a wall.

## 3. Soundness

At every ply of a real game, every rule must accept the true prior position. At every few plies the engine must also build that take-back, and at some of them rule 5 must accept it too.

Committed test (`deep-retro-sound.test.ts`): 1,000 games from Lichess October 2026 (the T216 file and time-control filter, every 60th game), moves only, in `fixtures/t216-games.txt` (CC0, 330 KB, no headers or names). It runs in four batches, 14 to 30 s in all on a quiet machine (110 s inside a full unit run at a load of about 60). That is about 1% of the `unit` project's CPU time and well short of its slowest files, so it does not lengthen the run.

Larger runs after the last rule change (`scripts/dev/deep-retro-sound.ts`):

| Source | Games | Plies | Take-backs built | Looked back (k = 1 to 3) | Rejections |
|---|---|---|---|---|---|
| Lichess, every 3rd game of three minutes or more, 1st half | 10,000 | 673,481 | 160,858 | 22,171 | 0 |
| the same, 2nd half | 10,000 | 677,128 | 161,740 | 22,319 | 0 |
| Random play, 35% of moves drawn from captures and promotions | 1,000 | 177,957 | 42,360 | 6,510 | 0 |

The yield searches also check that the move actually played is never removed: 0 cases in more than 200,000 positions.

One rule was strengthened during the spike (the king barred from squares that never-moved pawns attack). All soundness and yield numbers here were measured after that change.

## 4. Yield

```
pnpm tsx scripts/dev/deep-retro-games.ts oct.pgn 20000 3 > big-games.txt
pnpm tsx scripts/dev/deep-retro-yield.ts forcing big-games.txt 30 forcing.jsonl
pnpm tsx scripts/dev/deep-retro-yield.ts lichess big-games.txt 30 quiet.jsonl
pnpm tsx scripts/dev/deep-retro-yield.ts steered 1 30 steered.jsonl
pnpm tsx scripts/dev/deep-retro-yield.ts tight 7 20 tight.jsonl
MAX_FOR_DEPTH=999 pnpm tsx scripts/dev/deep-retro-yield.ts home 1 2 home-1.jsonl      # and seeds 11 and 12, 9 minutes each
```

`oct.pgn` is the first 60 MiB (compressed) of `lichess_db_standard_rated_2026-10.pgn.zst`, about 192,000 games. One core each, three at a time, on a shared machine with load above the core count for part of the time, so rates are low estimates.

| Source | What it reads | Games | Positions tried | One move under the current rules | Kept only with the new rules | Kept / min | Minutes |
|---|---|---|---|---|---|---|---|
| forcing | captures and promotions that give check (T216's filter) | 20,000 (all of them) | 34,706 | 24 | 7 | 0.4 | 16.4 (input ran out) |
| lichess | every 4th ply of the rest | 2,439 | 36,052 | 58 | 0 | 0 | 30 |
| steered | random play with wall pawns frozen and captures preferred: checks, and thin boards | 3,132 | 84,299 | 99 | 22 | 0.7 | 30 |
| tight | short random games that trade little and check often: checks | 4,798 | 41,209 | 714 | 347 | 17.4 | 20 |
| home | short random games of knight and pawn moves: positions where the side to move has no take-back of its own. Look-ahead has no survivor cap | 3,346 | 6,989 | 9 | 65 | 3.3 | 20 |
| composed | section 7. Reachability not replayed | 12 | 12 | 0 | 4 | | |

`steered` is what the ticket asked for (few pieces, blocked pawns) and gave only 22: thinning the board loosens the capture count. `tight` is the opposite, and shows why its yield is shallow: it works when nearly nothing has been taken. `home` was added in review, to test whether look-ahead can finish a proof from replayed play. It can: 64 of its 65.

Candidates removed, by the first rule that each breaks, over the first four sources (`home` separately):

| Rule | Candidates removed | Kept positions where it was the deepest rule needed | `home`: removed | `home`: deepest |
|---|---|---|---|---|
| castling | 76,093 | 0 | 5,951 | 0 |
| pawn-captures | 165,251 | 291 | 10,984 | 1 |
| cage | 39,529 | 2 | 36 | 0 |
| promotion | 218,154 | 83 | 22,315 | 0 |
| no-earlier-move | 379 | 0 | 12,196 | 64 |

**What the searches filter out.** Each of the first four considers only some positions: checks with a capture or promotion (forcing), checks and thin boards (steered), checks (tight), and every fourth ply (lichess). A published last-move problem is usually not a check. Look-ahead was then skipped wherever more than 8 candidates survived the other rules, so it ran on this many:

| Source | Positions with two or more local candidates | Look-ahead ran on |
|---|---|---|
| forcing | 34,682 | 2,255 |
| lichess | 35,994 | 155 |
| steered | 84,200 | 1,611 |
| tight | 40,495 | 8,727 |

So their zero for look-ahead supports "ordinary play with these filters does not produce such positions" and nothing wider. The certified counts are not affected, because a skipped position is never counted as kept, but the yields are lower bounds.

### Time per position

Milliseconds. "Rules" is the whole certificate without look-ahead: the current verifier's enumeration plus rules 1 to 4. k = 1, 2, 3 are the further cost of each depth, on positions with 2 to 8 survivors.

| Source | Rules | k = 1 | k = 2 | k = 3 |
|---|---|---|---|---|
| forcing | 22 | 8 | 12 | 18 |
| lichess | 49 | 15 | 18 | 25 |
| steered | 16 | 7 | 12 | 17 |
| tight | 18 | 7 | 9 | 13 |
| forcing, no cap (1,736 positions, every one looked back) | 20 | 30 | 103 | 133 |

The first four rows skip look-ahead when more than 8 candidates survive the single-position rules (32,420 of 34,682 forcing positions). The last row is a check on that cap: with no cap, 41 candidates fell to look-ahead and no position was kept by any rule. At the capped yield about 0.4 would be expected in that many positions, so the sample is **too small to show that the cap loses nothing**. A second uncapped run, of 227 steered positions, also kept none. Look-ahead is affordable at k = 3. In ordinary play it seldom helps, because most positions have some history, however odd. In `home` it is what finishes the proof, always at k = 1; k = 2 and 3 added none there. The position budget (1,500 per depth in the searches, 20,000 in certificates) was never exhausted.

## 5. "Last N single moves"

A chain of N forced take-backs is N certificates, each on the prior of the one before. Measured with `scripts/dev/deep-retro-chains.ts` over the twenty of section 6, the 64 `home` positions and the twelve of section 7: **88 positions have a forced last move, and none has a forced second one.**

Design only. `goalChains` cannot express this as it stands: it needs a goal predicate and counts every chain that reaches it. A kind `forced_retraction` would have no parameters (a `reverse_chess_goals` row, no subtype row, like `initial_position`), `verify` would require at each of the N steps that `certify` leaves one survivor and that it is the authored one, and `check` would compare the chain with the authored one. It should not be built while no position has N above 1.

## 6. Twenty kept positions, with their proofs

All are from the searches, so each is reachable: `fixtures/deep-retro-kept.json` holds the game that reaches it, and `deep-retro-kept.test.ts` replays it, asserts that the current verifier finds two or more last moves and that the new rules leave exactly the one played. Chosen by `scripts/dev/deep-retro-proofs.ts`, spread over rule and source, one per answer move, ordered by the difficulty score (section 8). The proofs are generated from the certificate.

The twenty come from the first four searches. The `home` positions follow them.

A pawn whose own file is closed must capture to get past. A file is closed by a pawn still on its start square, or by a king or rook that a castling right shows has never moved (e1 in number 12, e8 in number 13). "At best from the e-file, with 1 capture" counts the cheapest way round.

"Before it" means on the board as it stood before the move in question, so with any taken piece put back.

### 1. White to move (tight, score 11)

`1nb2b1r/1p2kp2/r2p2Pn/p1pP2P1/P1P1p2p/4PK1P/1P6/RNB2QNR w - - 0 18`

```
8  . n b . . b . r
7  . p . . k p . .
6  r . . p . . P n
5  p . p P . . P .
4  P . P . p . . p
3  . . . . P K . P
2  . P . . . . . .
1  R N B . . Q N R
   a b c d e f g h
```

**Answer:** Black has just played pawn e5 to e4 (e4+). The local rules allow 2 last moves; the certificate removes 1. Deepest rule: pawn-captures.

- Not pawn f5 to e4 taking a bishop: before it, Black's pawns would need at least 1 capture (f5 (from the e-file, 1)), but White has lost none.

### 2. Black to move (tight, score 11)

`1nb2bnr/5kpp/3rp1PP/p1ppPp2/2p2P2/P3B3/8/RN1Q1KNR b - - 0 25`

```
8  . n b . . b n r
7  . . . . . k p p
6  . . . r p . P P
5  p . p p P p . .
4  . . p . . P . .
3  P . . . B . . .
2  . . . . . . . .
1  R N . Q . K N R
   a b c d e f g h
```

**Answer:** White has just played pawn g5 to g6 (g6+). The local rules allow 2 last moves; the certificate removes 1. Deepest rule: pawn-captures.

- Not pawn h5 to g6 taking a queen: before it, White's pawns would need at least 1 capture (h5 (from the g-file, 1)), but Black has lost none.

### 3. Black to move (tight, score 11)

`2b1k2r/rp1p1Ppp/1qn1p3/pp6/PbP3PP/3P4/R3pPK1/1NBQ2NR b k - 0 15`

```
8  . . b . k . . r
7  r p . p . P p p
6  . q n . p . . .
5  p p . . . . . .
4  P b P . . . P P
3  . . . P . . . .
2  R . . . p P K .
1  . N B Q . . N R
   a b c d e f g h
```

**Answer:** White has just played pawn f6 to f7 (f7+). The local rules allow 2 last moves; the certificate removes 1. Deepest rule: pawn-captures.

- Not pawn g6 to f7 taking a knight: before it, White's pawns would need at least 2 captures (g4 (from the e-file, 2)), but Black has lost none.

### 4. White to move (tight, score 11)

`2b2bnr/r1n1Q3/2k1pP2/pp1p2p1/P2P1PP1/1PN4p/2Pp3P/1RB1KB1R w K - 0 22`

```
8  . . b . . b n r
7  r . n . Q . . .
6  . . k . p P . .
5  p p . p . . p .
4  P . . P . P P .
3  . P N . . . . p
2  . . P p . . . P
1  . R B . K B . R
   a b c d e f g h
```

**Answer:** Black has just played pawn d3 to d2 (d2+). The local rules allow 2 last moves; the certificate removes 1. Deepest rule: pawn-captures.

- Not pawn e3 to d2 taking a knight: before it, Black's pawns would need at least 1 capture (e3 (from the f-file, 1)), but White has lost none.

### 5. White to move (tight, score 11)

`2bqkbr1/r2nn3/2p3PP/p1P2p2/PQ1p1P2/1P1P4/3pP3/R1B1KBNR w KQ - 0 21`

```
8  . . b q k b r .
7  r . . n n . . .
6  . . p . . . P P
5  p . P . . p . .
4  P Q . p . P . .
3  . P . P . . . .
2  . . . p P . . .
1  R . B . K B N R
   a b c d e f g h
```

**Answer:** Black has just played pawn e3 to d2 taking a knight (exd2+). The local rules allow 2 last moves; the certificate removes 1. Deepest rule: pawn-captures.

- Not pawn c3 to d2 taking a knight: before it, Black's pawns would need at least 1 capture (c3 (from the b-file, 1)), but White has lost none.

### 6. White to move (steered, score 11)

`r3kb2/1p2p1pr/p7/1p5p/3p1PK1/8/PPPPP1PP/1RBQ1BNR w - - 0 18`

```
8  r . . . k b . .
7  . p . . p . p r
6  p . . . . . . .
5  . p . . . . . p
4  . . . p . P K .
3  . . . . . . . .
2  P P P P P . P P
1  . R B Q . B N R
   a b c d e f g h
```

**Answer:** Black has just played pawn h6 to h5 (h5+). The local rules allow 2 last moves; the certificate removes 1. Deepest rule: pawn-captures.

- Not pawn g6 to h5 taking a knight: before it, Black's pawns would need at least 2 captures (g6 (from the f-file, 1) and b5 (from the c-file, 1)), but White has lost none.

### 7. White to move (steered, score 11)

`r3kb2/1p2p1pr/p7/1p6/3p1P1p/6K1/PPPPP1PP/1RBQ1BNR w - - 0 19`

```
8  r . . . k b . .
7  . p . . p . p r
6  p . . . . . . .
5  . p . . . . . .
4  . . . p . P . p
3  . . . . . . K .
2  P P P P P . P P
1  . R B Q . B N R
   a b c d e f g h
```

**Answer:** Black has just played pawn h5 to h4 (h4+). The local rules allow 2 last moves; the certificate removes 1. Deepest rule: pawn-captures.

- Not pawn g5 to h4 taking a knight: before it, Black's pawns would need at least 2 captures (b5 (from the c-file, 1) and g5 (from the f-file, 1)), but White has lost none.

### 8. White to move (steered, score 11)

`rnbq1bnr/pppppkpp/8/5P2/2P2B2/3P2p1/PP2PKPP/R3QBNR w - - 0 12`

```
8  r n b q . b n r
7  p p p p p k p p
6  . . . . . . . .
5  . . . . . P . .
4  . . P . . B . .
3  . . . P . . p .
2  P P . . P K P P
1  R . . . Q B N R
   a b c d e f g h
```

**Answer:** Black has just played pawn g4 to g3 (g3+). The local rules allow 2 last moves; the certificate removes 1. Deepest rule: pawn-captures.

- Not pawn h4 to g3 taking a knight: before it, Black's pawns would need at least 2 captures (h4 (from the f-file, 2)), but White has lost none.

### 9. White to move (steered, score 15)

`2b2bnr/pp2kppp/8/3p4/N3p3/1PPK4/1P2PPPP/RNBQ1BR1 w - - 0 13`

```
8  . . b . . b n r
7  p p . . k p p p
6  . . . . . . . .
5  . . . p . . . .
4  N . . . p . . .
3  . P P K . . . .
2  . P . . P P P P
1  R N B Q . B R .
   a b c d e f g h
```

**Answer:** Black has just played pawn e5 to e4 (e4+). The local rules allow 6 last moves; the certificate removes 5. Deepest rule: pawn-captures.

- Not pawn f5 to e4 taking a queen, pawn f5 to e4 taking a rook, pawn f5 to e4 taking a bishop, pawn f5 to e4 taking a knight or pawn f5 to e4 taking a pawn: before it, Black's pawns would need at least 1 capture (f5 (from the e-file, 1)), but White has lost none.

### 10. White to move (tight, score 21)

`rnb1k1nr/1ppp2p1/7p/p3pp2/1P1K1PP1/1P1P4/P3q2P/RNBQ1BNR w kq - 0 12`

```
8  r n b . k . n r
7  . p p p . . p .
6  . . . . . . . p
5  p . . . p p . .
4  . P . K . P P .
3  . P . P . . . .
2  P . . . q . . P
1  R N B Q . B N R
   a b c d e f g h
```

**Answer:** Black has just played pawn e6 to e5 (e5+). The local rules allow 12 last moves; the certificate removes 11. Deepest rule: cage.

- Not pawn e7 to e5: before it, Black would have 8 pawns and 1 promoted piece, more than the eight pawns it began with. The originals from c8, d8 and f8 never left, being shut in by unmoved pieces, so a piece of their kind standing elsewhere is not one of them.
- Not pawn d6 to e5 taking a queen, pawn d6 to e5 taking a rook, pawn d6 to e5 taking a bishop, pawn d6 to e5 taking a knight or pawn d6 to e5 taking a pawn: before it, Black's pawns would need at least 1 capture (d6 (from the e-file, 1)), but White has lost none.
- Not pawn f6 to e5 taking a queen, pawn f6 to e5 taking a rook, pawn f6 to e5 taking a bishop, pawn f6 to e5 taking a knight or pawn f6 to e5 taking a pawn: before it, Black's pawns would need at least 1 capture (f5 (from the e-file, 1)), but White has lost none.

### 11. White to move (tight, score 21)

`rnb1kbnr/p2pp1p1/2p5/1p3p1p/5P1P/PQPK4/1PqPP1P1/RNB3NR w kq - 0 10`

```
8  r n b . k b n r
7  p . . p p . p .
6  . . p . . . . .
5  . p . . . p . p
4  . . . . . P . P
3  P Q P K . . . .
2  . P q P P . P .
1  R N B . . . N R
   a b c d e f g h
```

**Answer:** Black has just played queen d1 to c2 (Qc2+). The local rules allow 2 last moves; the certificate removes 1. Deepest rule: cage.

- Not queen d1 to c2 taking a bishop: before it, White would have 8 pawns and 1 promoted piece, more than the eight pawns it began with. The originals from c1 and f1 never left, being shut in by unmoved pieces, so a piece of their kind standing elsewhere is not one of them.

### 12. Black to move (tight, score 33)

`1nb1kRnr/rp1p1pp1/3q3p/1Pp5/p7/4P2P/P1P2PP1/RNBQKBNR b KQk - 0 9`

```
8  . n b . k R n r
7  r p . p . p p .
6  . . . q . . . p
5  . P p . . . . .
4  p . . . . . . .
3  . . . . P . . P
2  P . P . . P P .
1  R N B Q K B N R
   a b c d e f g h
```

**Answer:** White has just played pawn e7 to f8 taking a bishop, becoming a rook (exf8=R+). The local rules allow 4 last moves; the certificate removes 3. Deepest rule: promotion.

- Not pawn e7 to f8 taking a queen, becoming a rook: before it, Black would have 2 queens, so one is a promoted pawn (at best from the e-file, with 1 capture). Black's pawns, promotions included, then need at least 1 capture, but White has lost nothing they could have taken.
- Not pawn e7 to f8 taking a rook, becoming a rook: before it, Black would have 3 rooks, so one is a promoted pawn (at best from the e-file, with 1 capture). Black's pawns, promotions included, then need at least 1 capture, but White has lost nothing they could have taken.
- Not pawn e7 to f8 taking a knight, becoming a rook: before it, Black would have 3 knights, so one is a promoted pawn (at best from the e-file, with 1 capture). Black's pawns, promotions included, then need at least 1 capture, but White has lost nothing they could have taken.

### 13. White to move (tight, score 33)

`1nbqkbnr/rppp3p/p3p3/6p1/1P6/2PP1P2/P2p2PP/R1BQKBNR w k - 0 9`

```
8  . n b q k b n r
7  r p p p . . . p
6  p . . . p . . .
5  . . . . . . p .
4  . P . . . . . .
3  . . P P . P . .
2  P . . p . . P P
1  R . B Q K B N R
   a b c d e f g h
```

**Answer:** Black has just played pawn e3 to d2 taking a knight (exd2+). The local rules allow 5 last moves; the certificate removes 4. Deepest rule: promotion.

- Not pawn e3 to d2 taking a queen: before it, White would have 2 queens, so one is a promoted pawn (at best from the e-file, with 1 capture). White's pawns, promotions included, then need at least 1 capture, but Black has lost nothing they could have taken.
- Not pawn e3 to d2 taking a rook: before it, White would have 3 rooks, so one is a promoted pawn (at best from the e-file, with 1 capture). White's pawns, promotions included, then need at least 1 capture, but Black has lost nothing they could have taken.
- Not pawn e3 to d2 taking a bishop: before it, White would have 3 bishops, so one is a promoted pawn (at best from the e-file, with 1 capture). White's pawns, promotions included, then need at least 1 capture, but Black has lost nothing they could have taken.
- Not pawn e3 to d2 taking a pawn: before it, White's pawns would need at least 1 capture (d3 (from the e-file, 1)), but Black has lost none.

### 14. Black to move (steered, score 33)

`rn1Qkbr1/2pppppp/p5n1/8/P1P5/8/1P1PPPPP/RNB1KBR1 b Qq - 0 9`

```
8  r n . Q k b r .
7  . . p p p p p p
6  p . . . . . n .
5  . . . . . . . .
4  P . P . . . . .
3  . . . . . . . .
2  . P . P P P P P
1  R N B . K B R .
   a b c d e f g h
```

**Answer:** White has just played queen c8 to d8 taking a queen (Qxd8+). The local rules allow 4 last moves; the certificate removes 3. Deepest rule: promotion.

- Not queen c8 to d8 taking a rook: before it, Black would have 3 rooks, so one is a promoted pawn. No pawn has a road to a promotion square from which that piece could have reached where it stands.
- Not queen c8 to d8 taking a bishop: before it, The Black bishop on d8 cannot be an original one (those are shut in, or on the other square colour), so it is a promoted pawn. No pawn has a road to a promotion square from which that piece could have reached where it stands.
- Not queen c8 to d8 taking a knight: before it, Black would have 3 knights, so one is a promoted pawn (at best from the b-file, with 2 captures). Black's pawns, promotions included, then need at least 2 captures, but only 1 piece of White's can have fallen to them.

### 15. Black to move (tight, score 33)

`rnBq1b1r/ppp1n2p/4k1p1/P5p1/1P6/8/2PPP1PP/RNBQKB1R b KQ - 0 11`

```
8  r n B q . b . r
7  p p p . n . . p
6  . . . . k . p .
5  P . . . . . p .
4  . P . . . . . .
3  . . . . . . . .
2  . . P P P . P P
1  R N B Q K B . R
   a b c d e f g h
```

**Answer:** White has just played pawn d7 to c8 taking a bishop, becoming a bishop (dxc8=B+). The local rules allow 4 last moves; the certificate removes 3. Deepest rule: promotion.

- Not pawn d7 to c8 taking a queen, becoming a bishop: before it, Black would have 2 queens, so one is a promoted pawn (at best from the d-file, with 2 captures). Black's pawns, promotions included, then need at least 3 captures, but only 1 piece of White's can have fallen to them.
- Not pawn d7 to c8 taking a rook, becoming a bishop: before it, Black would have 3 rooks, so one is a promoted pawn (at best from the d-file, with 2 captures). Black's pawns, promotions included, then need at least 3 captures, but only 1 piece of White's can have fallen to them.
- Not pawn d7 to c8 taking a knight, becoming a bishop: before it, Black would have 3 knights, so one is a promoted pawn (at best from the d-file, with 2 captures). Black's pawns, promotions included, then need at least 3 captures, but only 1 piece of White's can have fallen to them.

### 16. White to move (tight, score 34)

`1nbqk1nr/r2ppp2/1p4pp/p1p5/P3P1P1/R1P2P2/1P3K1P/1NBQbBNR w k - 0 11`

```
8  . n b q k . n r
7  r . . p p p . .
6  . p . . . . p p
5  p . p . . . . .
4  P . . . P . P .
3  R . P . . P . .
2  . P . . . K . P
1  . N B Q b B N R
   a b c d e f g h
```

**Answer:** Black has just played bishop d2 to e1 (Be1+). The local rules allow 5 last moves; the certificate removes 4. Deepest rule: promotion.

- Not bishop d2 to e1 taking a queen: before it, White would have 2 queens, so one is a promoted pawn (at best from the d-file, with 1 capture). White's pawns, promotions included, then need at least 1 capture, but Black has lost nothing they could have taken.
- Not bishop d2 to e1 taking a rook: before it, White would have 3 rooks, so one is a promoted pawn (at best from the d-file, with 1 capture). White's pawns, promotions included, then need at least 1 capture, but Black has lost nothing they could have taken.
- Not bishop d2 to e1 taking a bishop: before it, White would have 3 bishops, so one is a promoted pawn (at best from the d-file, with 2 captures). White's pawns, promotions included, then need at least 2 captures, but Black has lost nothing they could have taken.
- Not bishop d2 to e1 taking a knight: before it, White would have 3 knights, so one is a promoted pawn (at best from the d-file, with 1 capture). White's pawns, promotions included, then need at least 1 capture, but Black has lost nothing they could have taken.

### 17. Black to move (forcing, score 34)

`r1b1nrk1/2q1pP1p/1p1p1npb/2pP4/2P5/pPBB1N2/P1QN1PPP/R3R1K1 b - - 0 16`

```
8  r . b . n r k .
7  . . q . p P . p
6  . p . p . n p b
5  . . p P . . . .
4  . . P . . . . .
3  p P B B . N . .
2  P . Q N . P P P
1  R . . . R . K .
   a b c d e f g h
```

**Answer:** White has just played pawn e6 to f7 taking a pawn (exf7+). The local rules allow 5 last moves; the certificate removes 4. Deepest rule: promotion.

- Not pawn e6 to f7 taking a queen: before it, Black would have 2 queens, so one is a promoted pawn (at best from the f-file, with 1 capture). Black's pawns, promotions included, then need at least 1 capture, but White has lost nothing they could have taken.
- Not pawn e6 to f7 taking a rook: before it, Black would have 3 rooks, so one is a promoted pawn (at best from the f-file, with 1 capture). Black's pawns, promotions included, then need at least 1 capture, but White has lost nothing they could have taken.
- Not pawn e6 to f7 taking a bishop: before it, Black would have 3 bishops, so one is a promoted pawn (at best from the f-file, with 2 captures). Black's pawns, promotions included, then need at least 2 captures, but White has lost nothing they could have taken.
- Not pawn e6 to f7 taking a knight: before it, Black would have 3 knights, so one is a promoted pawn (at best from the f-file, with 1 capture). Black's pawns, promotions included, then need at least 1 capture, but White has lost nothing they could have taken.

### 18. Black to move (forcing, score 34)

`r1bq1bnr/pppppk1p/2n3P1/7Q/8/3B4/PPPP1PPP/RNB1K1NR b KQ - 0 5`

```
8  r . b q . b n r
7  p p p p p k . p
6  . . n . . . P .
5  . . . . . . . Q
4  . . . . . . . .
3  . . . B . . . .
2  P P P P . P P P
1  R N B . K . N R
   a b c d e f g h
```

**Answer:** White has just played pawn f5 to g6 taking a pawn (fxg6+). The local rules allow 5 last moves; the certificate removes 4. Deepest rule: promotion.

- Not pawn f5 to g6 taking a queen: before it, Black would have 2 queens, so one is a promoted pawn (at best from the f-file, with 2 captures). Black's pawns, promotions included, then need at least 2 captures, but White has lost nothing they could have taken.
- Not pawn f5 to g6 taking a rook: before it, Black would have 3 rooks, so one is a promoted pawn. No pawn has a road to a promotion square from which that piece could have reached where it stands.
- Not pawn f5 to g6 taking a bishop: before it, Black would have 3 bishops, so one is a promoted pawn (at best from the f-file, with 2 captures). Black's pawns, promotions included, then need at least 2 captures, but White has lost nothing they could have taken.
- Not pawn f5 to g6 taking a knight: before it, Black would have 3 knights, so one is a promoted pawn (at best from the f-file, with 2 captures). Black's pawns, promotions included, then need at least 2 captures, but White has lost nothing they could have taken.

### 19. Black to move (forcing, score 34)

`r3kbnr/pppq3p/2n3B1/3Npb2/2P1p3/8/PPQP1PPP/R1B1K2R b KQkq - 0 10`

```
8  r . . . k b n r
7  p p p q . . . p
6  . . n . . . B .
5  . . . N p b . .
4  . . P . p . . .
3  . . . . . . . .
2  P P Q P . P P P
1  R . B . K . . R
   a b c d e f g h
```

**Answer:** White has just played bishop h5 to g6 taking a pawn (Bxg6+). The local rules allow 5 last moves; the certificate removes 4. Deepest rule: promotion.

- Not bishop h5 to g6 taking a queen: before it, Black would have 2 queens, so one is a promoted pawn (at best from the f-file, with 2 captures). Black's pawns, promotions included, then need at least 3 captures, but only 2 pieces of White's can have fallen to them.
- Not bishop h5 to g6 taking a rook: before it, Black would have 3 rooks, so one is a promoted pawn. No pawn has a road to a promotion square from which that piece could have reached where it stands.
- Not bishop h5 to g6 taking a bishop: before it, Black would have 3 bishops, so one is a promoted pawn (at best from the f-file, with 2 captures). Black's pawns, promotions included, then need at least 3 captures, but only 2 pieces of White's can have fallen to them.
- Not bishop h5 to g6 taking a knight: before it, Black would have 3 knights, so one is a promoted pawn (at best from the f-file, with 2 captures). Black's pawns, promotions included, then need at least 3 captures, but only 2 pieces of White's can have fallen to them.

### 20. White to move (forcing, score 34)

`rnb1k1nr/pppp1ppp/8/2b5/3P3q/2N3p1/PPP1PK1P/R1BQ1BNR w kq - 0 6`

```
8  r n b . k . n r
7  p p p p . p p p
6  . . . . . . . .
5  . . b . . . . .
4  . . . P . . . q
3  . . N . . . p .
2  P P P . P K . P
1  R . B Q . B N R
   a b c d e f g h
```

**Answer:** Black has just played pawn f4 to g3 taking a pawn (fxg3+). The local rules allow 5 last moves; the certificate removes 4. Deepest rule: promotion.

- Not pawn f4 to g3 taking a queen: before it, White would have 2 queens, so one is a promoted pawn (at best from the f-file, with 2 captures). White's pawns, promotions included, then need at least 2 captures, but Black has lost nothing they could have taken.
- Not pawn f4 to g3 taking a rook: before it, White would have 3 rooks, so one is a promoted pawn. No pawn has a road to a promotion square from which that piece could have reached where it stands.
- Not pawn f4 to g3 taking a bishop: before it, White would have 3 bishops, so one is a promoted pawn (at best from the f-file, with 2 captures). White's pawns, promotions included, then need at least 2 captures, but Black has lost nothing they could have taken.
- Not pawn f4 to g3 taking a knight: before it, White would have 3 knights, so one is a promoted pawn (at best from the f-file, with 2 captures). White's pawns, promotions included, then need at least 2 captures, but Black has lost nothing they could have taken.

### Look-ahead positions

Three of the 64 from `home`, with proofs written by hand. All three were reached by replayed games; the first is tested with its game in `deep-retro.test.ts`. The difficulty score and hand ranking of section 8 cover only the twenty. The formula would give these about 54 to 57, the highest of all, which overrates a repeated idea.

**A. White to move.** `r1bqkb1r/p1pppppp/n7/3p4/8/8/PPPPPPPP/R1BQKB1R w KQkq -`. Black has just played pawn c6 to d5 taking a knight. Candidates: 15 under the current verifier, 5 after rules 1 to 4, 1 after look-ahead at k = 1.

- White's eight pawns, king and rooks have never moved, and the pawns shut in the bishops and queen. Both knights are gone. So nothing now on the board can have made White's previous move, and Black's last move must have taken the piece that did: a knight.
- Black's d5 pawn began on b7, the only empty start square. Getting to the d-file took two captures, which accounts for both knights. So the last move was a pawn capture, and with c7 and e7 at home it went b7, c6, d5.

**B. White to move.** `rnbqkb1r/1ppppppn/1p4p1/8/8/8/PPPPPPPP/R1BQKB1R w KQkq -`. Black has just played pawn a7 to b6 taking a knight. Candidates: 21, then 5, then 1.

- White is at home without its knights, as in A, so Black's last move took a knight.
- Two black pawns have left their files: b6 came from a7 and g6 from h7, one capture each, which accounts for both knights. So the last move was one of those two captures.
- It was not h7xg6. The black knight now stands on h7 and could only have got there after the pawn left, so a move followed that capture.

**C. Black to move.** `r1bqkb1r/pppppppp/8/8/1P5N/N5P1/1PPPPPP1/R1BQKB1R b KQkq -`. White has just played pawn h2 to g3 taking a knight. Candidates: 25, then 8, then 1.

- Black is at home without its knights, so White's last move took a knight.
- White's b4 pawn came from a2 and its g3 pawn from h2, one capture each, which accounts for both knights. So the last move was one of those two captures.
- It was not the b-pawn's. If that pawn took on b3, it has moved on to b4 since. If it took on b4, it came from a3, where a white knight now stands, so the knight moved later. That leaves h2xg3.

## 7. Published problems

Twelve "Which was the last move?" problems, from Werner Keym, *Chess Problems Out of the Box* (e-book, <https://dieschwalbe.de/download/buecher/keym_OotB.pdf>), pages 38 to 40. Composer, source and year are as the book gives them; the original publications were not consulted. The diagrams were read from the rendered pages and are in `fixtures/deep-retro-classics.ts`. In every one, the book's move is among the verifier's survivors, which is evidence that the diagram was read correctly. `pnpm tsx scripts/dev/deep-retro-classics.ts 5 100000`.

The published question also asks who moved. The table gives the side; the last column tries the other side.

**What "passes" means here.** A certificate needs two facts: the position is reachable, and every other candidate is eliminated. Only the second was tested. The ticket asked for a proof game for each problem and none was written, so for these twelve reachability rests on publication. "Yes" means that the rules leave the published move as the only candidate. **By the test a shelf position would have to meet, none of the twelve passes.**

| No. | Composer | Source | Published last move | Survivors (current verifier, then new rules) | One candidate left | Other side to move |
|---|---|---|---|---|---|---|
| 124 | H. August, V. Onitiu, O. Brennert, N. Høeg, T. R. Dawson | Skakbladet 1924 | Kb4xSa3 | 6, 1 | **yes** | none survive |
| 125 | Niels Høeg | Skakbladet 1924 | Ba2xSb1 | 15, 7 | no | none survive |
| 126 | Theophilus Willcocks | Die Schwalbe 1978 | Bh7xRg8 | 16, 4 | no | 3 survive |
| 127 | Istvan Gajdos | "problem" 1957 | Ra8xQb8 | 9, 3 | no | 1 survives |
| 128 | Zdravko Maslar | "problem" 1957 | Rc8xQb8 | 22, 2 | no | none survive |
| 129 | Vojko Bartolovic, Rudolf Buljan | "problem" 1957 | Qf8xQd8 | 20, 2 | no | none survive |
| 130 | Harold H. Cross | Fairy Chess Review 1958 | b7xQa8=Q | 4, 1 | **yes** | none survive |
| 131 | Jan Mortensen | Fairy Chess Review 1958 | f7xQe8=R | 4, 3 | no | 5 survive |
| 132 | Werner Keym | Die Schwalbe 1979 | Bg8xQh7 | 10, 3 | no | 1 survives |
| 133 | Luigi Ceriani | "problem" 1951 | Kg8xQh8 | 11, 1 | **yes** | none survive |
| 134 | Werner Keym | Die Schwalbe 1980 | Ka8xQb8 | 8, 6 | no | 1 survives |
| 135 | Werner Keym | Die Schwalbe 1990 | Ke8xQf7 | 4, 1 | **yes** | none survive |

**The four with one candidate left** (124, 130, 133, 135) are shown to have at most one last move, and exactly one if they are reachable. Look-ahead finishes all four: 133 at k = 1, the others at k = 2. Without it they keep 5, 3, 11 and 3 candidates. A missing proof game would stop any of them being content, apart from their being published works. (Section 11 gives a game for each.)

**The eight that fail.** Raising the lookahead to k = 7, with no budget running out, removed one more candidate (no. 126, at k = 4) and nothing else, so each remaining wrong candidate has a history seven take-backs long. What each needs, going by the book where it says:

| No. | Wrong candidates left | What it would need |
|---|---|---|
| 125 | c3xb4 (five ways), a2xb1 taking a rook | The book calls it simple and gives no argument. A proof that those cages can never be opened |
| 126 | h7xg8 taking nothing, a bishop or a knight | The book gives the unlocking sequence for the rook, and no argument against the others |
| 127 | a8xb8 taking nothing or a knight | Unconfirmed: no argument given |
| 128 | c8xb8 taking a bishop | Unconfirmed: no argument given |
| 129 | f8xd8 taking a rook | The book: the white king cannot pass the black rook or leave the cage. A rule for a piece that walls a king in while only shuffling |
| 131 | unpromoting on e8 after taking a rook or knight | Unconfirmed: the book gives only the earlier moves |
| 132 | g8xh7 taking nothing or a rook | The book: the black rook is needed later as something to be captured. Accounting for what earlier take-backs will need |
| 134 | five other captures on b8 | The book: e7-e6 locks up the white king behind a rook that cannot reach h8. The same pocket rule as 129 |

## 8. Difficulty

Formula tried: `10 x (deepest rule: castling 0, pawn-captures 1, cage 2, promotion 3, look-ahead 4) + 10 x (depth k) + min(9, candidates removed by that deepest rule)`.

On the twenty it gives 11 to 34. The implementer's hand ranking, easiest first (numbers as in section 6): 1, 2, 4, 5, 9, 6, 7, 3, 8, 13, 12, 17, 16, 18, 20, 11, 14, 15, 19, 10. Rank correlation with the formula: **0.74** (ties averaged). The hand ranking is one reader's judgement, not a playtest.

Where they part: the two shut-in-piece positions (10, 11) are the hardest or near it by hand, because the solver must first notice which pieces never moved, but the formula ranks them below promotions. Counting candidates removed says little: five candidates that fall for one reason are one deduction. A better formula would count distinct reasons and weigh `cage` above `promotion`. With no shelf to order, it was not refined.

## 9. The fifty-move question

The question asks for a lower bound on the reversible moves at the end of every possible history. `scripts/dev/deep-retro-fifty.ts` searches back over reversible take-backs (no capture, pawn move or promotion) until a named irreversible one gives a position that holds rules 1 to 4 and has k earlier moves.

```
pnpm tsx scripts/dev/deep-retro-fifty.ts <sunyer|plaksin|plaksin-free> <max-states> [k]
```

The examples:

- **Julio Sunyer, 1930**, `8/3p2pK/1p1p2p1/b7/QP1N4/RPP4P/RBpPPP1p/b1Bk4 b - -`. **The FEN is unconfirmed, so every Sunyer result below is about this FEN and may not hold for the published problem.** No published diagram, source or solution for a 1930 Sunyer problem was found (Keym's book, the Retrograde Analysis Corner index, web search; the Schwalbe problem database needs a login). The FEN is as the ticket gives it, read from an image.
- **Nikita Plaksin, Shakhmaty v SSSR 1980**, special prize (Keym no. 437, page 140): `nB3RbN/1kppppq1/1p4p1/1P3p2/Bp3P1n/4PrbP/2PP1rP1/R3K3 w Q -`. White draws by castling, which proves king and rook never moved, and then the last fifty moves were reversible. The same diagram without the castling right serves as the third example: the bound no longer holds.

| Example | Published bound | First irreversible take-back the rules let stand (the same at k = 0, 4 and 8) | Reversible histories with no irreversible take-back |
|---|---|---|---|
| Sunyer (unconfirmed FEN), the bishop unpromotes on a1 | at least 50 White moves | 5 plies | over 4,000,000 positions at ply 28, still growing |
| Plaksin, f4 back to f3 | 50 moves counting 0-0-0 | 3 plies | over 4,000,000 positions at ply 21, still growing |
| Plaksin without the right | fewer than 50 | 3 plies | not run |

**It cannot be verified with these rules.** The search for the first irreversible take-back finishes at once, but at the wrong place: the position it gives is one the rules cannot show to be unreachable. Ruling it out needs the same "this cage can never be opened" argument as section 7, at every node. Searching the whole reversible set instead does not finish: it is past four million positions about a fifth to a quarter of the way to the 99 plies needed.

Sunyer's two halves, as the ticket asks, on the unconfirmed FEN:

1. *The last irreversible move was a1=B.* **Not shown.** Rules 1 to 3 account for the captures on the diagram, but they say nothing about the order of events: nothing here proves that every other pawn move, capture and promotion came first. That is a statement about time, and no rule in the list is one.
2. *White needed at least fifty moves after it.* **Not shown**, for the reason above. The search unpromotes after five plies.

For Sunyer the unconfirmed FEN is an added caveat: a misread square would change both results.

If it were ever built, the answer would be a number (moves without a capture or pawn move, `smallint` in a `reverse_chess_retro_answers` subtype keyed on puzzle) or a yes or no to "may Black claim a draw?", with the usual attempt table. No migration is proposed.

## 10. Other question kinds

Not built. The kept positions would suit "which piece is promoted?" (section 6, 12 to 20) and, for positions with a castled or caged king, "can White castle?". "Whose move is it?" suits the published problems, seven of which leave no candidate for the other side (section 7).

## 11. Deep positions, second look (T336)

T328 lacked two things: a game that reaches a composed position, and a rule for a cage that can never be opened. Both were built as spikes. Nothing here is used by `puzzles:verify`, the solver or any page.

### Recommendation

**Do not build a shelf from what is here: it is one position. Do pay for one short composing ticket, because the obstacle this spike was set up to test is gone.** Games can be found for deep positions. What is still missing is a number of good positions.

*(The first draft of this note said "do not build" because no original position had a game, and none could be found for 130, 135 or B. The review overturned that reason. B, 130 and 135 all have games, given below.)*

What is known:

- **All four settled published problems are reachable**, each by a legal game that ends in the published move: 124 and 133 by the finder, 130 and 135 from a plan written by hand.
- **There is one original deep position with a game**, B below. The verifier already on the site accepts it with its game and proof, with no change (`verify-whole-history.test.ts`).
- **The cage rule is sound and settles one of the eight** (number 128). It does not change the fifty-move question.

What is not known:

- **How many more there are.** The composer kept five boards in 57 minutes of one worker's time; four are unreachable and one is B. That run dropped every board with more than six candidates, which would have dropped published problems 128 and 133 themselves. A wider run in review kept nothing in 39 minutes. So the count is one in about an hour and a half, and one success is too few to give a rate.
- **How many ideas they would hold.** One is in hand.

**The next step, if deep positions are wanted:** one ticket, two days at most and about twenty hours of one worker, to compose with the wider filter, find a game for each board (finder first, then a plan by hand) and write the proofs. **Aim for four positions with at least three different ideas, and stop if the two days do not give them.** It may well fail: random boards have given one position so far. Boards built by hand around one named idea at a time (a pocket that shuts behind a king, a check no move could have given) are the better bet, with the composer's `check` as the judge. No engine or verifier work is needed. It is not drafted here, because whether one position and one idea are worth two more days is the user's decision.

**B could also be used on its own, now.** T335 dropped its fourth idea, "no move before", because every example leaned on castling rights that the page does not show. B is that idea taken one move further back, and uses no rights. Adding it to The Whole Story is a content change of an hour or two: a title, a date and the three-step proof below.

**What would change this advice.** Two or three more reachable positions with other ideas would make it a build. Twenty hours of the wider search with nothing new beside B would make it a plain no.

**Castling rights.** The solve page does not show them (found in T335), so a proof must not rest on them. Every position this section reports has `-` for castling, so its certificate is already the one with all rights removed:

| Positions | Castling rights in the FEN | One last move without rights | Depends on rights |
|---|---|---|---|
| Published 124, 130, 133, 135 | none | yes, the published move | no |
| Published 128 | none | yes, with the cage rule | no |
| Published 125, 126, 127, 129, 131, 132, 134 | none | no (unsettled for other reasons) | no |
| Original position B | none | yes | no |

Repeated in review: in none of the thirteen does a side have its king and a rook both on their starting squares, no candidate was removed by the castling rule, and no candidate is itself a castling move. This check is not part of `puzzles:verify`. **The site need not show rights for deep positions:** keep to positions whose proof does not use them, as the composer already does by writing none. Showing them would matter only for T335's "no move before" idea, and is that idea's decision.

### The game finder

`src/puzzles/reverse-chess/game-finder.ts`, run by `scripts/dev/deep-retro-find.ts`. It takes moves back from the position until the starting position stands on the board, so the game it finds is that line read forwards. It does not look for a short game, or the only one.

- **Moves back** come from `retro-board.ts`, a compact generator. At every ply of the 1,000 committed games it gives the move that was played, and on the twenty positions of section 6 it gives exactly the engine's list (`retro-board.test.ts`).
- **The order of search** is best first by a guess at the distance to the start: the cheapest way to seat every unit on a starting square, with a charge for pieces and pawns in the way. It is a guess and not a bound.
- **Two phases.** The first charges nothing for units still off the board, so it brings the others home and unlocks them. From a board that is nearly home a second search restores the rest.
- **Pruning.** A line is dropped when its position breaks one of the rules of section 2 (checked only after a capture or pawn move is taken back) or when its pawns can no longer all get home. Both are sound.
- **What it leaves out.** Positions already seen are kept as 52-bit hashes, so a collision can lose a line. Beyond 400,000 open lines the worse half is dropped. The second phase has its own small budget and is tried once for each pawn skeleton. So a failure says nothing about whether a game exists, and the finder never says that none does.

Every game it gives is replayed by chess.js (`gameEndsAt`), and compared with the position's placement and side to move. The games below are in `fixtures/deep-retro-found.json` and `game-finder.test.ts` replays them.

**A zero checked against positions built to succeed.** The twenty positions of section 6 are all reachable. `pnpm tsx scripts/dev/deep-retro-find.ts kept 5` (three settings, 5 s each):

```
found 18 of 20, median 96 ms
```

That is ordinary play, and says little about crowded camps with few units left. The better test is B, which was then known to be reachable from a game written by hand. `pnpm tsx scripts/dev/deep-retro-find.ts "2NQk3/pppp1pBp/4pKp1/8/8/8/8/8 b - - 0 1" 90 6 1` failed with seeds 1, 2 and 3, at 90 s each, and succeeded with seed 4 in 5 s (153 plies). **So a failure of a few runs is worth very little:** try all six settings before giving up, and then write a plan.

### Plans written by hand

`scripts/dev/deep-retro-plan.ts` fills in a game from a list of steps such as `"g1@h8 | g8"`: bring the knight of g1 to h8, taking what is there, while the knight of g8 fills Black's turns. A breadth-first search finds the moves of each step. A person supplies what the finder's guess lacks, which is the order: who leaves before a door shuts, and which unit is taken where. Number 135 takes 3 s to fill in and number 130 a minute. Working out each plan took under half an hour.

### The published problems

No one setting does best everywhere, so a run of the finder takes a seed, and seed n takes setting (n - 1) modulo six. A lucky order matters as much as time: number 133 fell in under a second to one seed and held out for 90 s against others.

**The four with a settled last move.** The game must end with the published move.

```
$ pnpm tsx scripts/dev/deep-retro-find.ts 124 90 1 1
{"target": "124", "seed": 1, "lengthWeight": 0.02, "noise": 2, "spread": 1, "weights": {"shut": 0}, "second": 3000, "found": true, "ms": 14121, "expanded": 39076, "plies": 114, "last": "b4:a3:n::"}
moves (UCI):
d2d3 b8c6 c1f4 c6b8 e1d2 a7a6 d2c1 a6a5 b1a3 a5a4 c1b1 b8a6 f4c1 b7b6 a3c4 a4a3 c4a3 a6b8 a3c4 a8a6 c4d2 b6b5
d2b3 b5b4 b3c5 b4b3 c5b3 a6a8 b3d2 a8a5 d3d4 a5a8 e2e4 a8a6 f1e2 a6a8 e4e5 c8b7 g2g4 b7g2 g4g5 g2f1 f2f4 f7f6
e5f6 e7e5 f4e5 d7d6 e2f1 d6e5 d4e5 h7h6 g5h6 e8f7 h6g7 g8f6 e5f6 f8g7 f6g7 f7g7 d2f3 g7f7 f3d2 a8a3 g1h3 f7e8
h3g1 a3c3 a2a4 c3a3 a1a2 a3a2 d1h5 e8f8 h5d1 h8h2 h1h2 f8e8 h2h7 b8d7 h7d7 e8d7 f1d3 d7e8 d3f1 c7c6 f1b5 c6b5
d2c4 b5b4 c4a3 b4a3 b2b3 a2b2 b1a1 a3a2 d1d8 e8d8 c1h6 d8e8 h6f8 e8f8 g1f3 f8e8 f3d2 e8d7 d2b1 d7c6 b1c3 c6c5
c3b1 c5b4 b1a3 b4a3
$ pnpm tsx scripts/dev/deep-retro-find.ts 133 90 1 4
{"target": "133", "seed": 4, "lengthWeight": 0, "noise": 8, "spread": 1, "found": true, "ms": 667, "expanded": 4850, "plies": 167, "last": "g8:h8:q::"}
moves (UCI):
g1h3 e7e6 h3g1 d8e7 g1f3 e7g5 f3g1 g5d8 g1f3 e8e7 f3e5 e7d6 e5f3 d6c6 f3e5 c6c5 e5c6 c5d5 c6e7 d5c4 e7c8 c4b4
c8d6 b8c6 d6f5 b4b5 f5d4 b5b6 d4b5 c6b8 h1g1 b6c6 g1h1 c6d5 b5d4 d5e4 d4f3 e4f5 f3d4 f5f6 h1g1 f6g6 d4f3 f8d6
g1h1 g6f6 f3e5 f6e7 e5c6 e7e8 c6e5 g8h6 e5f3 d8g5 f3d4 e8f8 d4c6 f8g8 h1g1 g5d8 c6d4 b8a6 d4f3 d8h4 f3d4 a8e8
g2g3 h4h3 g3g4 h3g2 g4g5 g2g5 f2f4 g5d8 g1g3 g8f8 e1f2 d6b4 g3h3 h6f5 f2e1 f5h4 f4f5 a6c5 d4f3 c5b3 f3g5 h4f5
g5e4 f5d4 e4g5 b3c1 e1f2 c1e2 a2a3 e2g1 a3a4 d4b3 a4a5 b3a5 h3a3 a5b3 h2h3 g1h3 g5h3 b3a1 a3a1 d8g5 b1c3 b4c3
b2b4 g5h4 f2e2 h4b4 e2f3 c3f6 f3g3 f8g8 g3f2 b4f4 f2e1 f4d6 f1e2 f6d8 e2f1 e8e7 f1d3 g8f8 d3e2 d6d4 h3f4 f8e8
f4g6 d4c3 d1c1 c3c2 d2d3 c2d3 g6f8 d3b3 e1f2 b3d1 f2g2 d1d6 g2h3 d6d5 h3h4 d5c6 c1c2 g7g6 c2c5 c6c5 e2b5 c5c4
h4g5 c4b4 g5h6 b4b5 a1a5 b5a5 h6g7 a5c5 g7h8 c5e5 h8g8 e5h8 g8h8
$ pnpm tsx scripts/dev/deep-retro-plan.ts 130
{"number": "130", "plies": 171, "last": "b7:a8:q:u:", "published": "b7:a8:q:u:"}
moves (UCI):
g1f3 g8h6 f3e5 h6g8 e5g6 g8h6 g6h8 h6g8 b1a3 g8h6 a3c4 h6g8 c4b6 g8h6 b6c8 h6g8 c8b6 a7b6 h8g6 g8h6 g6f4 h6g8 f4e6
g8h6 e6c5 b6c5 e2e3 b8c6 d1e2 c6a7 e2d3 a7c8 d3d6 c7d6 a1b1 c8a7 b1a1 a7c6 a1b1 d8a5 b1a1 a5b4 a1b1 b4g4 b1a1 g4h5
h1g1 a8a6 g1h1 e8d8 h1g1 d8c7 g1h1 c7b6 h1g1 a6a3 g1h1 a3d3 h1g1 b6b5 g1h1 b5c4 h1g1 c4d5 g1h1 d5e6 h1g1 e6f5 g1h1
d3d4 h1g1 d4h4 g1h1 h4h3 d2d3 h6g8 c1d2 g8h6 d2a5 h6g8 a5b6 g8h6 b6a7 h6g8 e1d2 g8h6 d2c3 h6g8 c3c4 g8h6 c4b5 c6b8
b5b6 b8c6 b6c7 c6b8 c7d8 b8c6 d8e8 c6b8 a7b6 b8c6 b6c7 c6a7 c7b8 a7c8 b8c7 h5g6 c7b8 g6g3 b8c7 g3h2 c7b8 h2g2 b8c7
g2f1 c7b8 f1f2 b8c7 f2e3 c7b8 e3d3 b8c7 d3c2 c7b8 c2b2 b8c7 b2a1 c7b8 f5e6 b8c7 e6d5 c7b8 d5c6 h1h2 c6b6 h2h1 a1b2
h1h2 b2a3 h2h1 a3a8 b8a7 b6c7 h1h2 h3b3 h2h3 b3b6 h3h4 b6c6 h4h5 b7b6 h5h4 a8b8 h4h5 h6g4 h5h4 g4e5 h4a4 e5c4 a4a5
c4a5 a2a4 a5b7 a4a5 b8a8 a5a6 a8b8 a6b7 b8a8 b7a8q
$ pnpm tsx scripts/dev/deep-retro-plan.ts 135
{"number": "135", "plies": 165, "last": "e8:f7:q::", "published": "e8:f7:q::"}
moves (UCI):
g1f3 g8h6 f3e5 h6g8 e5c4 g8h6 c4b6 h6g8 b6c8 g8h6 c8b6 h6g8 b6d5 g8h6 d5f4 h6g8 f4e6 g8h6 e6f8 h6g8 f8e6 g8h6 e6d4
h6g8 d4b3 h7h6 b1a3 g8f6 a3b5 f6d5 b5d6 e8f8 d6c8 f8g8 c8d6 g8h7 d6c8 h7g6 c8d6 g6h5 d6c8 d8g8 c8d6 g8h7 d6c8 h7f5
c8d6 f5h3 d6c8 h5g6 c8d6 g6h7 d6c8 h7g8 c8d6 g8f8 d6c8 f8e8 c8d6 e8d8 d6e8 d8c8 e8f6 b8a6 f6e8 a8b8 e8f6 a6c5 f6e8
c5a4 e8f6 a4b6 f6e8 b6a8 b3c5 d5b6 c5a4 b6d5 a4b6 a7b6 e8f6 h3g4 f6h7 g4f5 h7f8 f5f6 f8e6 f6g6 e6d8 g6h7 g2g4 h7g8
g4g5 d5f6 a1b1 h8h7 g5g6 g8h8 g6h7 h8g8 h7h8r g8h7 h8f8 f6g8 b1a1 f7f6 f2f3 h7h8 e1f2 h8h7 f2g3 h7f5 g3h4 f5a5 h4g4
a5a6 g4f5 a6a7 f5g6 a7a6 g6f7 a6a7 f7e8 a7a6 d8e6 a6a7 a2a4 a7a6 a4a5 a6b5 a5a6 b5c6 a6a7 c6d6 a7b8b d6e5 b8a7 e5h2
a7b8 h2h1 b8a7 h1f1 a7b8 f1f3 b8a7 f3e2 a7b8 e2d2 b8a7 d2d1 a7b8 d1c1 b8a7 c1c2 a7b8 c2b2 b8a7 b2a1 e6d4 a1d4 a7b8
d4d5 b8a7 d5f7 e8f7
```

**Four of four have a game.** The finder reached 124 and 133. It did not reach 130 or 135:

| No. | Finder runs | Search time | Nearest it came (take-backs still expected) | What the plan had to know |
|---|---|---|---|---|
| 130 | 19, 10 to 90 s | 880 s | 6 | The white king enters by b6 once the pawns of a7 and c7 have left and while b7 is at home; Black's king, rook and queen must be in place before b7-b6 shuts the door; the pawn then reaches b7 by taking there |
| 135 | 16, 20 to 90 s | 930 s | 4 | The bishop on a7 is a pawn that took on b8, and the rook on f8 a pawn that took on h7. A white knight must stand on d8 to shield the black king until White's own king reaches e8 |

So for these two the cause is known. The positions are reachable, the diagrams are consistent with that, and it was the finder that failed: its guess scores how far things stand from home and cannot plan an order. Some of its runs used earlier settings.

**The other eight, for reachability only** (any last move among those the rules leave):

```
pnpm tsx scripts/dev/deep-retro-find.ts <number> 20 8 1    # eight seeds of 20 s each, one worker
```

**None of the eight was reached** (125, 126, 127, 128, 129, 131, 132 and 134; 160 s each). Nearest: 131 at 2 take-backs, 126 at 6, 125 at 7, 134 at 11, 127 at 14, 132 at 15, 129 at 17, 128 at 20. Whether they are reachable is **not known**: publication suggests it and nothing here tests it. After 130 and 135, the finder's failure is the likelier explanation. No plan by hand was tried for them.

### Composed positions

`pnpm tsx scripts/dev/deep-retro-compose.ts <seed> <seconds> <out.jsonl> [bare|crowded]`. It builds boards in the shape of the four: black pawns mostly on their own rank, both kings on ranks 6 to 8, up to three black and three white men with them, Black to move. `crowded` also keeps most of White's army at home, so that little is missing. A board is kept when the rules, the cage rule included, leave one last move, and a wrong candidate needed two moves of look-ahead or the cage rule (the last column, before the check of the position itself described below).

| Shape | Seeds, seconds each | Built | Left with one last move | Deep |
|---|---|---|---|---|
| bare | 1 to 3, 150 | 75,332 | 8 | 1 |
| bare | 4 to 8, 420 | 299,298 | 24 | 4 |
| crowded | 1 and 2, 420 | 41,306 | 3 | 0 |

**What this search leaves out.** Fed the published problems directly (`deep-retro-compose.ts check "<FEN>"`), it kept 124, 130, 135 and B, and dropped 128 and 133:

- **Boards with more than six candidates after the cheap rules.** That limit dropped 128 and 133 before any deep rule looked at them. It is now 22, which lets both through. Run again in review with that limit (seed 21 for 540 s, seeds 31 and 32 for 900 s each), it built 56,829 boards and **kept none**: 32,232 broke a rule of section 2, 12,242 had no last move at all, 8,704 had more than 22 candidates left, 3,547 were left with several last moves, 96 had fewer than four candidates, 5 lost every candidate and 3 had one last move that was not deep. The wider search looks at about half as many boards a minute, so 39 minutes with nothing is not yet a finding either way.
- **Positions settled by looking one move back**, such as 133, even where the proof has three dependent steps. The tool cannot count steps, so it takes only look-ahead of two or the cage rule as "deep".
- **White to move**, as in 124; pieces outside ranks 6 to 8 in the `bare` shape; and more than three men of either side besides the kings and black pawns.
- **Boards whose look-ahead ran out** of 1,500 positions, and cages that need more than 500 states to remove a candidate.

So "one in about 416,000 boards" is a fact about this search. It is not evidence that deep positions are that rare.

**One original position, B:** `2NQk3/pppp1pBp/4pKp1/8/8/8/8/8 b - -`. White just played e7xNd8=Q+. `certify` leaves one last move at two moves of look-ahead, without running out of budget. A game of 55 plies, written by hand (its last ten plies found by a search) and replayed in `game-finder.test.ts`:

```
g1f3 e7e6 f3d4 d8h4 d4b3 h4h2 b3d4 h2h1 d4b3 h1g2 b3d4 g2f1 e1f1 b8c6 f1g2 c6d4 g2g3 d4c2 g3g4 c2a1 d2d4 a1b3 d4d5
b3d4 b1a3 d4e2 a3c4 e2c3 c4b6 c3a2 b6c8 a2c3 c8b6 c3d1 b6a8 d1b2 a8b6 b2d1 b6c8 d1f2 g4g5 g7g6 d5d6 f8e7 d6e7 f2d3
c1b2 d3b4 b2h8 g8f6 h8g7 b4c6 g5f6 c6d8 e7d8q
```

It was composed here. Whether someone published it before has not been checked.

**The other four can never be reached:**

| | Position | Why |
|---|---|---|
| A | `Rkb5/1ppp1p1p/p5pK/8/8/8/8/8 b - -` | the cage rule: the position itself is closed |
| C | `2kRKb2/pRpp1pp1/pR2p3/8/8/8/8/8 b - -` | the cage rule, once corrected in review, and by hand below |
| D | `5k2/pp1pRppK/4p3/2p5/8/8/8/8 b - -` | the cage rule: the position itself is closed |
| E | `kR5K/p1ppppp1/BpB4p/8/8/8/8/8 b - -` | the cage rule: every candidate is closed |

The composer had given the rule 500 states and asked it only about candidates. It now also asks about the position and about the survivor, with the full budget.

**C by hand.** How did the white king get to e8? It had to cross the sixth rank. The pawns on a7, c7, d7, f7 and g7 have never moved, and between them they guard b6, c6, d6, e6, f6, g6 and h6. That leaves a6. The pawn standing there came from b7, since a7 is still at home. While it was on b7 it guarded a6, and since it left it has stood on a6. So the king never crossed, and C cannot arise. The first draft offered C as a candidate worth trying.

**A is the warning.** It has a short and correct proof that only one last move is possible, and the game that would have to end with that move does not exist. Only the rook can have just moved, a7 to a8, since its check on b8 is new.

- It took no bishop: a8's only diagonal neighbour is b7, whose pawn has never moved.
- It took no queen or rook: Black would have had no move before (the piece on a8 and the king are walled in, the c8 bishop is shut, a pawn cannot come back to a7 past the rook, and g7-g6 is impossible because a pawn on g7 would have been checking the king on h6).
- It did not take nothing: Black's move before could only be Ka8-b8, and nothing White did before that can have checked a king on a8.

So it took a knight. But then the white rook stood on a7, shut in by the a6 and b7 pawns with the black king on b8 beside it, and nothing can ever have brought it there. The proof that rules out the other moves does not ask that question of the one that is left. A game does.

**The proof of B.** Black is in check from the queen on d8, so White has just given that check. The queen did not move there: only e7 was open to it, and from e7 it would already have been checking. So a pawn has just promoted, from e7 (d7 is occupied). What did it take on d8?

- Suppose a queen, rook or bishop. Put it on d8 and the pawn on e7, White to move. That piece cannot have just moved: c7, c8, d7, e7 and e8 are all occupied. No black pawn can have, since every square one came from is occupied. So Black's last move was the king, from f8.
- On f8 the king is in check from the pawn on e7 and from the bishop on g7 at once. White's move can have given only one of them: d6xe7 leaves a bishop that was already checking, and Bh6-g7 leaves a pawn that was already checking.

So it took a knight.

The proof rests on three steps, each needing the one before: the pawn promoted by taking, a queen, rook or bishop on d8 would have been frozen so the king moved, and a king on f8 would have had two checks that no single move gives. A club player can follow it, and a strong solver should enjoy the last step.

### The locked-cage rule

`src/puzzles/reverse-chess/locked-cage.ts`. **Statement.** Choose some of the units on the board and forget the rest. On that thinned board the sides take back moves in turn. A side may pass if it has a forgotten unit or one that could still be put back. A unit uncaptured by a take-back is forgotten at once. If no sequence of such take-backs brings every chosen unit to a square one of its kind began on, with White to move, then no legal game reaches the position.

**Why it is sound.** Take the take-backs of a real game, from the position back to the start, and leave the forgotten units out of each.

- A move of a forgotten unit changes nothing but the side to move: a pass, and the position it led to was legal.
- A move of a chosen unit is still allowed. Leaving units out only empties squares, so no path or destination is newly blocked.
- A sliding piece is taken to give check only from the next square, since a forgotten unit may have stood between. Every check the thinned board enforces was enforced by the real one.
- A king may castle back without its rook if the rook was forgotten. The squares the rook left and reached must be free of chosen units, and castling still may not start from, or pass through, a check from the next square, or be played while the other king is in one.
- A promoted piece on the last rank may go back to being a pawn there. An en passant capture forgets its victim, so nothing obliges the double step to be next; the real game's double step is then a pass.
- A pawn takes back a capture only while the other side still has a unit off the board to give.
- At the start every unit stands where one of its kind began, and White moves.

So the real game is a path of the thinned board that ends at home. A position is rejected only when the whole thinned space has been searched and holds no such end. A search that runs out of states keeps the position, so the budget only ever makes the rule weaker.

Which units to choose is a free choice, since the argument holds for any. `choices` tries the whole board, each end of it, and each of those without one kind of officer.

**A gap found in review.** The castling step did not test whether the other king was in check. That error only made the rule weaker, never unsound: it let a white king stand on f6 beside an unmoved g7 pawn while Black castled back, which is how C escaped. With the test added, C is rejected and the table below is unchanged.

**Tests** (`locked-cage.test.ts`), over the 1,000 committed games:

- at **every ply**, the real take-back of one choice of units (taken in turn) is a step of the thinned board, and the walk ends with all of them at home. This is the argument itself, run;
- `lockedCage` accepts one true position of every fourth game (250 in all, at varied depths) with 300 states a choice. Running the whole rule at every ply costs too much to commit; `pnpm tsx scripts/dev/deep-retro-cage.ts sound 10 1000 15` ran it on every tenth ply of the 1,000 games (6,716 positions, 1,000 states a choice) with no rejection. That is the rule as corrected.

**What it settles.** `pnpm tsx scripts/dev/deep-retro-cage.ts 20000`, on what the other rules leave with look-ahead to k = 2 (so a few more candidates than the k = 7 of section 7):

| No. | Wrong candidates before | Removed | Left |
|---|---|---|---|
| 125 | 6 | 0 | 6 |
| 126 | 4 | 0 | 4 |
| 127 | 4 | 0 | 4 |
| 128 | 1 | 1 | **0: settled** |
| 129 | 1 | 0 | 1 |
| 131 | 2 | 1 | 1 |
| 132 | 2 | 0 | 2 |
| 134 | 5 | 0 | 5 |

So one of the eight, number 128, and one candidate of 131. Why not the others: the book's arguments for 129 and 134 need a rook that walls a king in from a distance, which the rule ignores because something might have stood between. For 125 some choices run out of states. A sharper rule would have to prove which squares no forgotten unit can reach.

**The proof of 128.** White Ba8, Rb8, Kc7, Rf7. Black Ke8, Rd8, pawns b7, b6, c6, d7, e7, f6, g7. Black to move. The piece White has just taken on b8 is either a queen (the published answer) or a bishop. Suppose a bishop, and set the board before that move: white rook on c8, black bishop on b8, White to move.

1. The bishop on b8 is next to the king on c7 and gives check. It is White's turn, so Black has just moved, and only the bishop can have given that check: it came from a7.
2. In that position, and in any that comes before it, no pawn can have moved last: every square a pawn could have come from is occupied. Nor can the bishop on a8, shut in by b7.
3. The white king did not come from d6, where the e7 pawn would have been giving check since the start, nor from b8, where the bishop on a7 would have been giving check that no black move could have caused. When the white rook stands on b8 it could not have come from c8 either: the rook on d8 would have been checking it there, and no black move could have brought that rook to d8.
4. The rook on f7 did not come from f8, where it would have checked the king on e8. A black king on f8 is checked by that rook, which cannot just have moved there, so no earlier position has it there with Black to move next. The rook on d8 did not come from c8, nor the bishop on a7 from b8, since from there each would already have been checking the king on c7.
5. That leaves one white move, the other rook between b8 and c8, and a move by some man captured later. Neither changes anything else. So every earlier position has the bishop on a7, the rook on b8 or c8 and the rest as now, with one side or the other to move. The four lead only into each other. None is the start, so the bishop was never there, and the piece taken on b8 was a queen.

The closed set is eleven positions (`lockedCage` reports the count): the one supposed, these four and six dead ends. T328's look-ahead could not see this: the four lead into each other, so a history of any length exists, and only a search that remembers where it has been finds that it goes nowhere.

The rule changes nothing about the fifty-move question of section 9: its bound needs an order of events, and this rule only says that some positions have no past.

### How it is switched on

It is not. `certify` in `deep-retro.ts` is unchanged in behaviour and signature (its helper `assign` is now exported). `certifyWithCages` in `locked-cage.ts` runs `certify` and then the cage rule on what it left. Using it in the verifier is a one-line change of call, which this ticket did not make.

## 12. A last try at more deep positions (T342)

### Recommendation

**Publish nothing, and do not write another composing ticket.** Nothing qualified: every board with one deep last move that the search found turns on the idea of the position already published (section 11's B, "Visiting Hours"), and no hand-built board came down to one last move. The group keeps one deep position.

The search used under two of the twenty worker hours allowed, so this is not proof that no other idea exists. It does say that composing costs far more than it gives. If more boards are wanted, run the local search unattended, which costs machine time and nobody's attention, and look at the file later:

```
nice -n 15 pnpm tsx scripts/dev/deep-retro-climb.ts <seed> <seconds> found.jsonl
```

### What was tried

**A local search** (`scripts/dev/deep-retro-climb.ts`). It keeps the boards the look-ahead nearly settles and changes them a square or two at a time, where section 11's composer built each board afresh. One board in five has White just castled, and with two moves left it also tries the cage rule. It found boards with one deep last move within minutes, which the composer did about once an hour and a half.

**All of them are one idea.** Three were kept before that idea was excluded (`fixtures/deep-retro-searched.json`): two promotions to a rook on d8 that took a knight, and one rook stepping from d7 to d8 and taking a knight. In each, looking back only settles which piece was taken, and a knight is the answer because only it could have moved there just before. That is B's key fact with the pieces moved, which decision 2 excludes. The search now drops every board where only the taken piece is left to settle by looking back. Since then it has kept nothing, including two full runs of 15 minutes (seeds 61 and 62, 15,870 boards) that started from the hand-built boards below.

**Boards built by hand,** 34 of them, in four groups: a pocket that shuts behind a king, a check no ordinary move could give, en passant, and a position with no check where only one move leaves Black a move before. Each was judged with the verifier's rules, the cage rule and two moves of look-ahead.

| Result | Boards |
|---|---|
| Breaks a rule as set up | 7 |
| No last move at all | 5 |
| More than 22 last moves left by the position rules | 17 |
| Several left after look-ahead | 5 |
| One left | 0 |

The usual cause is the same: with few units on the board almost anything can be put back, and one more wall brings the position to no last move at all. This was one round of boards, with no second pass on the near misses beyond handing them to the local search as starting boards.

### Cost

Under two hours of one worker in all, on a machine with a load of 12 to 36, much of it paused for another measurement. A coding mistake in one version of the search made it reject every board for a while. Those runs are not counted, and the script now stops on such a mistake.

### What the searches leave out

- **White to move.** The colour-reversed boards are the same puzzles, so little is lost.
- **Boards shaped unlike section 11's.** New units are added on ranks 5 to 8, Black's pawns start near home, and a board with fewer than four last moves by the current rules is dropped.
- **Boards with more than 22 last moves** after the position rules.
- **Look-ahead past two moves or 800 positions,** and the cage rule except where exactly two moves are left, at 1,500 states.
- **Positions settled by looking one move back,** however long the proof. The tool cannot count steps.
- **Every position where only the taken piece is left to settle by looking back,** even one whose proof reaches that point by a different road. A person might judge such a road a new idea.
- **No game was looked for** for any board, since none passed the idea test.

No earlier-publication search was made, as there is no position to search for. No engine or verifier code changed.
