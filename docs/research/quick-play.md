# Quick play: research and plan

Status: research and plan, 2026-12-02. Prompted by the user: picking from the library is too much thinking for a visitor who only wants to start a puzzle. They asked for a way to start any puzzle at once, either one button in the spirit of Google's "I'm Feeling Lucky" or about five shortcuts for the popular kinds ("any crossword", "any sudoku"). This note collects what comparable products do, sets that against what the site already has, and fixes the design that T202 to T204 build.

## 1. The gap

A new visitor who wants to play makes three choices before the first move: a category on the Collection, a type, then a puzzle from a shelf (and often a difficulty filter). The signed-in Desk already shortens this with Continue and a recommendation shelf (T153, T161), but both are lists to choose from, and a signed-out visitor gets neither. Nothing on the site says "just give me one".

What exists and is reused:

- `getCandidates` in `src/lib/data/recommendations.ts` and `getCatalogue`: cached reads of every published puzzle.
- Solved and unfinished attempts per account (`attempts`, the `<type>_attempts` root rows), and the same in `localStorage` for signed-out players (`src/utils/local-progress.ts`).
- Difficulty 1 to 5 on every puzzle, authored volume order, and dailies for sudoku, troix, kakuro and gears.
- Streaks (`user_streaks`) and the streak email (T157).

## 2. What other products do

Claims marked "unverified" were not read from a primary source.

| Product | What the player taps | What is chosen | After a solve |
|---|---|---|---|
| Lichess puzzles | One "Puzzles" entry, optional theme | Signed in: random within a rating window around the player's Glicko-2 rating, unseen first (played puzzles are skipped, then quality drops, and a repeat is the last resort). Anonymous: random from a pool of 150 in a fixed mid rating band, cached for a minute, with no seen-list | A manual continue; immediate jump is a setting (unverified) |
| Chess.com puzzles | One "Puzzles" entry | "Randomly selected from a pool of puzzles with ratings close to your own" | Next puzzle; Puzzle Rush is a timed run that ends on three misses |
| Simon Tatham's collection | A game, then optionally a preset | Generated from a random seed; a game ID reproduces the exact puzzle | "New game" |
| sudoku.com | Difficulty, or Continue | Continue resumes the autosaved game; New Game warns that progress will be lost | New game |
| NYT Games, Apple News+, LinkedIn, Puzzmo | Today's puzzle | The daily is the unit; archives are secondary, and streaks count release-day play only | A stopping point: come back tomorrow |
| Duolingo | One "continue" button | The 2022 redesign replaced the lesson tree with one path, which removed the choice of next lesson and drew a backlash from users who wanted to choose | Next lesson, streak |

