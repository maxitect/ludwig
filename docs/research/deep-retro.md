# Deep retrograde analysis: can the verifier certify and rate it? (T328)

Research only. Nothing here is registered, seeded, added to `content/` or used by `puzzles:verify`.

**Afterwards (2026-12-31):** the user chose the short set on three or four ideas that section 1 describes. T333 puts the rules in the verifier, and T335 is the set. T336 looks again for truly deep positions, by composing them and finding a game to each.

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

**The four with one candidate left** (124, 130, 133, 135) are shown to have at most one last move, and exactly one if they are reachable. Look-ahead finishes all four: 133 at k = 1, the others at k = 2. Without it they keep 5, 3, 11 and 3 candidates. A missing proof game would stop any of them being content, apart from their being published works.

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
