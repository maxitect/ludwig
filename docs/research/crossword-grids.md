# Crossword grid standards

Why: the open 11x11 grids were a "minefield" of crossings, and nothing stopped the fill repeating across crosswords. T158 sets one standard per shelf and has `puzzles:verify` enforce it. Grid shape only: every clue stays original (SPEC §10 decision 6).

## The three shelves

| Shelf | Size | Grid | Who it is for |
| --- | --- | --- | --- |
| Mini | 11x11 | Lightly blocked, every word has a free letter or two | A quick break |
| Quick | 13x13 | British blocked lattice, plain clues (definitions, short synonyms) | The Guardian Quick, Telegraph Quick, Radio Times special |
| Cryptic | 13x13 or 15x15 | The same lattice family, wordplay clues | Cryptic solvers |

"Quick" is the UK name for the non-cryptic crossword. The Times calls it Concise. American papers just call it "the crossword" because American grids are the open kind (every letter in two words).

## How a British blocked grid is built

- 180 degree rotational symmetry.
- A lattice: blocks sit on alternate rows and columns, so about half the letters of each word are checked and nobody has to guess a word from crossings alone. The Times rule is that each word has at least half its letters checked, with two unchecked letters in a row allowed but not at the start or end of a word. Only about half the squares are checked in a cryptic grid, where an American grid checks all of them.
- No two-letter words. The American convention agrees, and so do the British ones.
- No more than about a third of the cells black (the American rough limit is 16%, the British lattice sits near 28%; we cap at 40%).
- Every word at least three letters; word lengths varied; a 13x13 has about 24 to 30 entries and a 15x15 about 28 to 32.
- The white cells are one connected region ("all-over interlock").
- Across and down entry counts balance.
- No word twice in a grid, and no two words sharing a root (T135's rule).

## What we adopt

Thresholds live in `src/puzzles/crossword/standards.ts` (`GRID_STANDARDS`) and are enforced by `verifyCrossword`.

| Rule | Mini | Quick | Cryptic |
| --- | --- | --- | --- |
| 180 degree symmetry | yes | yes | yes |
| Shortest entry | 3 | 3 | 3 |
| Letters checked (share of white cells) | at least 60%, aim 60% to 75% | 30% to 60% | 30% to 60% |
| Entries | at most 32, aim 24 to 28 | aim 24 to 30 | aim 24 to 32 |
| Every entry has a checked and an unchecked letter | no | yes | yes |
| Black cells (share of the grid) | no cap | at most 40% | at most 40% |
| Connected white cells | yes | yes | yes |
| No repeated entry, no repeated root | yes | yes | yes |

Quick and Cryptic share the lattice family, so the two shelves look like one paper's crosswords. The Mini allows a fully open grid but the aim is the lighter lattice: a fully open grid checks every letter whatever the word count, so fewer words only means longer words. The only way to reduce crossings is blocks.

`pnpm content:audit-words` adds a library-wide rule: no answer of four or more letters is shared between two crosswords (a failure), and repeats between other word games are warnings.

## Daily Minis (T206)

A year of Minis cannot meet the library-wide rule against a general vocabulary, so it is windowed for dailies only:

- Two curated crosswords keep the old rule, whatever their dates.
- A daily and a curated crossword may not share an answer of four or more letters, whatever the date.
- Two dailies may not share one within 60 days of each other (a gap of 60 or fewer days fails, 61 passes).
- The anagram rule is unchanged: a dated anagram's answer stays out of any crossword daily within 7 days.

**The word list.** A daily Mini answers only with words of `content/crossword-words.txt`: 8,578 words of 3 to 9 letters, the SCOWL (2020.12.07) `english` and `british` lists at sizes 10 and 20, which are the words in nearly every dictionary, kept to those in `content/words.txt` (source and licence in the file's header and `content/words.COPYRIGHT`). Each line carries its SCOWL size, so a filler can prefer size 10. Size 35 was tried and left out: it holds entries such as "weer" and "assureds". Removed by hand as vulgar or loaded: abuse, arse, bastard, bomb, bugger, crap, damn, drug, drunk, genocide, heroin, idiot, kill, moron, murder, naked, racism, rape, sex, slave, suicide, terror, toilet and their forms. Removed as obscure, American or crosswordese, from the first fills: amp, baud, cant, coke, ergo, hes, hitherto, lest, megabyte, nun, opus, pence, perk, punt, scotch, sic, sine, sod, tome, unto, whence, wive and about 150 more (the file holds only what stayed). `pnpm puzzles:verify` fails a daily Mini with an answer outside the list.

**The filler** (`scripts/dev/fill-crossword.ts`) draws a half-turn symmetric block pattern for 11x11 that meets the Mini standard (22 to 30 entries, at least 62% of letters checked, entries of 3 to 9 letters), then fills it by backtracking with the most constrained slot first. Candidates are ordered by a seeded weighted shuffle: size 10 words eight times as likely as size 20, and inflected forms (plural, -ed, -ing) a seventh as likely and at most four to a grid. No word twice in a grid, no two sharing a root, and no entry that begins another (HID and HIDE). The driver `scripts/dev/fill-dailies.mts --from <date> --count <n> [--seed 2700]` fills every date in the range that has no daily crossword yet, writing skeletons (empty clues, difficulty from the number of size-20 entries: 8 or fewer is 1, 9 to 12 is 2, more is 3) to `.verification/dailies/`. For each date it avoids the curated crosswords' answers, the answers of four or more letters of dailies within 60 days, any 3-letter word used three times in that window (raised from twice in T207, see below), and the anagram answers within a week; the seed is the base plus the day's offset, plus 1000 until a pattern fills. The same seed, list and avoid set always give the same grid.

**Clue lint.** `verifyCrossword` rejects a clue that contains its answer or a word sharing its root (the `sharesRoot` rule: the same first four letters, or a plural stem). `puzzles:verify` also rejects any clue text used twice in the library (case and punctuation ignored), and a daily whose title is, shares a root with, contains or sits inside one of its entries (the anagram title rule).

## Sources read

- Wikipedia, "Crossword": American grids (all letters checked, no two-letter words, about 16% black, 15x15 with 180 degree symmetry, all-over interlock) against the British lattice style.
- Wikipedia, "Cryptic crossword": 15x15 with half-turn symmetry, the Times Quick Cryptic at 13x13, about half the squares checked, the Times checking rule above, stock grids.
- `docs/SPEC.md` §1.2.1, the Radio Times special layout (a 15x15 quick crossword), and §2.3 for the shared crossword tables.

## Rejected

- American open grids for the big shelf: this is the complaint that started T158, and they stay only as the Mini.
- Barred grids and variety grids: a different solver UI.
- A 15x15 Quick: 13x13 fits a phone, matches the Times Quick Cryptic size and needs half the clues to write.
- Stricter "at least half of each word checked" than ours: the 30% to 60% band and the one-checked, one-unchecked rule are checkable cell by cell, and a hand-set lattice meets the half-checked rule anyway.

**3-letter cap (T207, user-approved 2026-12-03).** The driver's own policy, never enforced by `audit-words` (which skips answers under four letters), allowed a 3-letter word twice in 60 days. `content/crossword-words.txt` has 243 three-letter words, 25 of them curated answers, leaving 218 words and 436 uses per 60-day window against about 520 needed (the dailies average 8.7 three-letter entries). The filler needed 100 and 146 seeds (20 patterns each) for 2027-01-19 and 2027-01-20, against 2 to 17 for the first dates. With a cap of three (654 uses) three trial dates filled in 6, 2 and 9 seeds. The cap is now three; longer words keep their rules.
