---
id: T336
title: "Spike: truly deep Reverse Chess positions. Find a legal game to a given position, compose original ones, and try a rule for cages that can never be opened"
milestone: M2
epic: E6
depends_on: [T328]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.1", "docs/research/deep-retro.md"]
skills: []
---

# T336: Spike: games for deep positions

## Context

Retro problems at their deepest ask for a chain of reasoning about the whole game. T328 set out to certify such positions. Its rules can: in four of twelve published "last move" problems they leave one answer, by looking one or two moves further back. What T328 did not have is a supply. Searching games, real and random, gives positions with one or two easy deductions, never the locked and crowded ones where the deep arguments live. T333 and T335 build a short set from what was found, as a way in.

Two things are missing, and this spike tests both:

1. **A game that reaches a given position.** The rules show that there is at most one last move. That there is one rests on the position being reachable, so every puzzle needs a legal game that ends there. Nobody has tried to find one for a position that was composed first.
2. **A rule for a cage that can never be opened.** Several of the eight problems the rules cannot settle rest on that argument.

The user wants the deep kind (2026-12-31). There is still no exception to the one-solution rule.

## The idea to test

The game does not have to be short, or the only one. It only has to be legal and end at the position. That should be a much easier search than a Proof Game (`proof-search.ts`), which counts every game of an exact length and stops at 16 plies.

A likely method is to work from both ends: take moves back from the position, putting captured pieces back and opening the cage, until the board is ordinary, then play forward from the start to that ordinary position. Neither half needs the shortest way. The implementer may choose another method.

## Scope

**In, in this order**

1. **A game finder**, as a script with its pure parts tested: a position in, a legal game out, replayed by chess.js from the starting position to exactly that placement and side to move. It reports failure within a budget and never claims that no game exists.
2. **Try it on the four published problems the rules already settle:** numbers 124, 130, 133 and 135 in `fixtures/deep-retro-classics.ts`. The game's last move must be the published one. Then try the other eight, whose last move the rules do not settle, for reachability only.
3. **If at least two of the four succeed, compose original positions.** Start from the features that make the four deep (a king deep in the enemy camp, pawns that have hardly moved, few pieces able to move), vary or build positions, keep those that `certify` leaves with one last move, and find a game for each. Report the yield, and how many different ideas there are.
4. **Try the cage rule.** State it exactly, argue why it is sound, and test it as T328 tested its rules: it must accept the true earlier position at every ply of the 1,000 committed games. Then say which of the eight it settles. A rule that cannot be shown to be sound is dropped, however many problems it settles.
5. **A research section**, "Deep positions, second look (T336)", in `docs/research/deep-retro.md`: the method, times and failures, every game found, the original positions with a certificate and a written proof each, the rule and its soundness, and a recommendation.
6. **The follow-up ticket**, drafted in the same PR if the recommendation is to build. It adds deep positions to the group T333 makes.

**Out**

- Anything in `content/` or `src/app/`, and any change to what `puzzles:verify` accepts.
- Publishing a published problem, or a close variant of one. They are test material. Using one on the site would need credit and probably permission, which is the user's decision.
- The fifty-move question. T328 showed that these rules cannot verify it. If the cage rule changes that, say so in the note and stop there.
- Unwind and Proof Game.

## Notes

- **Four days at most.** "No game was found for these positions, because…" is a complete result.
- **Test the answer in both directions.** T328's first reason for not building was wrong: its searches had filtered out the positions that mattered. Say what each search leaves out, and check a zero against a position built to succeed.
- **What counts as deep.** At least three deductions that depend on each other, or a look-ahead of two moves or more. A position that falls to one idea from T335's table is not deep, however crowded it looks.
- **Where the diagrams come from.** The twelve were read from rendered pages of one book. A misread square could make a position unreachable. If a search fails on one of them, check the diagram before blaming the method.
- **Difficulty for a reader matters too.** Write each proof so that a club player can follow it, and say which positions a strong solver would enjoy and which are only long.
- Outside tools for proof games exist, but they look for the shortest game and may not fit. If one is tried, treat its download as untrusted, keep it out of the repository, and check every game it gives with chess.js.
- At most three workers, and a time or position budget on every search.

## Acceptance criteria

- [ ] **AC1**: The finder's games are legal and end at the position asked for.
  - _Verify (unit):_ tests replay every game reported in the note with chess.js, and compare the last position's placement and side to move. A position that cannot be reached gives a failure, not a game.
- [ ] **AC2**: Each of the four published problems has a game that ends in the published move, or a stated reason why none was found.
  - _Verify (cli):_ the command and its output are in the note, with time and budget.
- [ ] **AC3**: Every original position in the note is certified and reachable, and is deep as defined above.
  - _Verify (unit):_ a test asserts one survivor for each, and replays its game.
  - _Verify (code):_ the reviewer works through three proofs by hand.
- [ ] **AC4**: The cage rule is sound on real games, or is dropped with the reason.
  - _Verify (unit):_ the soundness test covers it at every ply of the 1,000 games.
- [ ] **AC5**: The note says how many positions a build could count on, how many different ideas they hold, what each search leaves out, and ends in a recommendation. A follow-up ticket exists if it is to build.
  - _Verify (code):_ both are in the PR.
- [ ] **AC6**: Nothing players see changes.
  - _Verify (cli):_ `git diff --stat origin/main -- content src/app` is empty, and `pnpm puzzles:verify` exits 0.
- [ ] **AC7**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