Sources: Lichess [PuzzleSelector.scala](https://github.com/lichess-org/lila/blob/master/modules/puzzle/src/main/PuzzleSelector.scala), [PuzzlePath.scala](https://github.com/lichess-org/lila/blob/master/modules/puzzle/src/main/PuzzlePath.scala) and [PuzzleAnon.scala](https://github.com/lichess-org/lila/blob/master/modules/puzzle/src/main/PuzzleAnon.scala); Chess.com help on [next puzzle choice](https://support.chess.com/article/503-how-are-the-next-tactics-chosen-for-me-when-i-am-training) and [puzzles](https://support.chess.com/en/articles/8608686-how-do-puzzles-work-on-chess-com); Tatham's [manual](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/doc/common.html); NYT help on [Connections](https://thenewyorktimeshelpcenter.helpjuice.com/28525912587924-Connections); Apple's [News+ puzzles guide](https://support.apple.com/guide/news/iph0f3793804/mac); [TechCrunch on LinkedIn games](https://techcrunch.com/2024/05/01/linkedin-launches-gaming-three-logic-puzzles-aiming-to-extend-time-spent-on-its-networking-platform); [Game Developer on Puzzmo](https://www.gamedeveloper.com/design/puzzmo-co-creator-zach-gage-on-building-newspaper-games-that-can-last-forever); Duolingo's [redesign post](https://blog.duolingo.com/new-duolingo-home-screen-design) and [NBC's coverage](https://www.nbcnews.com/tech/tech-news/duolingos-update-redesign-luis-von-ahn-interview-rcna44655).

The shared pattern: one obvious entry, a pick the player has not seen at about their level, resume before new, and a manual "next".

## 3. Evidence on choice

- **Choice overload is real but conditional.** The jam study found about 30% bought from 6 jams against 3% from 24 ([Iyengar and Lepper 2000](https://faculty.washington.edu/jdb/345/345%20Articles/Iyengar%20&%20Lepper%20(2000).pdf)). A meta-analysis of 50 experiments found a mean effect of "virtually zero" with high variance, and less overload where people already have preferences ([Scheibehenne et al. 2010](https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.options.2010.pdf)). So a no-choice start helps the visitor with no preference, and the library must stay for the one who knows what they want.
- **Hick's law** holds for simple choices; applying it to scanned menus is contested ([IxDF](https://ixdf.org/literature/article/the-hick-hyman-law-an-argument-against-complexity-in-user-interface-design)).
- **"I'm Feeling Lucky"** went straight to the top result. Under 1% of searches used it, and Google kept it for personality ([Marketplace 2007](https://www.marketplace.org/2007/11/19/world/are-you-feeling-lucky-google)). One lucky button alone will be used little; the kind shortcuts carry the weight.
- **Duolingo's path** shows the other edge: taking the choice away entirely angers people who had one.

Conclusion: build both the single button and the kind shortcuts, and add them beside the library, not in place of it.

## 4. Habit mechanics, and where the line is

The user asked for "more addictive" features. What the sources support is a low-friction loop; what they warn against is a loop the player cannot leave.

- Duolingo describes its streak as built on loss aversion ([Duolingo blog](https://blog.duolingo.com/how-duolingo-streak-builds-habit)), and paid streak repair is catalogued as a deceptive pattern ([deceptive.design](https://deceptive.design/articles/when-a-user-uses-duolingo-on-a-series-of-consecutive-days-this-is-called-a-streak-if-users-miss-a-day-they-can-pay-to-repair-it)).
- Never-ending autoplay and infinite scroll are named attention-capture damaging patterns ([CHI 2023](https://deceptive.design/articles/defining-and-identifying-attention-capture-deceptive-designs-in-digital-interfaces)). Turning Netflix autoplay off shortened sessions in a 76-person study ([arXiv 2412.16040](https://arxiv.org/html/2412.16040v1)).
- No controlled study was found showing that streaks cause compulsive use.

Rules for this site, a free fan site with nothing to sell:

1. **A manual "next", never auto-advance.** After a solve the player sees the stamp and their time and chooses to go on. No countdown.
2. **A visible end.** When a kind has nothing unsolved left, say so. Do not recycle solved puzzles to keep the loop turning (a solved puzzle here is a frozen record anyway, SPEC §4.5).
3. **No loss-framed prompts.** No "don't lose your streak" on the play surfaces. The existing streak email (T157) is opt-in and stays as it is.
4. **No new tracking.** The pick is computed from progress the site already holds.

## 5. Design

### 5.1 Kinds

One "anything" pick and five kinds, in `src/config/quick-play.ts`:

| Kind | Types |
|---|---|
| Crossword | `crossword` |
| Sudoku | `sudoku` |
| Word games | `anagram`, `word-ladder`, `word-search`, `word-wheel`, `acrostic` |
| Chess | `reverse-chess`, `chess-problem` |
| Gears | `gears`, `gear-train` |

Revised on 2026-12-02 after the user's review and a look at production attempts by type (figures kept in a private report, as the repository is public). The first draft had "Number and logic grids" and "Ciphers" as the fourth and fifth kinds. The user judged them the least likely to be wanted, and the accounts agree: the generated grid types are the least played on the site, and the ciphers sit in the middle. The chess and gear types are at or near the top by players, so they take those two places. Sudoku is little played here so far but is the kind every visitor recognises and the user named, so it stays. The grids, ciphers, logic and spatial types are still reached by "anything" and by their own type key (`/play/kakuro`), which also gives every type page a "play one" button for free. The list is one constant to change. The sample is small: read it as a direction, not a ranking.

### 5.2 The pick

A pure function, `src/lib/quick-play.ts`, in the manner of `src/lib/recommend.ts`. Given the candidates of a kind, the player's solved ids, their recent unfinished ids and the ids already offered in this sitting:

1. **Resume.** An unfinished puzzle of the kind with saved state, touched in the last 7 days, newest first. Older ones are treated as abandoned, the same reading the recommender makes.
2. **Otherwise an unsolved puzzle.** Choose a type at random among the kind's types that still have one, avoiding the type offered last when another is available. A type-first choice stops the dailies, which will outnumber curated puzzles many times over, from crowding everything else out.
3. **Within the type,** today's daily if it is unsolved; otherwise the unsolved puzzle whose difficulty is nearest the median difficulty of what the player has solved in the kind (difficulty 1 for a player with no solves), in authored volume order; otherwise the newest unsolved earlier daily.
4. **Skips.** A puzzle already offered in this sitting is passed over while anything else remains, so pressing the button again gives something different.
5. **Nothing left:** report that the kind is finished.

Excluded: unpublished puzzles and The Snowed-In Case's volume, which is an ordered chain with its own landing.

Lichess and Chess.com match on a rating. Difficulty 1 to 5 and a median is the version of that which needs nothing stored, and it ramps on its own as the easier puzzles run out.

### 5.3 The route

`/play` (anything) and `/play/[kind]`. Every entry point is a plain link to one of them.

A random redirect is usually a `307` route handler with `no-store`. That cannot work here: a signed-out player's progress is in `localStorage`, which a GET never sees, so the server would keep sending them puzzles they have solved. Instead:

- The page is a static shell with no pick in it, so it caches like any other page, and a prefetch or a crawler triggers nothing.
- A client component reads the local solved and unfinished ids (signed-out), calls the `pickPuzzle` Server Action, and replaces `/play` in the history with the puzzle's own URL. Back returns to where the player was, and the address bar always holds a shareable, reproducible puzzle URL.
- Signed in, the action reads the account's progress and ignores what the client sent.
- The pages are `noindex` and out of the sitemap. MediaWiki's `Special:Random` was indexed under its random URL until it was disallowed ([Phabricator T10411](https://phabricator.wikimedia.org/T10411)).

A side benefit while custom events are unavailable (T177): `/play/crossword` is a page view, so Vercel Web Analytics counts use per kind with no new tracking.

Cost on Vercel Hobby: one action call per press and at most a handful of new static pages. No new shared read is short-lived (SPEC §7.3).

### 5.4 Where it appears

- **Header:** a Play button on every page and every width (T203).
- **The Collection:** "Play anything" and the five kinds above the categories (T203).
- **Type pages and the Desk:** a play button for that type, and one beside Continue (T203).
- **Home-screen shortcuts** in the PWA manifest (T203).
- **The solved footer:** "Another crossword" after a solve, beside "Next in volume" (T204). This is the loop.

## 6. Risks and open questions

- **Supply.** The kinds are shallow: 13 crosswords, 21 chess positions, 19 gear puzzles besides the gear daily, and about 26 word games. A keen player will reach "nothing left" in crosswords within days. The finished state handles it honestly; the fix is section 8.
- **Header room.** Wordmark, Play, account and menu must fit 390px. T203 carries the screenshots.
- **Solved-footer layout.** The desktop panel is tight and guarded by layout and CLS specs (T170, T175, T195). T204 is limited to one extra button.
- **The five kinds** are a judgement. Change the constant if use says otherwise.

## 7. Considered and left out

- **Auto-advance to the next puzzle:** section 4.
- **A session tally or goal ("3 solved this sitting"):** harmless, but it adds footer furniture before there is any evidence the loop is used. Revisit after a month of `/play` page views.
- **Streaks for signed-out players:** needs local streak state and a merge rule; the account is the existing answer.
- **Timed runs (Puzzle Rush):** a different product; the puzzles here take minutes, not seconds.
- **A stored rating per player and puzzle (Glicko):** needs solve data the site does not have at this traffic, and a stored derived value the schema rules forbid.

## 8. Dailies for the popular types (M11)

The user asked what became of "dailies of everything", and for a year of puzzles written ahead for the popular types, held back until their dates.

**What happened.** Dailies were only ever built for types with a generator. T111 gave sudoku a daily, T149 added troix and kakuro and stopped at two because of the cron's time limit, and T155 moved generation into the build with a 400-day window. The gear puzzle has its own daily. No ticket ever covered a daily for a hand-written type, so the crossword, the word games and the chess types have none.

**Two routes, by type.**

| Type | Route | Ticket |
|---|---|---|
| Crossword (Mini) | Authored, dated content files: a filler script for the grid, written clues, 30 for the user to judge and then the other 335 | T206, T207 |
| Anagram | Authored, dated: an answer and a one-line hint each | T208 |
| Chess problem | Imported from the Lichess puzzle database (expected CC0; the ticket checks), filtered by our own verifier | T209 |
| Word ladder | Generated: shortest paths through the dictionary, no authored text | T210 |
| Classic gear train | Generated: the engine already proves uniqueness | T211 |
| Reverse Chess | Unknown. A time-boxed spike measures whether sound positions can be found by search | T212 |

Authored dailies need plumbing first (T205): a `daily` date on a content file, a `daily_puzzles` row without a generator version, and the shelf, the Desk and quick play reading it. A future `publishedAt` alone would hide a puzzle but would put 365 crosswords on one shelf and prerender every one.

**Risks.**

- **Crossword quality at volume.** 365 Minis is about 7,000 clues. The grid is mechanical; the clues are where a puzzle is good or bad. T206 stops at 30 for the user's verdict before T207 writes the rest.
- **The repeat rule.** Today no answer of four or more letters may appear in two crosswords. A year of Minis cannot meet that with common words, so T206 replaces it for dailies with a 60-day window.
- **Build time.** Every content file is seeded and verified in each build. T205 measures a year of authored dailies before any are written.

**Not ticketed yet:** word search and word wheel (both could be generated from the dictionary), acrostic and odd one out (authored text). Next wave, once the first dailies show use.
