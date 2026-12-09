# Ludwig: Puzzle App Specification

Version 0.1 · 2026-10-01 · Status: draft for review

A puzzle-solving web app inspired by the BBC One drama _Ludwig_ (Big Talk / That Mitchell and Webb Company, 2024–, created by Mark Brotherhood). In the show, David Mitchell plays John Taylor, a reclusive puzzle setter whose pen name is "Ludwig". The app's two headline puzzles come from the show: **Reverse Chess** (S1E4) and **The Gear Puzzle** (S2E2). Around them sit the word and logic puzzles John solves or sets across both series. The visual identity follows the show's title sequence and key art.

> **IP note.** This is an unofficial fan app. The Ludwig name, the logo artwork and stills belong to the BBC and Big Talk. We reproduce the _style_ (palette, motifs, typographic approach) with our own wordmark and artwork. We do not copy the logo file, stills, music or Guardian crossword clues. Every app screen carries a "not affiliated with the BBC" footer. If this ever goes public, revisit this note with legal advice.

---

## 1. Research summary

### 1.1 Sources

- Episode dialogue transcripts for S1E1–S2E6 (Forever Dreaming). The key quotes below were checked against them.
- Wikipedia: _Ludwig (2024 TV series)_ and _Alan Connor_.
- Fonts In Use: [Ludwig logo and titles](https://fontsinuse.com/uses/76756/ludwig-logo-and-titles).
- Huge Designs' title-sequence case study: [hugedesigns.com/home/ludwig](https://www.hugedesigns.com/home/ludwig).
- Fifteensquared write-ups of the Guardian "Ludwig" cryptics (29,497 and 29,527).
- Radio Times _Ludwig Puzzle Special_, 19–25 October 2024 (section 1.2.1). A local copy is kept in `docs/material/`, which is gitignored.
- win-vector.com on the S1E4 chess position.
- KrazyDad ([krazydad.com](https://krazydad.com/) and [blog.krazydad.com](https://blog.krazydad.com/)): the source of the special's grid puzzles and of the extra formats in section 2.4, and background reading for the generators (T099). We use formats only (section 10, decision 6).

### 1.2 Puzzles in the show

| Ep | Puzzle | What happens | App feature |
|---|---|---|---|
| S1E1 | Acrostic | James's letter hides "I LOVE YOU" in the first letter of each sentence ("The same one we used as kids") | Acrostic puzzles |
| S1E1 | Logic grid | Seven suspects (A–G), three events (1–3) and seven movements (T–Z). "A concatenation of syllogisms… one of which will be false" | Logic grid, including a variant with one false statement |
| S1E1 | Significant-date passcode | The phone code is a family date | Date/number deduction riddles |
| S1E1 | Opening crossword | A real Guardian cryptic set under the name "Ludwig" by Alan Connor and Enigmatist | Cryptic and quick crosswords (original clues only) |
| S1E2 | Spot the difference | "They're basically an entry-level puzzle!" | Spot the difference (engraved scenes) |
| S1E3 | Perceptual / sightline puzzle | Who could see the alcove past the pillars? "Blind spot… blind spot" | Sightlines puzzle |
| S1E4 | **Reverse chess** | "You're presented with a board in the middle of a game but, instead of having to work out what comes next, you use maths, probability and reason to deduce what came before." He then unwinds a chain of rota swaps on an 8×8 site grid | **Headline feature A** |
| S1E5 | Locked room / false paths | Mr Todd: "start with a solution, work backwards and then layer in a few false paths" | Design principle for every puzzle we author |
| S1E6 | Book cipher | The "Bowerbird" bird book is the source key for James's notebook cipher | Book cipher puzzles |
| S2E1 | Knights and Knaves | "One truth, one lie", which John then subverts | Truth-teller/liar logic puzzles |
| S2E1 | "Two puzzles a week" | Ludwig supplies the local paper | Weekly-pair cadence (see section 4.4) |
| S2E2 | **Gear puzzle** | A cèilidh diagram: dancers are gears that "rotate AND move in and out". Each has a field of vision marked with Xs. There are eight convergences. It is "100% solvable if we adjust a couple of the starting positions". Lucy names it "Slidey Circles". Before John invents it, "gear puzzle" means the classic kind, which the detectives at the station play: connect a driver to a target with the right cogs | **Headline feature B** (Mode B: the classic gear train) |
| S2E3 | Maze | The Cambridge street maze overlaid with the sightlines of 48 CCTV cameras. Also: "don't let him fob me off with a word search" | CCTV maze. Word search included as a deliberately jokey filler type |
| S2E4 | "Knight's Path" | A coded phrase that turns out to be a street name | Folded into the cipher set |
| S2E5 | Napkin maths | "Not a code… shorthand" | Arithmetic deduction puzzles |
| S2E6 | Pictogram cipher | From an early self-published Ludwig book. A stick figure with an eyeball head is "E" | Pictogram substitution cipher |

#### 1.2.1 The Radio Times puzzle special

The 16-page special (Radio Times, 19–25 October 2024) counts as on-brand, especially Alan Connor's own pages. Connor is the show's puzzle setter.

| Pages | Puzzle | Setter | App feature |
|---|---|---|---|
| 2–3 | An intro whose sentence initials spell "YOU'RE AS SMART AS LUDWIG" | Alan Connor | `acrostic` |
| 4 | Logic puzzle: four categories of five items, seven clues | Alan Connor | `logic-grid` |
| 4 | Odd one out, typographic: "the 8, which is not an odd one out" | Alan Connor | `odd-one-out` |
| 5 | Spot the difference on the 1977 _Mastermind_ cover | Alan Connor | `spot-difference` |
| 5 | Futoshiki, 5×5 | Alan Connor | `futoshiki` |
| 5 | Chess problem: "If you make move A, Black will make move B, and you will win with move C" | Alan Connor | `chess-problem` |
| 10–11 | Visual quiz: 50 TV crime-drama titles hidden in one illustrated street | Ian McKinnell | `detective-scene` |
| 12–13 | Rainbow sudoku, jigsaw sudoku, railroad, star battle, Troix, word wheel, vortex maze | KrazyDad | `sudoku` region variants, `railroad`, `star-battle`, `troix`, `word-wheel` |
| 13 | Circle9 ("This is not a Sudoku!") | James Dewar | `circle9` |
| 16 | Quick crossword, 15×15 | Radio Times | `crossword` (quick style) |
| 16 | Sudoku | Radio Times | `sudoku` |

The QI and Popmaster trivia rounds (pages 6–9) and the vortex maze are left out. Trivia tests memory rather than deduction, and the CCTV maze already covers mazes.

**Rights.** Every puzzle in the special belongs to its setter. We copy formats and rules, never instances: no clue text, positions, grids or artwork are republished (section 10, decision 6). The special's chess problem, sudoku and futoshiki may be used as **engine test fixtures**, since they have published answers to test against, but never as `content/` files.

### 1.3 The two headline puzzles in the show

**Reverse chess (S1E4).** This is retrograde analysis. John claims to have invented it ("It didn't really catch on. Nobody could ever solve them"), though in reality it is far older. It appears in two places:

1. **Opening scene.** John plays an asynchronous game with his nephew Henry and deduces Henry's last move, "knight to queen one", which is old descriptive notation.
2. **The case.** A construction site's work-zone grid "contains exactly the same number of squares" as a chessboard. "We start with the end-game and we work backwards." John unwinds the chain of position swaps back to "the opening gambit", the first swap, which the killer insisted on.

The on-screen board was reportedly not a valid position, so our puzzles must be properly authored.

**The gear puzzle (S2E2).** The wedding invitation carried a printed choreography diagram:

- Circles are dancers, with arrows for rotation direction and crossovers.
- The dancers converge on the centre, where the victim stood.
- They pull back out "taking opposing sides to where they started, reversing rotation".
- Each dancer is a gear with a field of vision marked by Xs, which "changes continuously as they rotate both clockwise then anticlockwise… They do that eight times in total". On one of the eight convergences, everyone must face away from the victim except the killer.
- In John's words: "Literally hundreds of computations, but only one that places each and every gear at the precise rotational angle to solve the puzzle."
- As drawn, the puzzle had no solution. It is solvable once a couple of starting positions are adjusted.

The show never gives exact rules, so section 5.2 defines our own. They stay faithful to every stated property.

**The classic gear puzzle (S2E2).** When John first talks about gear puzzles, he means the familiar kind, which the detectives at the station play: a driver and a target cog on a board, and a handful of cogs to place between them. The dancer diagram is his reinvention of it. The app offers the classic kind as the Gear Puzzle's Mode B (section 5.2.5). It is not John's puzzle, so it carries no John quote.

### 1.4 Visual identity

- **Wordmark.** "Ludwig." in **Hummingbird Bold**, a script by Laura Worthington (commercial, also on Adobe Fonts). It has a full stop and doubles as John's signature. On the key art it is solid red; on the title card it is black ink with a dark-red ink splat behind the "L".
- **Credits / secondary type.** **Gravesend Sans** by Rian Hughes (commercial, also on Adobe Fonts), a 1920s–40s Southern Railway-signage geometric sans. The house layout is **all caps, with a small light first word stacked over a large bold surname** ("DAVID / **MITCHELL**").
- **Title sequence** (Huge Designs, London):
  - CG rooms and corridors built from crossword grids and chessboards, with Escher-like rotated planes.
  - A tiny black silhouette of John walking across the grids.
  - Oversized white chess pieces, some toppled.
  - Red crayon or marker letters filling grid cells.
  - Sudoku grids with mirrored digits, and a knife stabbing into a square.
  - A bullet hole tearing through the paper to reveal a blue grid beneath.
  - Coarse paper and plaster grain throughout, under hard raking sunlight with **blue-grey shadows**.
- **Palette.** Monochrome paper and ink with a single red accent and cool blue shadows. There is **no** mustard or navy-and-cream in the brand.
- **Props.**
  - _Ludwig's Pocket Puzzle Collection_: a blue paperback with the white signature at the top and a pale band reading "POCKET PUZZLE COLLECTION" in condensed caps.
  - John signs on dot-and-cross grid paper with a blue felt pen.

---

## 2. Product scope

### 2.1 Goals

1. Two flagship puzzles, Reverse Chess and the Gear Puzzle, that are original, fully specified and properly solvable.
2. A library of "usual" puzzles and word exercises tied to moments in the show.
3. A look indistinguishable in spirit from the title sequence: paper, ink, grids, red hand-filled letters.
4. Accounts, so progress, streaks and the "Casebook" persist.

### 2.2 Non-goals for v1

- Multiplayer and leaderboards (beyond your own times)
- A user-generated puzzle editor (an internal authoring tool is in scope; see section 7.4)
- Native apps (the web app must still be responsive and touch-friendly). Phones are served by solve mode, the on-screen keyboard and an installable PWA (`docs/research/mobile.md`). The native options are recorded in `docs/research/native-app.md` (section 10, decision 7)
- Monetisation
- OAuth providers
- Changing the email address, deleting the account, magic links (email verification, password reset and password change are in v1; see section 7.3)

### 2.3 Puzzle catalogue (v1)

| Category | Type key | Notes |
|---|---|---|
| **Flagship** | `reverse-chess` | Modes A and B (section 5.1) |
| **Flagship** | `rota` | Reverse Chess Mode D. It is a separate type because it shares no data shape with chess, and it is presented inside the Reverse Chess hub (section 5.1) |
| **Flagship** | `gears` | Engine-driven, generated plus curated (section 5.2). The dancer diagrams are the main version |
| **Flagship** | `gear-train` | Gear Puzzle Mode B, "Classic Gear Train". It is a separate type because it shares no data shape with the dancer diagrams, and it is presented inside the gears hub (section 5.2.5) |
| Word | `crossword` | One type with a `style` of `mini` (11×11, lightly blocked, at least 60% of letters checked), `quick` (13×13 or 15×15 British blocked lattice with plain clues, as in the Radio Times special) or `cryptic` (13×13 or 15×15, the same lattice family). They share every table. All have original clues, checking and reveal. The UI shows them as "Mini", "Quick" and "Cryptic" shelves in that order of difficulty. The verifier enforces the grid standard per style (`docs/research/crossword-grids.md`). **Daily Mini (T206):** one authored Mini a day, each a content file with a `daily` date and a name of its own (hidden until its date, like the daily anagram). Its answers come only from `content/crossword-words.txt`, no answer of four or more letters repeats within 60 days of dailies or in a curated crossword, no clue text is used twice in the library, no clue contains its answer or a word sharing its root, and its title gives away no entry. `scripts/dev/fill-crossword.ts` fills the grid from a seed |
| Word | `anagram` | Single words and phrase anagrams, letter-tile UI |
| Word | `word-ladder` | Change one letter per rung |
| Word | `acrostic` | Find the hidden message (S1E1) |
| Word | `word-search` | Labelled "The Fob-Off" in the UI as an in-joke (S2E3) |
| Word | `word-wheel` | Nine letters round a wheel, the centre one compulsory. Find the nine-letter word, plus as many shorter words as you can (section 2.4, Radio Times) |
| Logic | `logic-grid` | Classic grid, plus a "one statement is false" variant (S1E1). Three to six categories of three to six items, cleared by a staircase of yes/no marks. A variant is a puzzle where one clue is false, derived from that clue's `is_false` and never stored. The player flags the false clue as well as matching every item. Content files carry a formal `rule` per clue (`is`, `isNot`, `either`) for `puzzles:verify` only; it is not stored, and the verifier checks that the clue text names every item of its rule as a whole word and reads with its polarity (a negation exactly for `isNot`, an "or" for `either`). A puzzle opens with a `brief` (one to three lines, shown on a paper sheet under "Case notes"), and a clue can be spoken by a person (an item of the first category, given by label as `speaker`): it renders as `Hettie: "I had the rake."`, and the speaker counts as naming their own item, so the text may say "I". Every puzzle has a spoken clue, and in a variant every clue is spoken, so the liar is a person (the player "Names the liar") and no clue is known true just because nobody said it. A clue with no speaker shows the flag control as "Mark the false statement" |
| Logic | `knights-knaves` | Truth-teller/liar puzzles (S2E1). Two to five characters, each a knight (every statement true) or a knave (every statement false), toggled one by one. Content files carry a typed `claim` per statement (`is`, `same`, `different`, `all`/`any` over those, `atLeast`, `exactly`) for `puzzles:verify` only; it is not stored. The verifier tries all 2ⁿ assignments and needs exactly one, equal to the stored roles. `check` needs every role right and also returns the count of wrong roles, never which ones. The statement list with toggles is the shared `_shared/statement-list` component |
| Logic | `accusation` | The last step of a trail (section 5.3): the player names who, how and when. A puzzle has a `brief` and at least three options of each kind (`who`, `how`, `when`) in a fixed authored order, and a run of facts, each with the sentence it states, the earlier puzzle of the same volume whose solution yields it (`source_puzzle_id`) and the options it rules out. Each kind is one radio group and an Accuse button is disabled until all three are chosen. The solution is derived and never stored: for each kind, the one option no fact eliminates. `puzzles:verify` needs exactly one survivor per kind, at least two different facts removing options of each kind, no fact settling a kind alone, and every source puzzle in the same volume at a lower position. `check` is correct only when all three parts are right, and a wrong answer returns only `{ correct: false }`, never which part is wrong. There is no attempt limit and no hint. On a correct answer the epilogue is the summing-up: the facts in order, then the conclusion |
| Logic | `sudoku` | 9×9. Classic, plus the jigsaw and rainbow region variants (Radio Times) and the killer and XV variants (KrazyDad); see section 2.4 |
| Logic | `futoshiki` | 5×5 with inequalities |
| Logic | `odd-one-out` | Four or five text items (labels; no image items in v1), one of which does not belong. The items are one radio group and Check needs a choice. The explanation of why is `(S)`: `check` returns it as the `epilogue` only for the right item, so it is never in the page or the payload before a solve. Uniqueness cannot be machine-proven, so `puzzles:verify` checks structure only (4 to 5 distinct items, the odd item is one of them, a non-empty explanation) and requires a `reviewNote` in the content file's `meta`, which says why no other item is odd. The note is authoring metadata and is never stored |
| Logic | `chess-problem` | Forward chess: White to play and mate in N, in Alan Connor's "moves A, B and C" format (section 2.4, Radio Times) |
| Logic | `star-battle` | Place stars so every row, column and region has the same number, none touching (section 2.4, Radio Times) |
| Logic | `troix` | Fill with X, O and I: equal counts per line, never three alike in a row (section 2.4, Radio Times) |
| Logic | `circle9` | Circle one of each digit, one per row, column and box (section 2.4, Radio Times) |
| Logic | `nonogram` | Shade cells to match the run clues on every row and column. The solved grid is a picture of a Ludwig motif (section 2.4, KrazyDad format) |
| Logic | `fillomino` | Divide the grid into areas, where an area of n cells is filled with n (section 2.4, KrazyDad format) |
| Logic | `norinori` | Shade two cells per region so that every shaded cell is part of one domino and dominoes never touch along an edge (section 2.4, KrazyDad format) |
| Numbers | `kakuro` | Cross-sums: runs of digits 1–9 add up to their clue, with no repeats in a run (section 2.4, KrazyDad format) |
| Spatial | `reflections` | Put a mirror in every marked cell so each lettered pair of edge ports is joined by a beam, like CCTV mirrors in a Cambridge alley (section 2.4) |
| Spatial | `sightlines` | Grid with pillars and observers. Mark the blind spots (S1E3) |
| Spatial | `cctv-maze` | Reach the exit without entering any camera's view cone (S2E3). Shares the `visibility.ts` engine (grid line of sight, view cones, obstacles) with `sightlines` |
| Spatial | `spot-difference` | Two engraved scenes, an original and an edited copy with N authored differences (S1E2) |
| Spatial | `scene-difference` | Spot the difference in 3D (T236): two modelled rooms, before and after, drawn by one camera the player pans, dollies and orbits to look closer. A tap is a ray in scene millimetres, tested on the server against the differences' boxes; a found difference shows its note. Without WebGL the player picks a viewpoint and taps its committed renders, by the same maths and the same action |
| Spatial | `railroad` | Lay one track from the green light to the red, matching the row and column counts (section 2.4, Radio Times) |
| Spatial | `detective-scene` | Find the TV detective-drama titles hidden in an illustrated street scene (section 2.4, Radio Times) |
| Cipher | `book-cipher` | page:line:word references into a public-domain text in the app (S1E6) |
| Cipher | `pictogram-cipher` | Stick-figure substitution alphabet (S2E6) |
| Cipher | `caesar` / `keyword` | Grouped with the other ciphers under "James's Notebooks" |
| Numbers | `napkin-maths` | Deduction from partial working (S2E5). A question and 2 to 12 handwritten lines on grid paper; the answer is one decimal number (up to 12 integer and 6 fractional digits) typed into a text field with `inputmode="decimal"`. The answer is `(S)`. `answerSchema` parses the input as a decimal string and rejects anything else (text, fractions, expressions) as `invalid`, and `check` compares the normalised decimal strings exactly (4, 4.0 and 04 all equal 4), never floats. Uniqueness cannot be machine-proven, so `puzzles:verify` checks structure only (at least 2 lines, an answer, and `meta.workings`); the workings are for review and are never stored or evaluated |

**Authoring rule (Mr Todd's principle).** Every puzzle has exactly one solution, verified by a solver at authoring time. The one exception is the word ladder (section 7.4.4). Each one should be built "from the solution backwards, with false paths layered in". A generated grid puzzle meets a second bar: a technique grader for its type solves it by deduction alone, with no trial and error, and the hardest technique needed sets its difficulty (`docs/research/generators.md`). Every technique is a forced deduction, so a grader that fills the grid also proves the solution unique; fillomino, whose exact search can take minutes on a sparse 10×10 grid, relies on that proof alone, and a unit test checks on small grids that its grader never fills a grid with a second solution. Hand-written puzzles need only the single solution.

### 2.4 Rules for the Radio Times and KrazyDad types

These types come from the Radio Times special (section 1.2.1) and from KrazyDad's catalogue. They are delivered in M6 (section 9), after launch.

- **`chess-problem`.** White is to move and forces mate in N moves, where N is 1 or 2. The player makes White's moves on the board. After each White move that still forces mate, the engine plays Black's reply automatically: the defence that leaves White the fewest mating continuations, with ties broken by UCI order. That reply is "move B", the one Ludwig predicts. The answer is the full line, ending in checkmate within `2N − 1` plies. Uniqueness means exactly one key move (White's first move) forces mate against every defence. Later White moves may have duals, and any of them that mates is accepted. No solution is stored: `loadSolution` and `check` solve the position with chess.js. N is capped at 2 so that `check` stays within a server action's time budget. The solver plays Black's reply itself, with the pure `defence` engine, so no key move or line is sent to the client; `check` returns the first wrong ply as a `wrongPart`, which the solver words as "That doesn't force mate" (ply 1) or "That move doesn't give mate". The type's authored dailies (section 4.6) are Lichess puzzle database positions (CC0), mate in 1 or 2 only, converted by `scripts/dev/import-lichess-mates.ts` and kept only when they pass the type's own `verify`; each file's `sourceNote` names the Lichess puzzle id.
- **`sudoku` region variants.** A **jigsaw** sudoku replaces the nine 3×3 boxes with nine irregular, edge-connected regions of nine cells. A **rainbow** sudoku keeps the boxes and adds nine colour groups of nine cells, each of which also holds 1–9 once. A classic sudoku has no region set. The rest of section 7.4.4's sudoku contract is unchanged.
- **`sudoku` constraint variants.**
  - **Killer:** dashed cages, each with a sum. A cage's digits add up to its sum and never repeat within the cage. A killer sudoku may have no givens.
  - **XV:** an X between two adjacent cells means they sum to 10, and a V means 5. The negative rule applies: two adjacent cells **without** a mark never sum to 5 or 10.
  - Both combine freely with each other and with the region variants.
- **`nonogram`.** A grid of 5–25 rows and columns. The clue on each row and column lists the lengths of its runs of shaded cells, in order. The clues are derived from the solution picture, which is stored. Exactly one picture satisfies the clues. After solving, the picture's caption is revealed (for example "A sixteen-tooth gear"). Pictures are Ludwig motifs drawn for the app.
- **`fillomino`.** Fill every cell with a digit so that each edge-connected group of equal digits, call it an area, has as many cells as its digit, and two areas of the same size never share an edge. Some digits are given. There is exactly one solution, and none is stored.
- **`norinori`.** A grid split into regions. Shade exactly two cells in each region. Every shaded cell belongs to exactly one domino (two edge-adjacent shaded cells), and no two dominoes touch along an edge; diagonal contact is allowed. There is exactly one solution, and none is stored.
- **`kakuro`.** A crossword-shaped grid of white and black cells. Every horizontal or vertical run of white cells holds digits 1–9 adding up to the clue in the black cell before it, with no repeated digit in a run. The solution digits are stored, and the clues are derived from them, as crossword numbers are. There is exactly one solution.
- **`reflections`.** A grid of 4–10 rows and columns. Some cells hold fixed two-sided diagonal mirrors (`/` or `\`), and some are marked as slots. The player puts a mirror in every slot. Edge ports carry letters, each letter on exactly two ports. A beam entering at a lettered port travels straight, turns 90° at each mirror, and must leave at the port with the same letter. Unlettered ports are unconstrained. There is exactly one solution, and none is stored.
- **`railroad`.** A grid of 4–10 rows and columns, with an entry on one edge cell (the green light) and an exit on another (the red light). The track is one path of straight and curved pieces from entry to exit. It never crosses or branches, and every track cell is on it. The numbers outside the grid count the track cells in each row and column. Some pieces are given. There is exactly one solution, and none is stored: `loadSolution` solves the clues. The solver draws the entry as an ink disc and the exit as a red square, so the two read apart without colour.
- **`star-battle`.** An N×N grid (N from 5 to 10) is split into N regions. Every row, column and region holds exactly K stars, where K is 1 or 2, and no two stars touch, not even diagonally. There is exactly one solution, and none is stored.
- **`troix`.** A 6×6 or 9×9 grid is filled with X, O and I. Each row and column holds `size / 3` of each symbol, and no row or column has three of one symbol in a row. Some cells are given. There is exactly one solution, and none is stored.
- **`circle9`.** A 9×9 grid holds some digits from 1 to 9, and digits may repeat. The player circles exactly nine of them: one of each digit 1–9, with one in every row, every column and every 3×3 box. There is exactly one solution, and none is stored.
- **`word-wheel`.** Nine letters: one in the centre and eight round the rim, all taken from a nine-letter target word. Words must have at least `min_length` letters (4 or 5), use the centre letter, and use each wheel letter no more often than it appears. They are accepted against the `words` dictionary, which contains no proper nouns. Unlike the Radio Times rules, plurals and verb forms count whenever the dictionary has them. Finding the target word solves the puzzle, and it must be the only nine-letter dictionary word the letters make. The other words count towards a rating: Average, Good and Genius at one third, one half and two thirds of all valid words, rounded down. The counts are derived, not stored.
- **`detective-scene`.** One illustrated scene in the brand style, a night-time street in the manner of the special's crime-drama spread, with between 30 and 50 titles of TV detective dramas hidden in it (`verify` enforces the minimum of 30): signs, posters, number plates, props. The player taps a spot and types a title. A find counts when the tap is inside an item's region and the typed title matches the item's title or one of its aliases. Matching ignores case, punctuation and a leading "The", and treats "&" as "and". The payload carries the scene and the number of hidden titles, never the titles or regions. Show titles are facts; the artwork is ours.

---

## 3. Information architecture

```
/                          Title-sequence landing for signed-out visitors, static. A request carrying a session cookie is rewritten by `proxy.ts` to `/desk`, the signed-in Desk (dynamic): Continue (unfinished attempts with saved state, newest first, at most 8, with a "Play anything" button in its heading row, or beside the empty-state line), then favourites (T154), Today and This week, recommendations (T161) and the trail card; stats and charts live in the Casebook (T234). With JavaScript, WebGL and motion allowed, the four puzzle shelves (Continue, Today, This week, Recommended) are a 3D scene instead (section 6.3): a desk where the screen is at least as wide as it is tall (T215), a drawing board of slide cards where it is taller (T218; chosen by shape, T231); favourites and the trail card stay below it. Lowering the desk's camera opens its drawers: hidden puzzles, case files and locked drawers that open with progress (T219, section 6.3). A stale cookie shows the landing. Its three room captions are links: The Grid to Word puzzles (/puzzles#word), The Board to Reverse Chess (/reverse-chess), The Mirror to Logic puzzles (/puzzles#logic)
/sign-in  /sign-up
/puzzles                   The Collection: a quick-play strip ("Play anything" and the five kinds) under the credit, then all categories
/puzzles/[type]            Category index (volumes, daily shelf, difficulty filter, a "Play one" button to `/play/<type>` while the type has a published puzzle)
/puzzles/[type]/[slug]     Solve page
/play  /play/[kind]        Quick play (section 4.7): picks a puzzle and replaces itself with its URL. A static shell, `noindex`, not in the sitemap. `[kind]` is one of five named kinds or any puzzle type key; anything else is 404
/reverse-chess             Flagship hub (modes, intro "how it works")
/gears                     Flagship hub (intro "how it works", daily diagram, curated diagrams, Mode B: Classic Gear Train)
/this-week                 "Two puzzles a week": the current weekly pair
/casebook                  Your record (T234), as the pages of a book (T249): a title page with the contents (or, with no solves, the empty state), streaks and totals (current and longest streak, solved, this week, favourite category, fastest solve), a page per chart (T160; the activity heatmap on its own, the type tiles `TYPES_PER_PAGE` a page over as many pages as they need; from 3 solves, below that one page saying they fill in), a per-category table of best time and average hints, and the latest solves over as many pages as they need (`RECENT_ROWS_PER_PAGE` rows a page). Each figure shows once. Where a scene shows, `/casebook` is the Desk's scene with the book held open (section 6.3); elsewhere the same pages are the 2D Casebook in normal flow. It shares one layout with the Desk (`(marketing)/(desk)/layout.tsx`), so the scene's canvas is kept between them
/settings                  Display name, theme (paper/ink), notation (algebraic/descriptive)
/snowed-in                 The Snowed-In Case landing (T187, T179): premise, Room 12 engraving, the seven steps with their states, six suspects and the start date. Public. On production it is 404 until `TEASER_DATE` (`src/config/trail.ts`); previews and development always show it
/dev/kitchen-sink          Every design-system component in both themes (dev and preview builds only; 404 in production)
```

Navigation is a slim top bar: the wordmark on the left, then Collection, Reverse Chess, Gears, This Week and Casebook (and Snowed In, while the teaser is public), with a "Play" button (to `/play`) and the account menu on the right (theme, Settings, Sign out). The Play button sits in the bar itself at every width, never in the sheet, so a phone is one press from a puzzle. Below 1024px the links move into a bottom sheet behind a menu button: with six links the row does not fit a 768px tablet on one line.

---

## 4. Shared puzzle framework

### 4.1 Types

Each puzzle type is a self-contained folder:

```
src/puzzles/<type>/
  tables.ts         // Drizzle tables for this type: subtype, children, solution, attempt state (section 7.4.4)
  schema.ts         // Zod, composed from drizzle-orm/zod: payloadSchema (play DTO, no solution), answerSchema,
                    //   contentSchema (content files), attemptSchema
  load.ts           // server-only: one RQBv2 query → payload DTO; never selects solution columns
  load-solution.ts  // server-only: solution rows for check.ts
  check.ts          // pure: check(payload, solution, answer) → { correct }; grid types also export checkCell and revealCell
  derive.ts         // pure: values derived instead of stored (e.g. clue numbers, ciphertext, tiles)
  solver.tsx        // "use client"
  engine.ts         // flagship and generated types only: simulation / generation / solving
```

- Types come from `z.infer<…>` on schemas composed from the generated table schemas. There are no hand-written duplicates and no `any`.
- `registry.ts` maps each `type_key` to its server module (`schema`, `meta`, `load`, `loadSolution`, `check`, `upsertContent` and the attempt-state functions). Client solvers live in a separate map, `solvers.tsx` (one lazy chunk per solver), which only the solve chrome imports, so scripts can load the registry without any client code.
- **Per-cell hooks (optional, grid types).** A type whose answer is a grid may add two members to its module, first implemented by `crossword`:
  - `checkCell(payload, solution, row, col, value) → { correct }`: whether `value` is the solution's value at that cell.
  - `revealCell(solution, row, col) → value | null`: the one value at that cell, or null when there is no such cell.
  - `checkAnswer(puzzleId, null, { mode: "cell", row, col, value })` and `revealCell(puzzleId, row, col)` call them and return only that one cell's result (`{ correct }` or `{ value }`), never the grid. Each still inserts its `check_cell` / `reveal_cell` hint. The checked `value` travels in the options (the client's own letter), so the action stays generic and needs no answer or saved state; a type without the hooks makes both actions return `invalid`.
  - The whole-grid `check` returns `{ correct }` and may add the optional shared field `wrongParts` (below), plus the `epilogue` a type returns on a correct check.
- **Wrong parts (optional, any type).** A type whose failed check can name what is wrong exports a `wrongPartSchema` from `schema.ts`, and its `check` returns `wrongParts: z.infer<typeof wrongPartSchema>[]`. The registry `check` type and the `checkAnswer` result carry it, derived from the module's schemas (`WrongPart<S>`), not hand-written. Sudoku and futoshiki name cells (`{ row, col }`), the logic grid names category pairs (`{ first, second }`). The rule: it is computed from the player's answer and the payload, and never reveals a solution fact the player could not find by checking the rules. Sudoku and futoshiki list rule breaks only, never a cell that merely differs from the stored solution, and the logic grid lists only category pairs in which the player has linked items. Naming wrong parts writes nothing to `attempt_hints`: it is a full check, not a cell hint. Other types opt in when they have wrong parts worth naming. Sightlines does not: any wrong cell is a diff against the derived blind spots, so even a count would leak them, and it returns only `{ correct }`.
- Shared pure engines live in `src/puzzles/_shared/`, for example `visibility.ts`, which is used by `sightlines`, `cctv-maze` and the gear occlusion rule.

### 4.2 Answer checking

- Solutions never leave the server. Pages load the payload through a data-access function marked `import "server-only"`.
- Players check answers through a **Server Action** `checkAnswer(puzzleId, answer, options)`, where `options` is `{ mode: "full", durationMs }` or `{ mode: "cell", row, col, value }`. In full mode it validates `answer` with the type's `answerSchema` and runs `check`. If the answer is correct, it records completion.
- Per-cell "check" goes through the same action with `{ mode: "cell", row, col, value }`, and "reveal letter" through `revealCell(puzzleId, row, col)` (section 4.1). Each use inserts an `attempt_hints` row, and the hint count is derived from those rows.

### 4.3 Progress state

- In-progress state autosaves through a debounced Server Action `saveState(puzzleId, state)` (the attempt is resolved from the signed-in user and the puzzle).
  - The state is validated by the type's `attemptSchema`.
  - It is written as normalised rows into that type's `<type>_attempts` and `<type>_attempt_*` tables (section 7.4.4), replacing the previous rows in one transaction.
  - Examples are crossword letters, chess retro plies and the gear crank setting.
- Signed-out users can play. Their state is stored in `localStorage` and merged into the account on sign-up.

### 4.4 "This Week" cadence

Every Monday two puzzles are published, nodding to the paper's "two puzzles a week" deal. Implementation is a `weekly_puzzles` table keyed by `(week_start, slot)`. There is no cron in v1: an admin sets the pairs ahead of time with a seed script.

### 4.5 Solve-page chrome (all types)

- **Header:** the category in a small light caps line, the puzzle title in large bold caps (the credits pattern), and a difficulty shown as 1–5 filled grid squares.
- **Timer:** monospaced and pausable. It pauses when the tab is hidden.
- **Actions:** Check and Reset. Revealing the whole answer is post-launch (it needs a per-type design); types with per-cell hooks offer "reveal letter" in the solver. Reset clears the board and, when signed in, deletes the saved attempt state (`clearState`), so a reload after Reset starts empty.
- **Wrong parts.** After a failed full check that returns `wrongParts`, the chrome passes them to the solver, which frames those parts with a dashed `ludwig-red` border (a pattern as well as a colour) and adds the label ("breaks a rule", or "in a pair of categories that is wrong") to each part's accessible name. The status line (`aria-live`) says how many parts are marked wrong. The frames clear on the player's next edit or on Reset.
- **On completion:** a red handwritten "Solved." stamp in the hand font, the time, and a "Next in volume" link to the published puzzle with the next higher `volume_position` in the same volume (absent for the last one), then one "Another {type} puzzle" link to `/play/<typeKey>`, the type key in words ("Another gears puzzle", "Another word search puzzle"; T204, T222). When the player reached the puzzle through quick play in this sitting (section 4.7) and the type belongs to that kind, the link uses the kind's wording and route instead ("Another word game" to `/play/word-games`, "Another puzzle" to `/play`). Three rules: the player presses it, nothing advances on its own and focus stays on the footer; the kind is read at the moment of the solve, so a reopened solved puzzle always shows the default wording and the footer does not change after hydration; a trail step shows no such link. On a trail step (section 5.3) the footer also carries "For the case file: {fact}", when the step yields a fact, and a link to `/snowed-in`, and the next link reads "Next clue" or "Make the accusation". The puzzle then becomes a frozen record: the chrome sets `inert` on the solver and the bottom slot, so no move, edit or hint is offered, and the board shows the state that was checked. When the player solves it, focus moves to the solved footer (reopening a solved puzzle leaves focus where it is). The footer carries the time and epilogue, and the epilogue is shown again when a solved puzzle is reopened (the rota's timeline, the accusation's summing-up, an odd-one-out's explanation, a nonogram's caption): signed in, the page itself carries it, rebuilt by `getSolvedEpilogue` from the account's completed attempt and its saved state through the type's checker, so it is worded the same as at the moment of solving and never ships for an unsolved puzzle; signed out, progress is local, so the chrome sends the stored state to the `revealEpilogue` action (`src/lib/actions/puzzles.ts`), which needs no session and returns the epilogue only when that state is a correct answer, and nothing for a wrong or tampered one (a type whose attempt differs in shape from its answer supplies `answerFromAttempt`, as the accusation and the nonogram do; like `checkAnswer`, the action has no rate limit). The reopened footer never moves once it is on screen (load CLS under 0.01, `e2e/epilogue-revisit.spec.ts`): in the panel layout its place depends on the epilogue, which script cuts to whole lines, so the footer is held back (`panel:hidden`) until the page has hydrated when the epilogue came with the page, and until `revealEpilogue` has answered when it did not; under `touch` it is held only for that answer, and in the narrow stacked layout it is never held. A scroll area cut for the first time opens at its first line (`useWholeRows` keeps the end in view only for an area that was already cut); `inert` also takes the board out of the accessibility tree and stops scrolling inside it, so the crossword clue list, the book cipher page and wide grids (logic grid, gears state table) stay at the scroll position they had when solved.
- **Solve mode.** Under the `touch` variant (§6.7) the solve page is exactly `100dvh` and the document does not scroll. The site header and footer give way to a compact one-row solve header: a back link, the title (compact credit, one line), the timer and a menu button. Check and Reset move into that menu. The status line stays visible as a single line under the header. The solver area fills the rest and scrolls internally when a solver is taller. A bottom slot, padded for the safe area, is reserved for the on-screen keyboard. On tablets the bottom slot, and the Check and Reset row above it, are centred and at most `max-w-xl` (36rem) wide, so the pad, clue bar and cipher key never stretch across a 1366px screen; every `CellGrid` is centred in the solver area and sized by `--solver-height`. Cell grids size to the smaller of the width and height of the solver area (`--solver-height`), so a grid never needs scrolling.
- **On-screen keyboard.** In solve mode, typed solvers use the shared `PuzzleKeyboard` (`src/puzzles/_shared/puzzle-keyboard/`, `alpha` or `digits` layout, an erase key and an optional action row) instead of the system keyboard, and the grid's hidden input gets `inputmode="none"`. Focus then sits on the hidden input or a pad key rather than on a cell, so `CellGrid` speaks each entry and erasure through its own `aria-live="polite"` line ("C, row 1, column 1", or "Note 6 pencilled, row 1, column 3" in notes mode); with focus on a cell it stays silent, because the move to the next cell is read instead. A printable physical key hides the pad until the next tap on the grid. "Use my device's keyboard" in the solve menu (kept in `localStorage` as `ludwig:device-keyboard`) hides the pad for good and lifts the bottom slot above the system keyboard. Sudoku and futoshiki put Notes and Clear notes in the pad's action row. The ciphers keep the ciphertext in the solver area and move the key slots, in two rows, into the bottom slot above the pad; a tap selects a slot and pad letters fill it. The book cipher keeps the page in the solver area and shows a reference bar (previous, current reference with its answer, next) above the pad. Troix needs no pad: a tap cycles a cell through X, O, I and empty (`CellGrid`'s `onCycle`), and its hidden input always has `inputmode="none"`. Circle9 types nothing and has no hidden input: a tap, Space, Enter or C circles a number (`RegionMarkGrid`). The nonogram types nothing and has no hidden input either: a tap cycles a cell through filled, crossed and empty, a drag along a row or column paints a run, and the keyboard fills with Space, crosses with X and moves with the arrows. Every cell reads out its row and column clue.
- **Wide solve layout.** `src/config/solve-layout.ts` groups the types. `spot-difference` and `scene-difference` widen `<main>` from `max-w-3xl` to `max-w-7xl` for their two-up scenes. From `lg` (1024px) up with a fine pointer, and never under `touch` or below 1024px, the 32 `panel` types (classic `gears` and `accusation` among them) use a **board-and-panel layout** and `anagram` and `odd-one-out` (`board-only`) use one column under the same compact bar. `<main>` carries `data-solve-layout`, the `desk:` and `panel:` variants in `globals.css` match it, and the solve section is a grid: a one-row 62px title bar (back chevron, the `Credit` large line, difficulty, timer; `PuzzleMenu` stays touch-only) over two columns, `main` padding 12px, the board on the left and a 24rem panel on the right (18rem for the book cipher, the three ciphers and knights and knaves, whose key or cards sit in the left cell). The panel holds the type's prompt, clues, statements and controls (`PanelCell` head, body and foot), then Check and Reset, the status line and, once solved, the solved footer in place of Check and Reset (stamp in a 216px hole, capped to the panel; 120px on the board-only types, on the five 18rem-panel types and with an epilogue in lines, so both footer links fit; a link too long for the panel wraps inside it). **Spacing:** 16px between the last panel content and Check, 12px between Check and the status line, 24px between the status line and the site footer's rule; a `paper-sheet` is never the panel cell and ends at least 16px above Check. The section is `100dvh - 90px` tall, so the board column and the panel are `100dvh - 176px` (`--solver-height`): 624px at 1440×800 and 474px at 1280×650, the two sizes it is built for, so a whole puzzle fits without the document scrolling. **The panel folds instead of scrolling:** blocks that do not fit are `PanelSection`s, native `<details>` with a 32px summary and a hard square caret (an exclusive group where the `name` is shared: `rota`'s five blocks and, once the rota is restored, its accusation, gears' brief and swap panel; the crossword's Across and Down follow the typing direction), in one first-paint state for every viewport, and a failed check opens the section that holds the framed part (`rota` clues, `logic-grid` clues). Below `lg` and under `touch` the summaries are hidden and the content shows as it does there. **A scroll area is the exception** (the open clue list of `rota`, `logic-grid` and the crossword, the Reverse Chess unwind chain, the book cipher's page text and references, the open Fix the Diagram swap panel at 1280×650, an epilogue in lines: the rota's timeline and the accusation's summing-up): at most one per panel, with the house-style square 10px scrollbar (`panel-scroll`), 12px of padding to the bar and at the end, a 2px hard rule at the cut and a height of whole rows. Solved, the panel keeps only its head: the body and foot are hidden with the Check row, sections close, and nothing in the panel scrolls except an epilogue in lines. Boards are sized by the board height as well as the column width, with cells capped at 4.5rem (`futoshiki` and `troix` keep 5rem). `panel`: `reverse-chess`, `chess-problem`, `gear-train`, `crossword`, `kakuro`, `sudoku`, `futoshiki`, `logic-grid`, `rota`, `sightlines`, `cctv-maze`, `detective-scene`, `knights-knaves`, `napkin-maths`, `acrostic`, `word-search`, `word-wheel`, `word-ladder`, `caesar`, `keyword`, `pictogram-cipher`, `book-cipher`, `fillomino`, `troix`, `nonogram`, `norinori`, `star-battle`, `circle9`, `railroad`, `reflections`, `gears`, `accusation` (the brief in the panel head, the three option lists side by side in the board cell, Accuse in the panel foot). Excluded: `spot-difference` and `scene-difference`. Under `touch` solve mode is unchanged: the layout stays stacked and full width, and the types that split in two on a tablet keep that split behind `touch:` (`word-search` from 768px; `rota`, `word-wheel`, `gear-train` and `book-cipher` from 1024px).
- **Crossword in solve mode.** The grid fills the solver area. A clue bar and the `alpha` pad sit in the bottom slot (a solver puts content there with `SolveSlot`, `src/puzzles/_shared/solve-slot.tsx`). The bar has previous and next buttons that walk every entry (across by number, then down by number), the active entry's label, clue and enumeration in at most two lines, and tapping the clue text toggles direction on a crossing cell. The pad's action row is Check cell, Reveal cell and Clues; Clues opens a bottom `Sheet` with the across/down list, and choosing a clue closes it. The above-grid clue line becomes screen-reader-only (it stays the single `aria-live` announcement of the clue, and `aria-atomic` makes a reader speak the label, clue and enumeration together) and the inline clue list is hidden. With the device keyboard on, the action row moves under the clue bar.

### 4.6 Content as code

- **Where puzzles live.** Curated puzzles are TypeScript files in `content/<type>/<slug>.ts`. Each one exports `{ meta, content }`, typed and validated by that type's `contentSchema`, which is composed from the insert schemas (section 7.4.6).
- **Volumes.** A file that names a `volume` in `meta` must also give `volumePosition`, its 1-based place in that volume; a file without a volume must not. Positions are unique within a volume, and the authored order (not the slug) drives "Next in volume" and the representative puzzle of a type. `db:seed` writes puzzles one transaction each, so a puzzle taking a position another puzzle still holds moves that puzzle to the negative of its position until its own file is seeded; two puzzles can therefore swap places in one seed.
- **Verification.** `pnpm puzzles:verify` runs in CI. For every file it parses the schema, runs `derive.ts`, and runs the type's solver or uniqueness check (the word ladder checks validity only). A file's `meta` may carry a `reviewNote`, the human justification for a type whose uniqueness a machine cannot prove (odd one out), and `workings`, a worked derivation for review (napkin maths). Both are passed to the type's `verify(content, { reviewNote, workings })` and stripped before seeding, so they are never stored.
- **Chess positions are authored as FEN.** A Reverse Chess or chess problem content file gives its position as one `fen` string (the six FEN fields; a chess problem needs White to move and ignores the move clocks) instead of a piece list and scalar columns. The type's `contentSchema` parses it into the piece rows and the castling, en passant, side-to-move and move-clock columns, so the tables, `load` and `upsertContent` are unchanged and a FEN is never stored (section 7.4, rule 4). `ContentFile` is the authored shape (`z.input`) and `Content` the parsed one.
- **Seeding.** `pnpm db:seed` upserts by `(type_key, slug)`. Each puzzle's supertype, subtype and child rows are written in a single transaction, so the deferred subtype trigger (section 7.4.2) passes. Content is updated in place by natural key (upsert, then delete only the child rows the file no longer contains), so content row ids such as gears and rota workers are stable and `db:seed` never writes a `*_attempt*` table. A content change that removes a row attempt data references fails the seed for that puzzle with an error naming it, and that puzzle is left unchanged. Puzzles whose file is gone are removed. If any of them have attempts, the removal needs confirmation, because the attempts cascade with the puzzle: an interactive terminal lists each `<type>/<slug>` with its attempt count and asks `y/N`, and without a TTY (Vercel build, CI) `SEED_CONFIRM_REMOVE` must list them (comma-separated `<type>/<slug>`, or `all`). Unconfirmed, the seed removes nothing and exits non-zero. Daily gears, which have no file, are never removed.
- **Generated content.** Gears puzzles are produced by scripts and materialised through the same seeding path. Generated grid puzzles (sudoku, futoshiki, star battle, troix, railroad, norinori, reflections, kakuro, fillomino and later types) are committed content files: `pnpm puzzles:gen` writes `content/<type>/<slug>.ts` from a seed, a difficulty and a pinned generator version (a variant of a type registers its own generator, for example `sudoku-jigsaw`, chosen with `--variant`). The file exports its provenance (generator, version, seed) beside `meta` and `content`; it is never seeded, and the difficulty is `meta.difficulty`. `puzzles:verify` regenerates the puzzle from it and fails on any difference. Only daily puzzles, which have no author and no file, are materialised by the top-up script in every build: gears in `gear_daily`, grid types in `daily_puzzles` (T111).
- **Authored dailies (T205).** A content file of a type with no generator may carry `meta.daily` (an ISO date) to be that date's daily, written ahead and hidden until its day. A file with `daily` must not give `publishedAt`, `volume` or `volumePosition`: its `published_at` is London midnight of the date, derived by `upsertPuzzle` (`londonMidnight`), and the same transaction keeps its `daily_puzzles` row, whose `generator_version` is null (null means authored). Changing the date moves the row (`db:seed` first moves every re-dated daily, with its `published_at`, in one transaction, so a run of dates can be shifted or swapped in one seed), dropping `daily` from the file deletes it, and deleting the file removes the puzzle (`db:seed` still never removes a row with a generator version). `puzzles:verify` fails two files of one type with the same `daily`, and a `daily` file for a type listed in `src/config/daily-types.ts`; its daily regeneration and 180-day window checks look only at generated rows, and the top-up never touches an authored one. An authored daily is a daily everywhere a generated one is: the 14-newest Daily shelf (ordered by the daily's date, whatever the title; the date is shown beside a title that does not already carry it), the Desk's Today (every `daily_puzzles` row dated today), quick play's "today's daily first", no New marker, and no recommendation or favourites-digest entry. It is invisible before its date through `published_at` alone.
- **Hidden puzzles (T219).** A file's `meta.hidden` publishes the puzzle without listing it: it gives either `place`, where it is tucked on the Desk (a drawer, `left-top` to `right-bottom`, or `under-pad`), or `caseSlug` and `casePosition`, one of a case file's puzzles, which lies where its case file lies. A hidden puzzle is never a daily and never in a volume or a weekly pair. It is left out of every listing through `isListed` (`src/lib/data/puzzles.ts`: published, with no `hidden_puzzles` row): the Collection, type pages and their prerendered params, quick play, the weekly pair, recommendations, favourites, the digest email and the Casebook's per-category totals; the sitemap lists no puzzles. Its solve page works like any other (`getPuzzleSummary` and `getPuzzleForPlay` read published, not listed), and once opened it counts in the Casebook like any puzzle.
- **The desk's content (`content/desk.ts`, T219).** The case files (slug, title, the drawer they lie in and the police report's paragraphs) and the locks. A report paragraph is a string, always shown, or `{ body, revealPosition }`, shown once the case's puzzle at that `casePosition` is solved, or `{ body, closesCase: true }`, shown once every puzzle of the case is solved; a case is open until then, and a player sees only the paragraphs revealed to them (T229). A lock sits on a top drawer (`left-top`, `right-top`) and holds any of: `solveThreshold`, `puzzles` (named puzzles solved), `types` (every listed, curated puzzle of the type solved) and `keys` (hidden puzzles solved elsewhere on the desk); all of its conditions must hold. Its `hint` is what the shut drawer says; without one the Desk says what opens it, with the player's count. `db:seed` writes case files before the puzzles and rewrites the locks after them (`scripts/seed-desk.ts`). `puzzles:verify` fails a paragraph revealed by a position the case does not have, a paragraph both revealed and closing, a case file with no closing paragraph, a hidden puzzle with no location, a case slug with no case file, a case file with no puzzles or with gaps in its positions, a lock with no condition, a lock naming a puzzle or type that does not exist, a key that is not hidden or lies in the drawer it opens, and a hidden puzzle in the weekly schedule.
- **What this gives us.** Reviewable diffs, git history and rollbacks for content. Every Neon preview branch also gets real content.

### 4.7 Quick play

Research and reasoning: `docs/research/quick-play.md`. `/play` starts any puzzle and `/play/[kind]` one of a kind, with no choice made by the player.

- **Kinds** (`src/config/quick-play.ts`): Crossword (`crossword`), Sudoku (`sudoku`), Word games (`anagram`, `word-ladder`, `word-search`, `word-wheel`, `acrostic`), Chess (`reverse-chess`, `chess-problem`) and Gears (`gears`, `gear-train`). A parameter resolves to a named kind first, then to any registered type key (`/play/kakuro`); no parameter means every type.
- **The pick** (`src/lib/quick-play.ts`, a pure function):
  1. Resume: an unfinished puzzle of the kind with saved state, last touched within 7 days, newest first.
  2. Otherwise an unsolved puzzle: a type is chosen at random among the kind's types that still have one, avoiding the type offered last when another is available.
  3. Within the type: today's daily if unsolved; else the unsolved curated puzzle whose difficulty is nearest the median of the player's solves in the kind (difficulty 1 with none), ties in authored volume order; else the newest unsolved earlier daily.
  4. A puzzle already offered in this sitting is passed over while another remains.
  5. With nothing left the kind is finished, and the page says so and links to the other kinds and the Collection. When `/play` itself is finished every kind is too, so it links to the Collection only.

  Unpublished puzzles, dailies dated after today and The Snowed-In Case's volume are never picked.
- **Entry points** (T203). Every one is a plain link with `prefetch={false}` (a prefetch of a stale route would cost ISR writes, section 7.7), and labels come from the config: the header's Play, the Collection's strip, a type page's Play one, the Desk's Play anything and the manifest's `shortcuts` (Play anything, Crossword, Sudoku). Where the Desk shows its 3D hero in place of the shelves, the header button is the entry point.
- **Never in a cached render.** The route is a static shell with no pick in it. After mount a client component reads the signed-out player's progress from `localStorage` and this sitting's offered ids from `sessionStorage` (the newest 500 of each, the action's limit), calls the `pickPuzzle` Server Action and replaces the history entry with the puzzle's URL (`router.replace`, so Back returns to the page the player pressed Play on). Signed in, the action reads the account's history and ignores the client's. The candidate list is the only cached read (tag `puzzles`); the action reads the session and writes nothing.

---

## 5. Flagship puzzles

### 5.1 Reverse Chess

The tagline, from the show: _"Instead of having to work out what comes next, you deduce what came before."_ There are three modes.

#### Mode A: "The Last Move" (single retro move)

**Prompt:** a position with side-to-move. It is stored as one row per piece plus scalar castling and en passant columns, and the FEN for `chess.js` is derived in `derive.ts`. Content files write the position as a `fen` string (section 4.6), which `contentSchema` parses into those rows. The question is "What was the last move?" The side to move is shown as a king glyph in that colour, never as a checkbox-like swatch.

**Answer:** the player drags a piece **backwards**, from its current square to its origin square. If the move was a capture, they choose the uncaptured piece (type plus colour, or "none") from a piece tray, and that piece is placed on the vacated square. Promotions are undone by turning the piece back into a pawn (there is a toggle). En passant and castling un-moves are supported.

**Engine:**

- Built on `chess.js` (v1.4). The retro move `{ from, to, uncapture?, unpromote?, special? }` is applied to build the prior position.
- That position is validated: `chess.js` must load it as a legal FEN, and the side that is *not* to move must not be in check in the prior position.
- The forward move is then replayed with `chess.js`. Its piece placement and side-to-move must equal the puzzle FEN.
- Finally, the answer must match the authored solution. The authoring script guarantees uniqueness.

**Authoring script (`pnpm puzzles:verify`):** for each Reverse Chess puzzle,

1. enumerate every pseudo-legal retro move for the side that just moved, across all uncapture options;
2. keep only those that pass the validation above, plus the extra legality rules we enforce (pawn count ≤ 8, no pawn on the back rank, bishop-colour feasibility, plausible piece counts);
3. require exactly one survivor.

Full retrograde legality (reachability from the start position) is not computed. Curated puzzles must be reviewed by hand for it, and the script prints a reminder.

**Difficulty ladder:**

1. The last move is forced because the king is in check.
2. Captures with uncapture.
3. Promotions, en passant and castling.
4. Positions where most of the candidate un-moves create an impossible check.

#### Mode B: "Unwind" (N retro moves)

The position is given and the player must take back **N** half-moves (N = 2–6, or up to 16 for a Proof Game) to reach a stated earlier position or condition, for example "before the bishop was captured" or "the moment White last castled".

- **The goal is data, not prose.** Each Mode B puzzle has exactly one goal: a predicate on the position reached after the N-th retro move, stored as one row in `reverse_chess_goals` (a `retro_goal_kind` plus the display text shown to the player) and one row in the subtype table for that kind. The kinds are:
  - `piece_on_square`: a piece of a colour and type stands on a square ("before the black pawn left a7");
  - `castling_right`: a colour can still castle on a side ("the moment White last castled");
  - `piece_count`: a colour has exactly this many pieces of a type ("before the bishop was captured");
  - `initial_position`: the chain reaches the standard starting position ("Proof Game", below). It takes no parameters, so it has a `reverse_chess_goals` row and no subtype row.
- **Entry.** The player builds the chain one retro move at a time, as in Mode A (drag a piece backwards, choose the uncaptured piece, toggle Unpromote or En passant). A king dropped two files from its home square is read as a castling un-move, so castling needs no control. The list shows each take-back as the forward move it undoes. Undo removes the last move.
- **Checking.** Wrong steps are allowed until Check is pressed, which flags the first invalid step. An answer is correct when it has exactly N plies, each is a legal retro move on the previous prior position (including the Mode A material rules), and the final prior position satisfies the goal. The authored chain is not compared: any chain that does this is accepted.
- **Authoring (`pnpm puzzles:verify`).** Exactly one chain of N retro moves may reach the goal, and it must be the authored one. The verifier searches every chain of N enumerated retro moves, so N is bounded in practice by how many retro moves each position has.
- **Proof Game (`initial_position`).** The hub presents it as its own mode, **Mode C: "Proof Game"**, though it is an Unwind goal kind and shares Mode B's tables and solver. The position is the end of a real game and N is its length in half-moves, up to 16. The player takes back every move with the same Unwind solver, and the goal text reads "Back to the starting position". N is derivable from the position, `2 * (fullmove - 1) + (1 if Black is to move)`, so a deferred trigger requires `ply_count` to equal it (section 7.4.5).
  - **Checking.** The answer has exactly N plies, each a legal retro move, and the last prior position has the standard starting placement with White to move. The chain is then reversed and replayed forward with `chess.js` from the standard starting FEN, and must reproduce the puzzle position exactly: placement, side to move, castling rights and en passant square. The retro engine cannot restore a lost castling right (un-moving a king or rook gives none back), so the forward replay is the source of truth for rights.
  - **Authoring.** `puzzles:verify` runs a forward search (`proof-search.ts`) from the starting position instead of `goalChains`. It counts the games of exactly N plies that end at the position, requires exactly one and requires it to be the authored chain reversed. Games that differ in move order are different games. The search prunes with admissible lower bounds on the moves each side still needs (pieces off their target squares, captures implied by the material, pawn file changes) and remembers dead positions by (position, plies left). Each puzzle must verify within a few seconds, and the verifier gives up after 5 million positions.
- Entering a take-back of a double pawn push does not need the en passant square to be shown: a position built by an earlier take-back has no en passant square of its own, so the replay compares it only when it has one. `goalChains` enumerates with the same rule, so the verifier counts every chain that Checking accepts.
- A **descriptive notation** toggle shows the move list in old notation ("N–Q1"), as in the Henry scene. It is a user setting (`user_settings.chess_notation`) with algebraic as the default. Signed-in players save it to their settings, and signed-out players keep it in `localStorage`. Notation is derived from the forward move and the position before it (`derive.ts`): files are named after the piece that starts on them (QR, QN, QB, Q, K, KB, KN, KR), ranks count from the mover's own back rank, captures name the captured piece (`PxP`), and the origin square is added only when two pieces would otherwise read the same (`R(KR1)-Q1`).

#### Mode D: "The Rota" (S1E4 case-style)

This mode is non-chess retro deduction on an 8×8 site grid. The board is drawn as a chessboard of numbered work zones, with labels A–H and 1–8.

**Payload:**

- the final positions of 6–10 named workers (tokens);
- their **intended** rota positions;
- the **case**: a `brief` (1–280 characters, the incident sheet, with the hazard zone and the pinned zone in bold) and `victimWorkerId`. The hazard zone is the victim's **final** square, derived, never stored; the pinned zone is the victim's intended square;
- 5–8 clue statements, each with a nullable `speakerWorkerId`. A spoken clue is a worker's statement ("Ojay: I never went near row 1"); an unspoken one is a site log (`unpowered_square`), a site rule (`adjacent_only`) or the supervisor's count (`max_swaps`), labelled from its kind.

**Goal:** reconstruct the **ordered sequence of swaps**, backwards from the final state, that turns the intended rota into the final state, then **accuse**: name which of the two workers of the first swap insisted on it. The answer is `{ swaps, instigatorWorkerId }`. The accusation is decidable because of the `not_instigator` clue kind ("Gwyn: I never ask for swaps. People ask me."), which clears one of the two workers of step 1.

**UI:** drag two tokens to "unswap" them. Each unswap pushes a step onto a visible stack, drawn as a red pencil line between the cells. Undo pops a step.

**Clue meanings** (all evaluated on the sequence applied forwards from the intended rota, and all prefix-checkable so `solve` can prune):

- `adjacent_only`: every swap is between workers in orthogonally neighbouring zones at the time of the swap.
- `unpowered_square`: no swap involves a worker standing on that zone at the time of the swap.
- `never_in_rank`: the named worker is never in that row, in any state, the intended and final rotas included.
- `not_instigator`: the named worker did not insist on the first swap. It says nothing about the swaps themselves, so it never prunes `solve`; it only decides the accusation.
- `max_swaps`: a cap on the total length of the sequence (not per worker), for example "No more than 5 swaps were made". A per-worker cap of 1 would make every swap disjoint and the order could never be deduced.

**Uniqueness:** the answer is the one shortest valid sequence. `solve` returns only the shortest sequences, and `check` requires the stored length, so undo-padded sequences are neither counted nor accepted. `puzzles:verify` (the `verify` hook) requires that `solve` returns exactly the stored sequence (each swap compared as an unordered pair), that every worker has an intended and a final zone, that the two rotas use the same set of zones, that the authored instigator is in the first swap, that the `not_instigator` clues clear exactly one of the two workers of step 1 and never the stored instigator, that a `never_in_rank` text names its row and an `unpowered_square` text its square, that the brief names and bolds the hazard and pinned zones, that at least one clue is spoken and at least one is not, and that a `max_swaps` clue caps the sequence below the stored length + 2. Every sequence between the two rotas has the same parity of length, so that cap leaves the stored sequence as the only one that satisfies every clue, and a player is never rejected for a longer sequence that breaks no clue.

**Accusation and summing-up:** the instigator is authored data (`rota_solutions.instigator_worker_id`, one of the two workers of step 1) and is part of the answer. `check` requires it to equal the stored one, after the sequence checks, and a wrong accusation with a right sequence fails like any wrong answer, with no hint which part was wrong. Only for a correct answer, `check` returns `epilogue` as the forward timeline, a list: one line per step (both names, the excuse authored in `rota_solution_swaps.excuse`, and how far the swap left the victim from the hazard zone, derived from the placements) and a confession line naming the instigator. The solve chrome renders an array epilogue as a list under the stamp; other types keep returning a string. Excuses are never shown during the solve, because confirming an excuse would confirm the step. An attempt stores the chosen worker (`rota_attempts.instigator_worker_id`) so the choice survives a reload.

**Case sheets:** the brief sits above the board on a `paper-sheet` under the small caps line "Incident sheet"; the intended rota is a second sheet, "The rota as pinned up that morning"; the how-to paragraph is a collapsible "How to play", closed by default. The hazard zone is hatched in `--ludwig-red` and named "D3, where Hobb was found"; the victim's token has a red border that follows it as it is unswapped. Clues render in voice: `Colm: "..."` for a spoken clue, the source in small caps for an unspoken one; a broken clue reads "Colm's statement does not hold" or "The site log does not hold". Tapping or focusing a clue highlights the speaker's token and the squares its predicate names, until the next action. Once the rota is restored the solver asks "Who insisted on the first swap?" as a radio group of the two step-1 workers, and Check is withheld until one is chosen.

**Solver:** the board shows the final rota. Each unswap is pushed on the stack, which is kept in forward order (the newest unswap is the first forward swap). Clues are evaluated in the browser once every worker is back on the intended rota, and a broken clue is marked as not holding. `check` also returns the position of the first broken clue as `violatedClue`. It is computed from the payload and the answer alone, so the shape of the result never hints at the solution.

**Check:** the sequence, applied forwards from the intended rota, must yield the final state and satisfy every clue predicate. Clues are stored as typed predicates: one subtype table per clue kind (section 7.4.4), not free text, so the checker can evaluate them. Each clue row also carries its display text.

**Engine:** a pure `rota.ts` with `applySwaps`, `validateClues`, and a brute-force/BFS `solve` used by the verify script to prove uniqueness.

**Board styling (all modes):**

- Paper and ink squares: light squares `--paper`, dark squares `--ink`, with paper-grain texture.
- Pieces are white, oversized and sculptural with a long blue-grey drop shadow, echoing the title sequence.
- The last retro move is drawn as a hand-drawn red arrow pointing **backwards**.
- Captured or uncaptured pieces "topple" into the tray.

### 5.2 The Gear Puzzle

**Display name:** "The Gear Puzzle". The subtitle reads _(definitely not "Slidey Circles")_ and links to the show quote.

#### 5.2.1 Concept

A diagram of **dancer-gears** on a circular floor, with the **victim** at the centre. Gears mesh with their neighbours, so turning one turns them all ("all of which move in conjunction with each other"). The dance runs **8 figures**. In each figure every gear travels **in** to the centre ring while turning, then travels **out** to the **opposite** side, **one slot further round the floor**, turning in the reverse direction. Over the eight figures the gears therefore progress round the floor, and no two convergences share a floor arrangement. Each gear carries a **field of vision**, a wedge marked with small Xs. The player must find the crank setting, and the one convergence of the eight, at which **every gear faces away from the victim except one**, and then name that one: the killer.

The **"Fix the Diagram"** variant reproduces the episode's twist. The diagram as printed has **no** solution, and the player may **swap up to K starting slots** (K = 1–2) to make it solvable. This variant needs a stated uniqueness rule, given below.

#### 5.2.2 Formal model

All arithmetic is integer, in **teeth** and **slot** units, so solutions are exact.

```
Floor:
  S          number of slots on each ring (a multiple of 4; default 12, so slot angle = 360/S)
             S/2 + 1 is then odd and coprime to S, so for S >= 8 the 8 convergences all have different floor arrangements
             one symmetry remains when S/2 < 8: figure f + S/2 is figure f turned half a turn. If every T_g has the
             same power of 2 (all 8, or {8, 24}, ...), a crank shift δ with δ ≡ T_g/2 (mod T_g) for every g maps
             each win at f to one at f + S/2, so such diagrams are never unique at S = 8, and at S = 12 only with the win at f = 3..6
  outer ring (start/rest positions), inner ring (convergence positions)
  victim at the centre O

Gear g:
  T_g        tooth count ∈ {8, 12, 16, 24}
  s_g        starting slot (0..S-1) on the outer ring
  o_g        initial facing, in teeth (0..T_g-1); facing angle = o_g * 360/T_g
  h_g        half-width of the field of vision, in degrees (default 45; 30 on hard)
  d_g        spin sign ∈ {+1, -1}, derived from the mesh graph

Mesh graph M:
  undirected edges between gears that touch on the diagram
  must be bipartite (else the train locks); d_g = +1 / -1 by 2-colouring from the driver gear D
  must be connected: every gear is reachable from D (an unmeshed gear would not turn); generators and puzzles:verify reject disconnected diagrams
  meshed gears share linear tooth travel, so turning the train by k teeth turns EVERY gear
  by exactly k teeth: Δangle_g = d_g * k * 360/T_g

Dance parameters (per puzzle):
  m_in       teeth turned while travelling in (figure f, towards convergence f)
  m_out      teeth turned while travelling out (reversed direction)
  m_in ≠ m_out, so the net drift per figure is Δ = m_in - m_out ≠ 0
  F = 8      figures

Player input:
  c          crank: teeth by which the driver is pre-turned before the dance, 0 ≤ c < L,
             where L = lcm(T_g over all g)

State at convergence f (1..8):
  slot_g(f)    = (s_g + (f-1) * (S/2 + 1)) mod S   // opposite side AND one slot further each figure
  pos_g(f)     = inner-ring point at angle slot_g(f) * 360/S
  teeth_g(f)   = o_g + d_g * (c + m_in + (f-1) * Δ)
  facing_g(f)  = (teeth_g(f) mod T_g) * 360 / T_g
  bearing_g(f) = angle from pos_g(f) to O          // = slot angle + 180°
  sees_g(f)    = angularDistance(facing_g(f), bearing_g(f)) ≤ h_g

Angle convention:
  slot s sits at s * 360/S degrees, and a +1 tooth rotation increases the facing angle
  the boundary is inclusive (≤)

Win condition:
  exists (c, f) such that |{ g : sees_g(f) }| = 1
  answer = (c, f, killer g)
```

**Uniqueness requirement (verified at generation):** exactly one pair (c mod L, f) satisfies the win condition. m_in and m_out never change the number of wins: for each f, c ↦ c + m_in + (f-1)Δ is a bijection mod L, so they only shift the crank of each win.

The search space is L × 8, at most lcm(8,12,16,24) × 8 = 384 cells, so brute-force verification is instant and can also run on the client for a live "sightline preview".

**Fix the Diagram:** the printed diagram has zero solutions. The player may swap the starting slots of up to K pairwise-disjoint pairs of gears (an unordered set, so each gear moves at most once). Uniqueness here means exactly one such swap set (of size ≤ K) yields a diagram with exactly one (c, f) solution. Search size is C(N,2)^K × L × 8, which stays under about 10⁶ for N ≤ 12 and K ≤ 2. It runs in the generator only, never on page load.

**Expert rule (optional flag `occlusion: true`):** a gear's line of sight to O is blocked if the segment pos_g(f) to O passes through another gear's disc at that convergence. This nods to the S1E3 "perceptual puzzle".

#### 5.2.3 Generator

`src/puzzles/gears/generate.ts`: `generateDiagram(seed, difficulty)`, `generateFixVariant(seed, difficulty, K)` and `repairsOf(diagram, K)`.

Randomising and accepting does not work: a random diagram has a win (exactly one gear sees) at about a third of its (c, f) cells, so a unique diagram is essentially never drawn. The generator therefore **plants and covers**:

1. **Plant.** Draw the killer and one moment (c, f) where it sees the victim.
2. **Cover.** Split the other gears into twin groups of 2 or 3. Twins share teeth, spin sign (slot parity) and offsets aligned to their slot difference, so they see at exactly the same moments (every bearing shifts identically each figure, so twins stay in sync). A group is never alone, so the only possible win is the killer seeing while no group does. Choose groups greedily to cover every moment where the killer sees, never the planted one.
3. **Local search.** While moments remain uncovered, re-draw one group at a time and keep the change if it uncovers fewer moments.
4. **Gate.** Accept only if brute-force `solveAll` finds exactly one win.
5. **Fix the Diagram.** Take a unique diagram, swap the starting slots of K disjoint gear pairs, and accept if the printed diagram has zero solutions **and** that swap set is the only set of at most K disjoint swaps (`repairsOf`) giving exactly one solution.
6. Seed with mulberry32 over a string hash of the seed, so a daily diagram is reproducible from its date seed.

Layout: gears sit on distinct slots; the spin sign is the slot parity, so every mesh joins slots an odd number apart. Meshes are ring edges (adjacent slots) plus the fewest, shortest, non-crossing chords that connect the gears. Presets (`presets.ts`) use 12 slots and the teeth 8 and 16 with an odd gear count, the sizes that the covering step was measured to handle; see the ticket report. The board's performance budget was measured on 11 gears, so `limits.ts` caps every stored diagram (curated or daily) at 11 gears with 8, 12 or 16 teeth, enforced by `puzzles:verify`, and the `preview` e2e check guards the layout count while the dance plays (`e2e/gears-layout.spec.ts`).

Curated diagrams live in the DB like any other puzzle. Generated ones are materialised into `puzzles`, `gear_puzzles` and their child tables by a script, so checking stays server-side.

**Daily diagrams (T036, T139).** From T139, daily diagrams come from `generateDailyDiagram`, which also draws 12-tooth gears at medium, hard and expert (`dailyPresets` in `presets.ts`; easy keeps 8 and 16, because no mix with 12 teeth has a unique diagram at 7 gears). Curated content and Fix the Diagram keep the 8 and 16 presets. Gear dailies store no generator version and `puzzles:verify` only re-solves them, never regenerates, so stored dailies are untouched. `pnpm puzzles:gen-gears --from YYYY-MM-DD --days N [--difficulty-cycle easy,medium,hard,expert]` generates with `seed = date`, writes slug `daily-<date>` through the per-puzzle transaction `db:seed` also uses (`upsertPuzzle` in `src/lib/data/puzzle-upsert.ts`) and links it in `gear_daily` in the same transaction. Daily puzzles belong to no volume, have `published_at` at the start of that date in `Europe/London` (future dailies stay hidden), and their difficulty column is the preset index plus 2 (easy 2 to expert 5). The difficulty cycles by date (days since 1970-01-01 modulo the cycle length), so a date's difficulty doesn't depend on which run generated it. `db:seed` never removes a puzzle linked in `gear_daily`; any other puzzle without a content file is removed. A date that already has a `gear_daily` row is skipped, so a published daily never changes. `puzzles:verify` also re-solves every `gear_daily` puzzle in the database and compares it with its stored solution. `pnpm puzzles:top-up-dailies` (T155) runs in every Vercel build and fills `gear_daily` from today (London) through today + 400 days, writing only missing dates; there is no cron.

**Daily grid puzzles (T111).** `pnpm puzzles:gen-daily --type sudoku --from YYYY-MM-DD --days N` generates a daily for any type listed in `src/config/daily-types.ts` (sudoku, troix, kakuro, word-ladder and gear-train for now; another type joins by registering its generator in `generators.ts` and being listed). The generator is the one registered under the type key, at its newest version; `seed = date`; difficulty is `1 + days since 1970-01-01 mod 5`, so a date's difficulty never depends on the run; slug `daily-<type>-<date>`; `published_at` is the start of the date in `Europe/London`; no volume. Each puzzle is written by `upsertPuzzle` in a transaction that also inserts its `daily_puzzles` row, which stores the generator version, so a published daily never changes and `puzzles:verify` can regenerate it. A date with a row for the type is skipped; each date's transaction takes an advisory lock on `(type, date)` and re-checks, so overlapping runs skip each other's dates. `db:seed` never removes a puzzle linked in `daily_puzzles`. `puzzles:verify` regenerates every `daily_puzzles` row from its stored version, seed and difficulty, re-solves it with the type's `verify`, and fails if the stored puzzle differs. `pnpm puzzles:top-up-dailies` (T155) runs in every Vercel build, after `db:seed`, and keeps today (London) through today + 400 days for gears and each daily type, writing only missing dates. It starts no new date after its run budget (900 s, `TOP_UP_BUDGET_SECONDS` overrides it), prints a `pending` count per type and exits 0, so a cold database can never fail a build; the next build resumes. Release is by `published_at`, so the top-up only extends the window. `puzzles:verify` fails a daily table that has rows but whose latest date is under 180 days ahead. The type page lists the 14 newest published dailies on a "Daily" shelf above the curated puzzles; older dailies stay published, keep their URLs and still count towards the Complete badge.

**Preset evaluation (T037).** `pnpm puzzles:gears-report` measures every preset over 500 seeds (`playtest-0` to `playtest-499`) and exits non-zero if any threshold fails:

| Measure | Definition | Accept |
|---|---|---|
| Near misses | mean number of (c, f) cells where exactly 0 or exactly 2 gears see the victim | >= 3 |
| Solution spread | largest share of solutions at one convergence f | <= 25% |
| Untouched dial | share of solutions with c = 0 | < 5% |
| Churn | mean number of gears whose `sees` flips between consecutive convergences, at the solution crank | >= 1 |
| Acceptance | accepted diagrams over plant-and-cover draws | >= 2% |
| Generation time | mean `generateDiagram` wall time | < 50 ms |

Tuning result: gear counts (7, 9, 9, 11), half-widths (45, 45, 30, 30), 12 slots and teeth 8 and 16 in `presets.ts` already met every threshold, so they are unchanged. The one lever that needed tuning was `m_in` and `m_out`: they only relabel the crank, so the generator redraws them until the answer is not crank 0, which would hand the player the crank step (about 6% of solutions at L = 16 otherwise).

| Preset | Near misses | Max f share | c = 0 | Churn | Acceptance | Mean ms |
|---|---|---|---|---|---|---|
| easy | 84.6 | 19.0% | 0.0% | 3.25 | 22.8% | 0.47 |
| medium | 73.6 | 16.8% | 0.0% | 3.73 | 51.6% | 0.24 |
| hard | 92.8 | 15.6% | 0.0% | 2.77 | 40.0% | 0.31 |
| expert | 83.7 | 16.2% | 0.0% | 3.26 | 60.7% | 0.24 |

#### 5.2.4 Interaction

**Board.** An SVG floor of textured paper with two faint concentric rings and slot ticks. Gears are drawn as ink-outlined cogs with their tooth count visible. Each field-of-vision wedge is drawn as a fan of small red Xs, as described in the show.

**Controls:**

- **Crank:** drag-rotate the driver gear, or use ± tooth buttons and arrow keys. Every meshed gear turns live, in the correct direction and ratio.
- **Dance scrubber:** a timeline of 8 figures, 16 half-phases, with play/pause. Animation interpolates position along an in/out path and rotation, using `motion`.
  - The timeline position runs 0 to 16 in half-phases, and half-phase 2f - 1 ends at convergence f (markers 1 to 8). Gears move in a straight line, outer ring to inner ring and back out to the next figure's slot, and turn linearly by +m_in and then -m_out teeth. Interpolation is presentation only: at a marker the board equals `stateAt` exactly.
  - Keys on the scrubber: Left and Right move one half-phase, Home and End jump to markers 1 and 8, Space plays or pauses. Play dwells on each convergence. With reduced motion, Play steps from marker to marker with no interpolation.
- At each convergence the victim marker shows which gears "see" it: thin red sightlines appear from those gears, and an `aria-live="polite"` line announces the count.
- **Accuse:** choose the convergence and the killer gear, then submit. The submission contains (c, f, g).
- Fix the Diagram: tap two gears to swap their starting slots. The swap count is shown as "Adjustments: 1/2".

**Accessibility:** a fully keyboard-operable crank and scrubber, a textual state table ("Gear C: facing 135°, sees victim: no") behind a toggle, and colour that is never the only signal (Xs versus dots).

**Show-accurate copy:** the intro card quotes John: _"Gears usually just rotate, but these rotate AND move in and out."_

#### 5.2.5 Mode B: "Classic Gear Train"

The dancer diagrams (sections 5.2.1 to 5.2.4) stay the main version of the Gear Puzzle. Mode B is the classic gear puzzle the detectives play at the station (section 1.3). It is its own `gear-train` type, presented inside the gears hub after the dancer sections, the way the Rota sits inside Reverse Chess.

**Payload:**

- a pegboard of `rows × cols` pegs (4 to 12 each way);
- the **driver**, a fixed cog that always turns clockwise, and the **target**, a fixed cog with a required direction (clockwise or anticlockwise);
- **bolts**, pegs that block placement;
- an **inventory**: how many cogs of each size the player may place. It usually holds more than the answer needs.

**Goal:** place cogs from the inventory on free pegs so that the driver turns the target in the required direction. Every cog placed must be needed.

**Formal model** (integers only, in peg units):

```
Cog:
  T          teeth ∈ {8, 16, 24}
  r          pitch radius = T / 8 pegs (1, 2 or 3)
  (row, col) the peg it sits on

Two cogs a, b, with d² = Δrow² + Δcol²:
  mesh       d² = (r_a + r_b)²       (axis-aligned, or a 3-4-5 diagonal for r_a + r_b = 5)
  collide    d² < (r_a + r_b)²

A cog collides with a bolt when the bolt's distance² from its peg is ≤ r².
Every disc lies on the board: r ≤ row ≤ rows - 1 - r, and the same for col.

Train: the mesh graph over the driver, the target and every placed cog.
  spin signs by 2-colouring from the driver (the shared spinSigns used by gears)
  jammed     the graph is not bipartite

A placement (a set of (row, col, teeth)) is valid when:
  1. every cog is on a free peg (not a bolt, not the driver's or target's peg), one cog per peg
  2. no more cogs of each size than the inventory holds
  3. no two cogs collide (the driver and target included), no cog collides with a bolt, every disc is on the board
  4. every placed cog and the target are reachable from the driver
  5. the train is not jammed
  6. the target's spin sign matches the required direction
  7. minimal: removing any one placed cog disconnects the target from the driver
```

Rules 4 and 7 together mean a valid placement is an induced path from the driver to the target: no cog meshes with anything but its two neighbours on the chain. The target's direction then comes from the chain's length alone.

**Speed is not a goal.** In a simple train the ratio between the driver and the target depends only on their own teeth, whatever the idlers between them. A speed goal would need compound cogs (two on one axle), which v1 leaves out.

**Uniqueness:** exactly one valid placement, compared as a set of (row, col, teeth). The `verify` hook runs `solve`, a depth-first search over induced paths that grows a chain from the driver one meshing cog at a time, prunes by collision, bolts and the remaining inventory, and records each chain that reaches the target with the right sign. It caps the count at 2 and requires exactly the stored placement. Authoring follows Mr Todd's principle: plant the chain, then add bolts and decoy cogs until every other chain is gone.

**Answer and check:** the answer is the placement. `check` validates rules 1 to 7 against the payload and compares the set with the stored solution. Uniqueness makes the two agree, so a valid placement is never rejected. Every rule can be checked from the payload alone, so the solver evaluates them live without any solution data.

**Interaction:**

- **Board:** an SVG pegboard on textured paper. Pegs are small ink dots and bolts are ink hex heads. The driver carries a red crank handle, and the target shows its required direction as a hand-drawn arrow. Cogs reuse the gears board's cog drawing, with the tooth count visible.
- **Place:** drag a cog from the inventory tray onto a peg. With the keyboard, choose a size in the tray, move a peg cursor with the arrow keys and press Enter. Select a placed cog and press Delete, or tap it, to return it to the tray. A placement that breaks rule 1, 2 or 3 is refused with an `aria-live` notice naming the reason.
- **Live train:** every cog connected to the driver turns, at its own speed and direction (a CSS keyframe rotation per cog, one revolution in `3 s × teeth / 8`). A jammed train does not turn, and the cogs on its odd cycle are marked with a red X. A status line reads, for example, "The target turns anticlockwise. Cog at C4 isn't needed." With reduced motion, direction arrows replace the spinning.
- **Check** submits the placement.

**Engine:** a pure `engine.ts` with `meshes`, `collisions`, `trainOf` (signs, jam and reachability), `validate` (rules 1 to 7, naming the first broken one) and `solve`. `spinSigns` moves from `gears/engine.ts` to `src/puzzles/_shared/` now that a second type uses it.


### 5.3 Trails

A trail is a short run of linked puzzles released day by day around a date. The first, **The Snowed-In Case** (PLAN M9, design in `docs/research/snowed-in-case.md`), is an unofficial fan piece with an original story; only John "Ludwig" Taylor is from the show. T187 builds the teaser; T179 adds the steps, the lock and the environment override.

- **Constants (`src/config/trail.ts`).** `AIR_DATE` is the Christmas special's broadcast date, confirmed as 9pm on Boxing Day (`2026-12-26`). `stepReleaseDate(step, airDate?)` gives the day step `n` of `TRAIL_STEPS` (7) opens: the air date minus `7 - n` days, so 20 to 26 December 2026. Nothing types a release date; the page derives "The first clue opens on 20 December" from it. The last step's line names its day by the occasion ("Opens on the day the special airs"); only the envelopes' postmarks print each release day, step 7's included (T242). `TEASER_DATE` (`2026-12-05`) is the day the teaser becomes public. `currentAirDate()` returns the optional `TRAIL_AIR_DATE` environment variable (ISO date, validated in `src/env.ts`) when set and `AIR_DATE` otherwise, and is the default of `stepReleaseDate` and of `runTrailReminders` (section 7.3); a preview sets a past date to open the whole trail, and production does not set it. A trail content file sets `publishedAt` with `stepPublishedAt(n)` (London midnight of the step's day), so `db:seed` re-dates existing rows in place when the anchor moves and attempts are untouched.
- **Visibility.** `isTeaserVisible(VERCEL_ENV, now)` is true outside production, and on production from London midnight on `TEASER_DATE`. Before it, `/snowed-in` answers 404, the home and Desk cards and the nav entry do not render and the sitemap omits the route. The check sits in cached reads (`src/lib/data/trail.ts`): `isTrailTeaserOpen` serves the nav, cards and sitemap, and `isTrailTeaserPublished` serves the page. Neither adds a per-visitor cache variant. Before the date `isTrailTeaserOpen` uses `cacheLife("hours")`, so the links can lag the date by up to an hour, and `isTrailTeaserPublished` uses the `unpublished` profile, so the 404 revalidates within a minute. The nav must not use the short profile: it would make every page regenerate each minute. Once the teaser is open the answer cannot change again, so both reads cache it with `cacheLife("max")`: the header is on every page, and an `hours` answer would make the pages that otherwise never regenerate (`/about`, the sign-in pages, the route shells) write to the ISR cache hourly for good (section 7.7's Hobby limits). That hourly cost is paid only on production between the merge and `TEASER_DATE`.
- **The volume.** The trail is the volume `the-snowed-in-case` (`TRAIL_VOLUME`, cover `ink`); a step's `volume_position` is its number, so "Next in volume" already walks the trail and links only to released steps. Release is by `published_at`: an unreleased step answers 404 at its URL like any unpublished puzzle, and a released step's URL opens for anyone.
- **The steps list (`/snowed-in`).** `getTrailSteps` (`src/lib/data/trail.ts`) reads the volume's puzzles in order, released or not, selecting only `id`, `type_key`, `slug`, `title`, `volume_position` and `published_at` (no payload, nothing marked (S)). It is cached with `cacheTag("puzzles")` and `hours`, so like the other shared reads the landing can show yesterday's states for up to an hour after London midnight; there is no midnight revalidation. The page always shows seven slots, so it renders with no steps seeded. A slot is in one of four states: _unreleased_ (number and "Opens 21 December", or "Not released yet." when its date has already passed, as on a preview with a past `TRAIL_AIR_DATE` whose step is not built; no title, id or link reaches the client), _locked_ (released, step before not solved; title, no link), _open_ (a link) and _solved_ (link plus the Solved mark). Step 1 is open once released. Solved marks come from the account when signed in (server, behind `<Suspense>`) and from the `localStorage` progress store when signed out. The lock is a property of this page only; there is no server-enforced lock. The step 7 slot reads "Opens on the day the special airs" until it is released. Each slot also carries `postmark`, its release day ("20 December" to "26 December"), stamped on its envelope; the air date is confirmed, so the seventh envelope's postmark gives it. The player-dependent states arrive after the shell: the list first renders with nothing solved, then takes the account's solved steps from the stream or, signed out, reads `localStorage` after hydration. `trailStepStates` and the slot type live in `trail-step-states.ts`, which imports no config, so the client list does not pull Zod or the lead-ins of unreleased steps into its bundle.
- **The cards (home page and Desk).** `TrailCard` shows while the teaser is open: before step 1 is released it gives the start date ("The first clue opens on 20 December.", link "Meet the suspects"), and from then it counts the released steps from `getTrailSteps` ("3 of 7 steps are open today.", link "Open the case"), so it lags London midnight like the landing. It is the same for every visitor. The card goes once London's date is more than `NEW_WINDOW_DAYS` (14) past the air date (`isCardWindowOver`); the nav entry and the route stay. `isTrailCardOver` (`src/lib/data/trail.ts`) caches that answer like `isTrailTeaserOpen`: `hours` while the card shows, when the home page regenerates hourly with the count, and `max` once it has gone, so the home page returns to regenerating only on a deploy or a `puzzles` revalidation.
- **The file on the Desk (T239).** While the card shows (from `isTrailTeaserOpen` until `isTrailCardOver`), the signed-in Desk's scenes also carry the trail as the case's own file: the page's file (T242) in miniature, a grey board 320 x 240 mm with its two spine rules and the typed label (Hollin Moor Hotel · Room 12, The Snowed-In Case), seven ruled boxes, one per step (a ruled diagonal: not out yet; empty: out and unsolved; a red tick: solved) and one line of state: FIRST CLUE 20 DECEMBER (from `stepReleaseDate(1)`, never the air date), 3 OF 7 CLUES ARE IN, 3 OF 7 SOLVED, or, once step 7 is solved, the red double-ruled CLOSED stamp. Its papers thicken a sheet per solved step. Red cord with an ink edge is tied once, front to back, over the bare board right of the label, with a bow halfway down, until the case is closed, when it comes off. On the desk it lies on the top's front right corner, the pencil along the front edge below it and the pawn and bishop between the nameplate and the tray; on the easel it stands on the plan chest's top, leaning back 32 degrees, 100 mm in from the back, its title clear of the name board above it (T247). Pressing or tapping it opens `/snowed-in`, as does its link in the hero's list ("The Snowed-In Case, 3 of 7 solved", or the state's words), and the scene's hidden description names it. `getDeskTrail` (`src/lib/data/desk.ts`) gives the Desk only `{ released, solved, closed }` (released from `getTrailSteps`, solved from `getSolvedPuzzleIds` over the seven step ids, closed when step 7 is among them), and the server's layout adds the first clue's day, which the card already prints: no title, no slug, no fact and never `CASE_CLOSED` or the summing-up. Where the scene does not show (reduced motion, no WebGL, no script) the card is the trail's place, and nothing changes.
- **Lead-ins.** Only the rota has a `brief`. `LEAD_INS` in `src/config/trail.ts` holds the lead-in for the other five steps, by puzzle slug, and the landing shows it beside the open step. `TrailLeadIn` (`src/components/trail/trail-lead-in.tsx`) shows the same text at the top of the step's solve page, so a player who arrives by "Next in volume" or a direct link reads it too. It takes only the slug, so the page keeps one shared render, and an unreleased step's solve page is a 404 before it is reached. On the desktop panel layout the solver gives up the lead-in's height (`--lead-in`), so the page still fits the viewport. On touch the lead-in is a button that folds to one truncated line on the first input or tap outside it, once that tap is over (on `click`, never `pointerdown`, so the page does not move under the finger and a board reading the tap's point, such as step 3's rooms, does not miss), and a tap unfolds it; the fold is client state in `LeadInText`, so the render stays shared. `TrailLeadIn` stays a Server Component and passes that one step's text down, so `LEAD_INS` is not in the client bundle and no unreleased step's lead-in reaches a browser. The acrostic's answer field does not autofocus on touch, so a long letter opens at its top. The puzzle types' schemas are unchanged.
- **The accusation (`accusation`, T182).** The trail ends with a puzzle type of its own, so the accusation gets an attempt, a Solved stamp, signed-out progress and a place in the Casebook, and a later trail can reuse it. The player chooses one option for each of who, how and when and presses Accuse; all three must be right, and a wrong answer says only that the accusation does not hold. The choices are saved as the attempt, so they survive a reload. The facts and what each rules out stay on the server (section 7.4.4); the solver shows only the brief and the options. A correct answer returns the summing-up as the epilogue (the facts in order, the conclusion, then the content's optional `summingUp` text, which is (S)), as the rota's timeline does. The solver draws its own Accuse button in place of the chrome's Check (`ownsCheckButton` in `src/puzzles/solvers.tsx`). Facts name their source puzzle by `(typeKey, slug)` in the content file, and `db:seed` writes the accusation after the types it names (it is last in the registry). There is no server check that the source puzzles were solved: the lock is soft.
- **The case file and the finished trail (T185).** Step 7 is `content/accusation/the-accusation.ts` (volume position 7, `publishedAt` from `stepPublishedAt(7)`): the brief, the who, how and when options, the six facts of the design document, each pointing at its source step, and the design document's summing-up (the lift behind the panelling, Marrable's certificate, the fire iron) as `summingUp`. `getTrailFacts` (`src/lib/data/trail.ts`) reads the sentence of every fact whose source is in the trail volume, by the source's puzzle id, and nothing else (`TRAIL_FACT_COLUMNS`: no elimination, no option); it is cached with the other shared reads. The lock is soft and signed-out progress is local, so the sentences can be fetched by anyone; that is accepted, and the eliminations stay (S). Under the step list the landing shows the case file, a typed report with one numbered line per fact step: the facts of the solved steps in step order (`data-fact`), and a ruled blank line for every step not yet solved. It sits inside the same `<Suspense>` as the solved marks, so it takes the account's solved steps, or `localStorage` signed out, with them. The page passes only the facts of released steps. When step 7 is solved, the report's conclusion is the closing text with a red CLOSED stamp; there are no share buttons and no confetti. The closing text names the answer, so it never ships with the page: `CASE_CLOSED` lives in the server-only `src/lib/data/trail.ts`. Signed in, the server adds it to the player's part of the list when the account has solved step 7. Signed out, the list reads the accusation's stored choices from `localStorage` and sends them to the `revealCaseClosing` action (`src/lib/actions/trail.ts`), which needs no session: `getCaseClosing` checks them against the solution like any answer and returns the text only for the right accusation of the trail's published step 7, and null otherwise. If the call fails, the case file says the last page could not be fetched. The summing-up is the accusation's epilogue, not repeated on the landing. A solved trail step's footer shows its fact and "The case file", a link back to `/snowed-in`, and words the way on for the hotel: "Next clue" on steps 1 to 5 and "Make the accusation" on step 6, in place of "Next in volume". The solve page reads `getTrailFacts` only when the puzzle's volume is the trail. On the desktop panel a trail step's footer uses the 120px stamp, and an epilogue in lines (the rota's timeline, the accusation's summing-up) takes the height the section has left under the rest of the footer, cut at a whole line; where not even one line fits (step 6 at 1280×650, under its lead-in and fact) the footer itself is the scroll area.
- **The teaser page.** The premise, the Room 12 engraving (`room-12` in the spot-difference scene registry, Daniel Marot the Elder, 1703, the Metropolitan Museum of Art's Open Access image; it stays paper in Ink), the six suspects in alphabetical order with their lines from Mrs Quill's ledger, the start date and the reminder form (both until step 1 opens) and the fan-piece line. It gives away no fact. Its share image is `opengraph-image.png`, drawn by `scripts/dev/make-og.ts`.
- **The case file page (T242).** `/snowed-in` is drawn as a Christmas case file, in HTML, CSS and `motion` with the design tokens (no three.js), paper-coloured in both themes (`.case-file` resets the theme variables, as `paper-sheet` does). Closed, it is a folder board filling the first screen: the label (Hollin Moor Hotel · Room 12, The Snowed-In Case), a filing block, red cord tied across and down with a bow, holly tucked under the bow and a gift tag cut from crossword paper (`src/components/trail/cover.tsx`: `COVER`, `KNOT`, `CoverBoard` with an optional CLOSED stamp, `CoverTies`, `Cord`, `Bow`, `HollySprig`, `CrosswordTag`, all in one 500 by 700 drawing space so the Desk's file (T239) can draw the same cover; the cord is the Desk's `--color-ludwig-red`). Pressing it pulls the bow through, draws the cord off and swings the cover open on its spine; the inside of the cover then holds the premise, Exhibit A (the engraving as a photograph under a paper clip, picked up into a dialog with its credit), the notice (start date and reminder form, or how the trail works) and the six suspects as pinned index cards (each picked up into a dialog). The back board holds the seven envelopes and the report. Envelopes: unreleased and locked are sealed with a red wax seal (locked also shows the title and the lock), the open step is an opened envelope with its letter (title link and lead-in) pulled out, and a solved step is opened with a red tick and "Solved". Closed is a state laid over the open file by CSS only with scripting on and motion allowed by the OS and the account, and until the player opens it; `data-case-open` on the root, kept in `sessionStorage` for the sitting and set before first paint by an init script in the root layout, keeps it open for a returning player. Without JavaScript or with reduced motion the file renders open. The contents are always in the page and the accessibility tree, and focus entering them opens the file, so the cover never stands between a keyboard or screen-reader user and the steps; on phones a "Go to the steps" link heads the file. What reaches the client is unchanged apart from each slot's postmark day.

---

## 6. Visual design system

### 6.1 Typefaces

| Role | Show typeface | v1 web font (free, OFL) | Exact-match upgrade |
|---|---|---|---|
| Wordmark / signature | Hummingbird Bold (Laura Worthington) | **Dancing Script** Bold 700 (user decision, 2026-10-02) | Hummingbird through an Adobe Fonts kit or a purchased webfont licence |
| Headings, credits, UI labels | Gravesend Sans (Rian Hughes, Device) | **Josefin Sans** (600/700 for surnames, 300 for first words) | Gravesend Sans through Adobe Fonts |
| Body / long text, grid numerals | — | **Jost** (Futura-like, good small sizes and tabular numerals) | — |
| Puzzle-book cover band | Unidentified condensed caps | **Barlow Semi Condensed** 600 | — |
| Hand-filled grid letters | Red crayon/marker in titles | **Caveat Brush**, or Permanent Marker (Apache 2.0) for heavier strokes | — |
| Timer / FEN / code | — | **JetBrains Mono** | — |

**Loading:**

- Google fonts load through `next/font/google`, exposed as CSS variables (`--font-signature`, `--font-display`, `--font-sans`, `--font-hand`, `--font-mono`).
- Licensed fonts, if adopted, load through `next/font/local` from `src/fonts/`, which must be excluded from the public repo if the licence requires it.
- The wordmark is **our own SVG**: "Ludwig." traced from our chosen script, with a hand-tuned swash and full stop. It is never set live, so it renders identically everywhere.

**Typographic rules:**

- Headings are always UPPERCASE with letter-spacing of about 0.04em, using the stacked pattern: a small light first line over a large bold second line, e.g. "THE / **GEAR PUZZLE**". `<Credit top="THE" bottom="GEAR PUZZLE" />` is a single component.
- Body copy is sentence case in Jost.
- Script appears only in the wordmark and the "Solved." stamp. It never appears in UI text.

### 6.2 Colour tokens

Defined in `src/app/globals.css` with Tailwind v4 `@theme` and mapped onto shadcn's semantic variables.

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#E9E4DE` | Page background (lifted slightly from the graded `#E2DCD6` for screen legibility) |
| `--paper-shade` | `#C2BABB` | Cards' recessed areas, disabled cells |
| `--paper-deep` | `#B0A7A8` | Borders on paper, grid hairlines |
| `--ink` | `#0A0B0D` | Text, black crossword squares, dark chess squares |
| `--ink-soft` | `#444549` | Secondary text |
| `--ludwig-red` | `#C40C12` | Primary accent: wordmark, primary buttons, filled letters, sightlines |
| `--blood` | `#75171A` | Ink splat, destructive states, hover on red |
| `--crayon` | `#8B2020` | Hand-filled letters on paper (lower contrast than full red) |
| `--shadow` | `#1E2B3B` | Long cast shadows, dark-mode surfaces |
| `--shadow-soft` | `#4C5462` | Muted borders and icons on dark |
| `--grid-blue` | `#004060` | The "tear-through" blue grid revealed under bullet holes |
| `--book-blue` | `#3A7FB0` | Focus rings (3.4:1 on paper, 4.5:1 on ink, so a ring reads on paper and ink cells in both themes) |
| `--rainbow-1` to `--rainbow-9` | `#F2C9C4`, `#F4D9B0`, `#EEE6A6`, `#CDE5A8`, `#A9DFC4`, `#A8DDE3`, `#B6CCF0`, `#CDB9EC`, `#EBB9DA` | The nine colour groups of a rainbow sudoku. Light tints with ink text above 9:1, the same in both themes because grids stay paper in Ink. Each group also carries a letter A to I, so colour is never the only signal |

**shadcn mapping (light / "Paper"):**

- `background` → paper, `foreground` → ink
- `card` → paper with a texture overlay
- `primary` → ludwig-red, `primary-foreground` → paper
- `secondary` → ink, `secondary-foreground` → paper
- `muted` → paper-shade, `accent` → book-blue
- `destructive` → blood
- `border` → ink at 100% (2px), `input` → ink, `ring` → book-blue
- `--cast` → shadow (the colour of every hard offset shadow), `--hand` → crayon (handwritten entry)

**Dark theme ("Ink", modelled on the title card):**

- `background` → `#0A0B0D` with grain, `foreground` → paper
- `card` and `popover` → ink, so dialogs, menus and toasts are dark, not blue; the light `border` and the light `--cast` shadow separate them from the page. Puzzle "pages" (book cipher book and references, cipher key panel, anagram and letter tiles, acrostic letter, rota tokens) are not `card`: they use the `paper-sheet` utility (ink border, paper fill, ink text) and stay paper in Ink, like paper on a desk. Their block shadow is `--sheet-cast`: the same as `--cast` in Paper, and paper at 70% in Ink, lighter than `--cast` so the sheet stands out
- `muted` → paper at 14% over ink (dark, non-blue), used for active clue rows, hover states and selected toggle cells
- `--cast` → paper at 45% (3.8:1 against ink), `--hand` → paper (crayon is too dark on ink)
- `destructive` → ludwig-red at 65% over paper (blood is invisible on ink, and plain ludwig-red is only 3.2:1), 4.5:1 or better against ink, so error text and the `aria-invalid` underline pass; `destructive-foreground` → ink
- `primary` → ludwig-red (unchanged), `border` → paper at 60%
- Grids (`CellGrid`, the chess board) stay paper, like a printed page on a dark desk. Their frame is the light `border` and they carry the `--cast` shadow

All text and background pairs must pass WCAG AA. Red on paper (`#C40C12` on `#E9E4DE`) is about 5:1, so it passes for text. Crayon is used only at large sizes.

### 6.3 Texture and motifs

- **Paper grain.** A single tiled noise PNG of about 512px, kept under 40 KB and generated once from an SVG `feTurbulence`. It is applied through a `body::before` overlay with `mix-blend-mode: multiply` at around 0.35 opacity. It is never a live SVG filter, for performance.
- **Raking light.** An optional `.raking` utility adds a large diagonal linear-gradient of blue-grey shadow stripes at low opacity, used on hero sections and the landing page.
- **Grid paper.** The `.grid-paper` background is a CSS `background-image` of dot-and-cross (·×) on a 24px pitch, used on the Casebook, Settings and in scratch areas. It fills the page down to the footer, and in Ink its marks are toned down to 30%.
- **Printed sheets stay paper.** An engraved scene (spot the difference) is a printed page: it sits on a `paper-sheet` with its ink drawn as the mask, so in Ink it reads as ink on paper on the dark desk, never a negative. Found circles stay `ludwig-red` and the keyboard cursor `grid-blue`.
- **The 3D board (T236).** A spot-the-difference-in-3D puzzle (`scene-difference`) draws both rooms in one WebGL context, each into the scissored viewport of its pane, from one camera, so the panes cannot fall out of step. The panes are ordinary bordered boxes the canvas lies under, side by side from `sm` and stacked under `touch`; a found difference is its box's edges in `ludwig-red`, drawn through what stands in front. Without WebGL, after a failed chunk or a lost context, the panes show the committed renders of the chosen viewpoint (Paper or Ink) and found differences are red ellipses over their projections. Found notes are real text in a list under the panes. In live mode a "Back to the whole room" button (`secondary`, `sm`, square like every button) stands at the right of the status line (under it below `sm`), under the panes and above the notes, where a player who has just pressed a note's button already is, so it covers neither a pane nor the notes, on desktop and phone in both themes (T246). It does what the `0` key does: the camera flies back to the opening pose and orbit target through the clamp, or cuts there under reduced motion, and the status reads "Back to the whole room." Static mode has no such button: its view picker's first view is the whole room.
- **Room 12 in 3D (T245).** The first modelled room (`scene-difference/room-12-3d`, scene `room-12`): Room 12 of the Hollin Moor in the manner of Frank Lloyd Wright, a lived-in hotel room on a snowed-in Christmas night. The hearth stands on the axis of the back wall in Roman brick; walnut casework sits under three continuous walnut lines (skirting, shelf, datum band); an oak board floor, plaster walls, a leaded art-glass casement with the snow outside, a Wright rug, and a guest's things (suitcase, tea tray, telephone, key, clock, cards). **3D rooms bend two Desk rules (the user, 2026-12-09):** they may take CC0 photographic colour maps (brick, fabric, plaster, rugs, floors) tinted to the palette, and lamps and the hearth cast warm light (unshadowed point lights, emissive shades and flames) beside the one directional key with its hard shadow. Two tokens serve them, `brick` and `ivory`, and the walls are `--plaster` (ivory on Paper, a dark warm mix on Ink), so on Ink the furniture never floats in a black void. Its key light stands square to the room (`light` on `RoomShell`, whose walls a room may draw itself), and its shadow camera is fitted to the furnished volume (`castVolume`). Committed renders are near-lossless WebP. It is step 3 of the trail (T246): it holds volume position 3 of `the-snowed-in-case` and opens with it, its window and fire carry the step's fact, and the accusation's step 3 source is `scene-difference/room-12-3d`. The Room 12 engraving (`spot-difference/room-12`) is in no volume and is an ordinary listed puzzle from the same date, with no lead-in, fact or "Next clue". **The window (T257)** reads from the opening view: outside is a moonlit night (the balcony buried in snow with its rail, two snowbound fells with firs, a moon; unlit token mixes, the same in both rooms), the art glass's cames are grey metal with no silhouette (a hull round each came closed the panes into a black lattice at that angle), the frost is paper edged in `--color-shadow`, and the morning's drift is lit by the room's lamps. Investigating a found region that lies flat on a wall flies the camera square on to it and level (`frameRegion` in `derive.ts`), so Room 12's orbit limit is 90 degrees and its dolly 6,400 mm; the free-air box still bounds the camera, the framing stands off no nearer than the free-air face, and the room has its fourth wall behind the opening camera, so a wide orbit never sees past the set. Direction, drawings and stills: `docs/research/three-js-set-pieces.md`, "Room 12 in 3D (T245)" and "Room 12's window (T257)".
- **Crossword cells everywhere.** Square corners (`--radius: 0`), 2px ink borders, and small superscript clue numbers on cards and buttons where they make sense.
- **Red hand-filled letters.** Letters the user enters in grids render in `--font-hand` and `--crayon`/`--ludwig-red`, with a ±2° random rotation per cell seeded by its index for stable SSR.
- **Ink splat.** An SVG asset placed behind the wordmark on the landing hero and the sign-in card. On the landing hero the wordmark has no box: it sits on the textured page in the foreground colour (ink in Paper, paper in Ink) with the splat behind it. The splat is `ludwig-red` (the button red) in Paper, so it stays clear of the black text, and `blood` in Ink.
- **Clinical, never soft.** No fades anywhere: no blurred shadows, no gradients that blend one colour into another, no cast shadow that fades along its length. Gradients appear only as hard-stop patterns (grid lines, checks, raking stripes).
- **Silhouette walker.** A small black SVG figure that walks across grid cells. It is used as the **loading indicator** (`loading.tsx` / Suspense fallbacks) and on empty states.
- **White chess pieces.** Large, with long blue shadows, used as decorative elements on the landing page and the Reverse Chess hub.
- **Bullet-hole transition.** As the landing-to-app route transition, a torn circular hole tears open in the old page from the clicked link and reveals the blue grid, then the new page fades in beneath it; the header does not move. This uses the View Transitions API through Next's view-transition support, with `prefers-reduced-motion` falling back to a fade.
- **Solved hole.** On puzzle completion, one small torn hole opens behind the "Solved." stamp only, and the rest of the footer is a plain surface. It is a true circle, 264px across (11 whole 24px cells), or 168px (7 cells) on phones in solve mode, and sized in px so it never depends on the footer's shape. Its `grid-blue` grid, at partial alpha, is anchored so the hole's centre is a cell centre. A torn paper rim, a band tinted from the page background towards the foreground, frames it and covers the line ends, so the grid reads as seen through the paper. The hole opens in 300ms (`clip-path` only), then the stamp springs on top. With reduced motion both appear at once.
- **Title-sequence walls.** The three walls of the landing title sequence move with scroll. On The Grid, red hand letters write LUDWIG down the first column and INK across the fifth row. On The Board, a short game unwinds (1.e4 d5 2.exd5 Qxd5 played backwards: the queen returns to d8, then each captured pawn reappears and steps back), with the pieces keeping their true colours in both themes. In The Mirror, the five missing digits of the centre box are written in red hand, still mirrored, row by row. LUDWIG writes in the clear: the hero card is gone before the first letter. The Grid, the Board and the Mirror are three rooms staged side by side in one scene, each fully built (walls, floor, its words, pieces or digits in their start state) before the camera arrives, with a shared wall between each pair. The scene is one room per shot: the camera stands inside a room, the walls run past the edges of the frame, and while it is stopped it sees that room and nothing of any other, with no gap to see through and no cut end of a wall. The camera is one continuous pan left to right through two pans: it dwells in a room, then travels laterally along the shared wall and past its end into the next, already staged room, eased in and out and turning a few degrees toward it mid-pan before settling at the calm angle facing its back wall. Only the room being left and the room being entered are in view during a pan, and the room being left is gone when the camera stops. It never cuts, swaps a room or looks back at a wall it has passed. The sequence ends on the Mirror: the camera stays in it to the end of the track, its right-hand wall closes the scene, and the closing section follows. The stage sits directly under the sticky site header, from the header's bottom edge to the bottom of the viewport, for the whole track, so nothing of it is ever behind the header. The Mirror's digits are finished before the track ends. The camera is calm while a room is on show. The toppled foreground pieces carry the piece's own long hard shadow, not a block. All of it is scrubbed by scroll, never looped, and with reduced motion the walls are static (The Grid shows both words finished).
- **The working Desk (T215).** The signed-in Desk's hero is the player's desk in three dimensions: T217's mid-century writing desk (walnut in both themes) in a plain room, seen head-on from a camera on its centre line pitched 40 degrees down through a 50 mm lens; the camera never yaws, rolls or moves. Each puzzle shelf is a pile of paper on the desk, in shelf order, labelled by an index tab (Continue, Today, This week, Recommended); an empty shelf draws no pile, and a desk with no piles has one blank sheet with a pencil on it, leading to `/play`. Every sheet is the puzzle's card: its preview, title, type, difficulty and a red tick when solved, printed on paper in both themes. Pressing a pile picks it up: its sheets come to the camera as a hand, the front sheet facing the player and up to three fanned behind it. Next sets the front sheet aside to the left and previous brings it back, stopping at the first and last sheet; pressing the front sheet opens the puzzle; pressing the desk, Escape or "Put down" puts the pile back with the front sheet on top. Pointer: click a sheet behind or set aside, drag sideways or scroll the wheel to sift. Touch: tap and swipe. Keyboard: the hero renders one labelled list of ordinary links per pile; focusing a link picks up its pile with that sheet at the front, so Tab and Shift+Tab sift, the arrow keys move along the pile, Enter opens and Escape puts the pile down and returns focus to its first link. A sift is a 200 ms hard slide (ease-out cubic, no blur or fade) and the scene draws frames only while something moves. Also on the desk: the Casebook (T235's book, shut, cover up, at the top's back left: pressing it picks it up, T250), an out-tray whose stack grows with the solved count (at most 14 sheets), a tear-off calendar pad showing the current streak, a pencil and a pawn and a bishop, and at the back of the top, behind the piles, a walnut nameplate whose raked nickel plate is engraved with the player's display name in the display face (one line, or two for a long name, shrunk to fit and never cut; T227). The hero starts at the header's bottom edge and is no taller than the viewport under it (`--site-header` in `globals.css`), so the whole desk, its drawers and its buttons show on first load; the page's one heading, YOUR DESK, is set over the top of the scene, and there is no separate banner. Where neither scene shows (the shelves), the heading sits above the page with the player's name under it (T227). The hero's height is `min(max(22rem, 62.5vw), 100svh - --site-header)`, so a landscape phone (844 x 390, 667 x 375, 932 x 430) gets the whole desk and its buttons in the 320 px or so under the header, and the heading shrinks with the screen's height there; on a coarse pointer the hero's buttons are at least 44 px tall (T231). The scene is a lazy chunk fetched after hydration only where the hero shows; until its first frame the hero shows its link lists. With reduced motion (the OS or the account), without JavaScript or without WebGL there is no hero and the four shelves show as cards; while the hero shows, the shelves are hidden (`scene:` variant in `globals.css`), so each puzzle appears once. Where the screen is taller than it is wide the hero is the drawing board instead (below).
- **The Desk in portrait (T218, T231).** Where the viewport is taller than it is wide (`(aspect-ratio < 1/1)`; a square gets the desk), phones and portrait tablets alike, the hero is a drawing board on an easel, after the one Ludwig draws his crosswords on: T217's easel (walnut in both themes) in the same room, seen head-on from a camera pitched 6 degrees through a 40 mm lens that frames the whole easel, in a band that fills the screen under the header exactly (`100svh` minus `--site-header`), so the easel and every button show on first load with no scroll; the content below (favourites, the trail card) is reached by scrolling. The shot is fitted to the band above its foot, which is kept clear for the controls (`clear` on `FrontalRig`: the camera's view runs on below unframed), so the floor, the parcels and the trail's file always stand above the buttons; a tablet's taller band gives the easel more room and it grows, never cropped. There is no banner: YOUR DESK is the page's one `h1`, small at the band's top left, real text over the scene (T230), and the player's name is on a nameplate under the board: a walnut name board across the front legs under the ledge, 680 x 110 mm (it is also the legs' cross rail), with a 500 x 84 mm nickel plate engraved like the desk's (one line, or two for a long name, shrunk to fit and never cut; the rule, screws and lettering grow with the plate). The four piles are groups (Continue, Today, This week, Recommended; an empty one is left out), chosen with a row of toggle buttons in the band's foot (their labels wrap rather than run off a 360 px screen). A group's cards are pinned to the board two abreast and at most three rows deep, centred on it, each a hair off square with a red drawing pin at its top right; every card is the puzzle's card, as on the desk. A group of more than six is shown a board of six at a time, turned with Previous board and Next board, which stand beside the board's edges at its middle (the scene publishes them as `board-left` and `board-right` in `data-anchors`), with Board 1 of 2 at the band's top right. Tapping a card takes it off the board and holds it up square to the player, 0.9 of the width, with a hard 4 px cast (260 ms ease-out cubic after a 60 ms lead, the pin hiding as it lifts); a sideways swipe or Previous and Next put it back and take its neighbour in the group, turning the board where the group runs on; tapping the held card opens the puzzle; Put back, a tap off the cards, Escape or the system back gesture put it back (taking a card adds one history entry, dropped again when it goes back or the puzzle opens). Cards on a board that has just come up are pinned with a 200 ms drop, 50 ms apart. Keyboard: as on the desk, one labelled list of ordinary links per group; focusing a link takes its card, the arrow keys move along the group, Enter opens and Escape puts it back. Pinned faces are drawn at 512 x 384 for the board on show only, and the held card is redrawn at 1024 x 768. No props (the out-tray, pencil, pawn and bishop stay on the desk). The board's chunk is fetched after hydration only where the board shows, and each scene's chunk only once its shape first comes up: the CSS variants and the scenes' `matchMedia` read the same query text (`DESK_SHAPE`, `src/config/desk-shape.ts`, tested against `globals.css`). Rotating the device or resizing the window across the line swaps the heroes in place with no reload; the hero going away drops its state (a held card goes back, with its history entry; a held pile goes down and a drawer or report closes). Buttons and the heading keep clear of the safe areas. Its fallbacks are the desk's: with reduced motion, without JavaScript or WebGL, or if a texture or card fails to draw, the shelves show (`board:` variant in `globals.css`).
- **The easel's plan chest (T247).** The desk's drawers stand between the easel's legs as a low walnut plan chest (`src/components/three/plan-chest.tsx`; dressing and interaction in `desk-scene/chest.tsx`), 620 mm wide, 360 mm tall and 420 mm deep, its front just behind the front legs' feet: two banks of three shallow drawers, the desk's two pedestals side by side, each with a nickel label holder typed 1 to 6 (left bank 1 to 3, right bank 4 to 6) and a lip to pull by; the two top drawers carry the desk's escutcheon, the desk's key left in an opened one. To make room the ledge stands 780 mm up (`EASEL`: the front legs and the rear prop grow 180 mm at the top, the feet stay), and the shot frames the taller easel. The calendar pad (the streak) stands on the chest top's front right with the note under it. The board hero takes the desk's `drawersReducer` unchanged: `desk` is the easel, `drawers` the chest. A press on the chest lowers the camera to it (8 degrees, framed up to the ledge), the group toggles give way to Back to the board, and YOUR DESK fades and takes no presses (`data-chest` on the hero). A press on a drawer opens it (300 mm, the camera crossing to that drawer's bank and rising to 56 degrees to look in, the band adding Back to the drawers) or, locked, rattles it; a press on the pad slides it 130 mm aside and the camera crosses to the pad's half of the top and looks down on it (40 degrees). These two close-ups are the one place a set piece's camera leaves the centre line (no yaw or roll), so what they hold fills a phone's width. A caption over the band names the place and says what it holds or what opens it. What lies in a drawer is drawn at 0.72 of the desk's size, case files under cards; a case file opens `CaseFileDialog`; a hidden puzzle, or the note, is taken into the hand as a board card is (T218's pose and cast, one history entry), with Open and Put back in the band, and a press on it opens it. A shut drawer's box and contents are not drawn. The "In the drawers" `DrawerList` joins the hero's link lists: focus on a drawer's button lowers the camera, Enter opens or tries it, and focus on a find's link takes it into the hand; Escape puts a find back, then shuts what is open, then returns to the board. `data-anchors` adds `chest`, `pad`, `drawer-<place>`, each thing in the open drawer or under the lifted pad by its key, and `held` for a find in the hand. Every move is the rig's 700 ms ease. Both heroes read the same `getDeskDrawers`, so a drawer opened on one is open on the other.
- **The drawers (T219).** The camera's one move lowers its pitch to 8 degrees, the reference photograph's angle, framing the pedestal fronts (Look at the drawers, focus on a drawer's button, or pressing a drawer front); pressing a drawer slides it 300 mm out and the camera pitches back up to 36 degrees to look into it, both eased (700 ms for the camera). What lies in a drawer is drawn on its floor: a hidden puzzle is its card, a case file a manila folder printed with its label, and a red CLOSED stamp only once the case is closed (every one of its puzzles solved; until then the folder is unstamped, and its button in the list says "open" or "closed"); pressing a card opens the puzzle and pressing a folder opens the report (a dialog: the police report so far, which unfolds as the case's puzzles are solved and ends with the closing paragraph only when the case is closed, then the puzzles as leads to follow, or, once closed, the puzzles that cracked it). Report paragraphs not yet revealed are derived out on the server (`openReport`, `src/lib/desk-case.ts`) and never reach the HTML or the RSC payload (T229). Pressing the calendar pad pushes it aside to show the note tucked under it, which a corner of gives away. Each top drawer has a nickel escutcheon. A locked one shows an empty keyhole and nothing more (T227); pressed, it rattles and the caption gives the lock's hint or what opens it, and its button says it is locked. An unlocked one has its key left in the lock: a modelled nickel key, its pipe coming out of the keyhole towards the player and its oval bow turned a quarter to lie level, with a hard shadow on the drawer front. Escape closes the report, then the drawer, then lifts the camera back to the desk top. Every place is a disclosure button in the hero's "In the drawers" list, with its contents as real links and buttons once opened; where the hero does not show, the same list is a shelf. Unlock state is derived each time the Desk is read (`getDeskDrawers`, `src/lib/desk-locks.ts`) from the player's solves, and a drawer still locked is sent as its message alone, with nothing of its contents in the HTML or the RSC payload. A puzzle in a locked drawer renders "A locked drawer" in place of its solve page until the player has opened it, checked on the server against the same derivation. The Desk is signed in only, so a signed-out player's progress counts through the sign-up merge (section 4.3). Phones get none of this: where the drawing board shows (T218) the list is hidden with the pile shelves (`board:hidden`).
- **Picking up the Casebook (T250).** One book (`src/components/desk/desk-scene/scene-casebook.tsx`) is in whichever scene is in shape for the screen, on every URL of the stage. On the desk it lies shut, cover up, at the top's back left (`lyingRest`, today's place); at the easel it stands on the floor beside the plan chest on its right (the parcels take its left), cover out, its back board's foot 40 mm out from the right front leg's face and its top edge on the leg, its spine 12 mm past the drawer fronts so an open drawer's travel never reaches it, turned 10 degrees towards the middle (`standingRest`, written with the side as one sign, `BOOK_SIDE`). Its cover carries the paper label with the player's name, it casts on the desk and the floor, and `castShadow` never changes on any part of it. It is pressable (its anchor `casebook` in the hero's `data-anchors`) and in each hero's link list ("The Casebook"; at the easel under "Beside the plan chest"). On the Desk a link to `/casebook` (the book, the list's link, the header's) is taken by the stage: the page goes to the top if it was scrolled, and `router.push('/casebook#<page>', { scroll: false })` runs at once, at the page the book rests at, with no view transition. The scene sees the pathname change and runs the motion on one clock: the book lifts 60 mm (0 to 300 ms), travels to the held pose (220 to 900 ms) and opens (820 to 1520 ms), each eased; leaving `/casebook` (the book's Put down control, which goes back when the player came from the Desk in this tab and to `/` otherwise, or the browser's back) plays it back in 900 ms and sets the book down where it was; forward picks it up again, and a URL change during a motion turns the clock round from where it is. A press while the book moves is ignored. The first spread is painted while the Desk is idle, printed on the pages from the opening's first frame (painted at the page's CSS size times the device ratio, read without mipmaps, which differs least from the DOM); if it is not painted yet, or the scene is not shown, the book is simply open. The DOM pages are placed on the frame after the opening's last (the opening's step committed at 1 and the hull's zoom settled), their quads on the printed surface, and the print goes in the same commit; under them the printed surfaces show bare paper in the print's own colour. The leaf's warm-up draws it once on that frame writing no colour or depth. The book's own shadow-only light is lit only while it is open in hand. The Desk page starts with an empty mark at the top of the stage, so the router, which scrolls a page it shows again to its first box when that is below the fold, leaves the Desk at the top where the book is set down. Reduced motion, no JavaScript and no WebGL keep the ordinary link to the 2D Casebook. `data-book-lift` on the book's region says `rest`, `opening`, `open` or `closing`.
- **Christmas on the Desk (T238).** From 1 December to 6 January inclusive, by London's date (`CHRISTMAS` and `isChristmas` in `src/config/season.ts`), the Desk's scenes are dressed for Christmas in the house's own materials: ink, paper, the one red and the walnut, with no green, gradients, glitter, snow or lights, and nothing that moves. On the desk, a sprig of holly lies on the top left of the nameplate, in the strip behind the back piles (three ink leaves fanned from one node with a `paper-shade` hairline edge and midrib, three `ludwig-red` turned berries with the 2 px hull), and two parcels stand on the floor in the kneehole, wrapped in a newspaper's crossword page (a blocked 15 x 15 grid with clue numbers and neutral clues in columns, box-projected so every face has square cells), hulled, tied with red cord and a bow, the lower one with a paper tag carrying the player's first name. On the drawing board the sprig is pinned at the board's top right corner, its leaves along the frame, and the parcels stand on the floor beside the plan chest, on its left (100 mm off its end, by the left leg's foot, so no look at the chest cuts a sliver of them), framed above the controls; the chest's right is kept for the Casebook (T250). The dressing has no link, button or focus stop and covers no pile, tab, drawer, button or the nameplate's name; each hero's hidden description says it is Christmas. The Desk reads the date per request behind its `<Suspense>` and passes `season` to the heroes; out of season nothing of it is mounted and the wrapping is not drawn. `DESK_SEASON` (`christmas` or `none`, `src/env.ts`) overrides the date on previews and in development, never on production. The cord (`Tied`, `src/components/three/tied.tsx`) is shared with the trail's file.
- **The Snowed-In Case's file (T239).** A grey case-file wallet tied with red cord on the desk's front right corner, and on the easel's plan chest, leaning back, while the trail's card shows (section 5.3). The cord is `Tied` with a 2.2 mm radius and a 1 px ink edge (a back-faced copy grown by a pixel), so it reads as cord, as the page's file draws it, not as a red stroke. The cover is drawn once per state at 960 x 720 and is static, so the frame loop is unchanged. The easel's cross rail is the name board under the ledge (T231; 656 to 766 mm off the floor since T247 raised the ledge), and the file's top stands clear below it.
- **The Casebook as a book (T249).** `/casebook` is the Desk's scene with the Casebook picked up and held open in front of the camera: the same canvas, kept across `/`, `/desk` and `/casebook` by the layout the two routes share (`src/app/(marketing)/(desk)/layout.tsx`; a layout is not remounted between its children, and when the player leaves the group, Activity hides the stage with its context kept and its demand frame loop idle). A client component reads the pathname and the scene holds the book open on `/casebook`; it is the same book that lies shut on the desk or stands by the easel's chest on the Desk's URLs; a direct visit draws it already open at the page the hash names, the desk (or, where the screen is taller than wide, the easel) behind it, with no animation (the motion between the two URLs is below, T250). The book is T235's model (`src/components/three/casebook-book.tsx`: `blood` boards, a cloth spine solved for its angle, page blocks stepping down at the gutter, head and tail bands, a bending leaf), held square to the camera and tilted back 16 degrees, with a shadow-only light for the leaf's shadow. Its pages are the Casebook's server-rendered pages (`src/components/casebook/book-pages.tsx`), paper in both themes, at a fixed printed size of 380 x 585 CSS px; laid out by CSS, they are the 2D Casebook in normal flow and, where a scene shows (`book:` in `globals.css`), the pages of the book. Each visible page is placed on its quad of the spread with a `matrix3d` (the homography from its box to the four projected corners of the page's flat area), always at its home quad, in a layer above the canvas; only its opacity changes. At rest the pages are that DOM (selectable, in the accessibility tree, with the charts' own keyboard marks); while a leaf or the book moves, the pages involved are textures painted from the same DOM (`paintPage`), painted once a spread settles (900 ms, past the charts' draw-in) for the spreads either side, and the DOM pages are fully opaque again on the frame the textures go. A turning leaf rises through the top of the frame, past the Casebook's heading, so the heading steps aside (its opacity, 150 ms) while a leaf turns, never during the easel's slide. **Firefox:** WebRender drew the text and SVG of a page under a projective `matrix3d` in torn bands (only boxes and borders, the rule lines and the red rule, survived), though a browser screenshot showed it whole; each page wrapper therefore carries a no-op `filter` (`contrast(1.0001)`), which makes Firefox raster the page flat in its own space and then warp it (T249, research note). Turning: a pointer drag from a page's outer 14 %, a touch swipe anywhere, a tap on a page's outer half, the arrow keys and Page Up/Down on the focused book, and a Previous / Next pair; a drag released before 40 % falls back. On the desk a rest is a spread; in portrait one page is in frame and the book slides by a page from a verso to its recto and turns a leaf from a recto to the next verso, the camera never moving sideways. The leaf and the printed surfaces stay mounted and only toggle `visible`, and the leaf is drawn once, lying under the recto's DOM page, before the first turn so its material and shadow pass are compiled. Each page has a hash (`#tiles`, `#charts`, `#activity`, `#strongest`, `#types`, `#speed`, `#categories`, `#recent`, …): it opens the book at that page, a settled turn replaces it (`history.replaceState`), and focus entering a page off the spread turns to it. On the Desk's URLs the pages are laid out but invisible, `inert` and `aria-hidden`. Reduced motion, no JavaScript, no WebGL or a lost context show the 2D Casebook, with no `three` request. No view transition runs between the Desk and the Casebook: it would snapshot the canvas.
- **Text over the scene (T230).** Text drawn over a three.js scene is real DOM text that sits in front of the canvas, and behaves like ordinary text: it can be selected by drag, double-click and triple-click, and copied (the copy carries the rendered case, so the heading copies as "YOUR DESK"), and it shows the text cursor. It takes pointer events on its own text box only: the box is shrunk to the text, never spanning the scene's width, so presses, drags and wheel beside and under it still reach the canvas. Where text is hidden or faded to make way for the scene (the Desk's heading while a drawer is open) it takes no pointer events in that state. A pointer handler on the scene never acts on a press that began outside it (the swipe is cleared on every release). Overlays that are text: the Desk's and the easel's `h1` (T231 follows this rule, small at the easel's top left) and the captions at the scene's foot (the held sheet's line and the drawer caption), which show the text cursor. The nameplate's name is drawn into the scene, not set over it. Overlays that are controls (the drawer, the Look at the drawers, Put down and case-file report buttons, the link lists) are buttons and links: they take presses, not selection.
- **Mirrored digits.** Decorative sudoku backgrounds, such as the landing title sequence, use `scale-x-[-1]` digits, as in the titles. They are not drawn behind solve grids.

### 6.4 Component customisation (shadcn)

Install components with `pnpm dlx shadcn@latest add …`, then restyle them in place. The likely set is: button, input, label, card, dialog, alert-dialog, dropdown-menu, tabs, toggle-group, slider, tooltip, sonner, form, sheet, badge, progress, separator and skeleton.

| Component | Ludwig treatment |
|---|---|
| Button (primary) | Red fill, paper text, Josefin 700 caps, 0 radius, 2px `border`, 3px hard offset shadow in `--cast` that collapses on press |
| Button (disabled) | Every variant: `muted` fill, `muted-foreground` text, a `muted-foreground` border and no shadow (ghost keeps no fill or border). Disabled Tabs and Toggles follow the same treatment. Never opacity, so a disabled button looks the same in both themes and no grain shows through the fill. Disabled menu items (the solve-page CHECK on phones) use `muted-foreground` text, not opacity |
| Button (secondary) | Paper fill, ink border, ink text. Hover inverts to an ink fill (a "black square") |
| Input | Bottom-border-only "answer line", or a cell variant (`<CellInput>`): one square per letter, handwritten red entry |
| Card | `card` surface (paper in Paper, ink in Ink) with grain, 2px `border` and a `--cast` block shadow. Optional clue number in the top-left corner. Puzzle cards (`PuzzleCard`, `src/components/puzzle/puzzle-card.tsx`: Desk shelves, `/this-week`, the Gears hub) carry the puzzle's own preview across the top (`PuzzleThumbnail`, a paper sheet in both themes), then title, type, difficulty and Solved; the whole card is the link. Shelves lay them two abreast on phones, with tighter padding. On hover and keyboard focus the cast turns `blood` on Paper and `ludwig-red` on Ink, the only red on the card. Volume cards are plain cards with no preview. There is no blue card variant |
| Dialog | A `popover` sheet (paper in Paper, ink in Ink) with a slight rotation (−0.5°) and a long hard `--cast` block shadow, like a page laid on a desk |
| Tabs / ToggleGroup | Rows of crossword cells; the active cell is ink-filled. In the reverse chess uncapture tray and notation toggle, where an ink fill would hide black pieces, the active cell is `muted` with a `primary` border, so it differs from hover |
| Slider | A thin ink rail with a cog thumb (reused in the gear crank) |
| Toast (sonner) | Paper slips with a red pencil underline |
| Skeleton | Grey grid cells with a silhouette walker |
| Badge (difficulty) | 1–5 cells, filled ink |

### 6.5 Icons

- **Lucide** (`lucide-react`, ISC): the shadcn default, used for general UI such as search, pencil, eraser, undo, settings, timer, check, eye, lightbulb and grid.
- **Tabler Icons** (`@tabler/icons-react`, MIT): used for chess glyphs in UI chrome (`IconChessKing`, `IconChessQueen`, `IconChessKnight`, `IconChessBishop`, `IconChessRook`, `IconChess`) and cog/gear variants. Lucide's chess coverage is thin.
- **Board pieces:** a dedicated SVG set. White pieces are paper with an ink outline in both themes, so they stay legible on light squares. Black pieces are ink with a paper outline, in both themes. Each has the long blue-grey `shadow` drop shadow, a stack of eight 0.6px `drop-shadow` steps; keep that look. File and rank labels are bold with a hard halo in the opposite colour so they stay readable over pieces. Off the board (the uncapture tray and the side-to-move king) a glyph sits on a paper tile, so black reads as black in Ink too. The king's cross has a halo in the piece's body colour, so it shows on either square. cburnett (Lichess) is GPL-2.0+/CC BY-SA, so it needs attribution and may have copyleft implications. If that is a problem, the alternatives are commissioned or self-drawn pieces. A decision is needed (see section 10).
- Phosphor and game-icons.net are **not** used in v1. A single primary icon set keeps the style consistent, and game-icons needs CC BY attribution.
- Icon stroke is 2px to match the borders, and icons are always ink or paper, never red unless they are active.

### 6.6 Motion

- Use the `motion` package (Framer Motion's successor) for the gear animation and the solved stamp.
- Use CSS transitions for everything else.
- Every animation respects `prefers-reduced-motion`.
- On solve, the solved hole opens (about 300ms, ease-out) and the stamp lands after it.

### 6.7 Mobile

- **Safe areas.** Anything fixed or flush to a screen edge pads itself with `env(safe-area-inset-*)`, using `max()` against its normal padding so it never shrinks: the site header (top, left, right), the footer (bottom) and bottom sheets (bottom). The viewport sets `viewport-fit=cover` so the insets are non-zero.
- **Theme colour.** The browser chrome follows the active theme. `viewport.themeColor` carries Paper and Ink for the system setting. When the theme is chosen by hand, the theme init script and `applyTheme` prepend their own `theme-color` meta, which wins because it comes first; they never edit the metas React renders. "System" removes it. The hex values live in `src/config/theme-colors.ts`.
- **`touch` variant.** The Tailwind variant `touch` is `(pointer: coarse) and ((max-width: 47.999rem) or ((min-width: 48rem) and (min-height: 37.5rem)))`: touch phones in portrait, and touch tablets (768px or wider and at least 600px tall) in either orientation. It is pure CSS, so there is no hydration mismatch. The same string is `TOUCH_QUERY` in `puzzle-keyboard/keyboard-store.ts`, and `touch-query.test.ts` fails if the two differ. We widened `touch` rather than adding a tablet variant, so every solve-mode rule reaches tablets with no second set of classes. Landscape phones (under 600px tall) are excluded by the height floor and keep the desktop layout. An iPad with a trackpad still reports a coarse primary pointer in Safari, so it gets solve mode too; touchscreen laptops report a fine pointer and keep the desktop layout. It drives solve mode (§4.5). The `touch-short` variant adds `max-height: 44.999rem` for screens whose visible viewport is under 720px tall (an iPhone 15 in Safari is 659px, a landscape iPad mini about 700px). The cipher panel uses it to tighten its spacing, glyphs and key slots so the ciphertext still fits above the key strip.
- **Tap targets.** Under `touch`, every control is at least 44×44px: `Button` sizes `sm`, `default` and `icon`, `Toggle`, the sheet close button, book-cipher references, crossword clue rows, rota tokens and the solve back link. Desktop sizes are unchanged. Two strips are exempt. The on-screen keyboard keys are exempt on width: ten keys across a phone are about 34px wide, as on any system keyboard, and are 48px tall. The cipher key strip above the pad is exempt on both sides: it puts up to 13 slots across a phone (about 26px wide and 36px tall, 32px on short screens) so the whole key stays in view with the ciphertext and the pad. Rota tokens are 44px on squares about 41px wide, so they overlap their neighbours by a pixel or two.
- **Touch input.** Reverse Chess moves by tap: tap a piece, then a square (tapping the picked piece again cancels). Spot the Difference stacks the two scenes, the original above the altered copy, so both stay in view (a Left/Right toggle made the differences too easy to find by flicking between them). `CellGrid` treats a `beforeinput` of `deleteContentBackward` as Backspace, because Android keyboards send no usable `keydown`.
- **Install hint.** On iOS Safari, outside standalone mode, the mobile nav sheet shows a dismissible "Add to Home Screen" hint. The dismissal is kept in `localStorage`.

---

## 7. Technical architecture

### 7.1 Stack (pinned to what is installed or current at time of writing)

- **Next.js 16.5.1** (App Router, Turbopack), **React 19.2**, TypeScript 5, pnpm 11.
  - _Read `node_modules/next/dist/docs/` before implementing. In Next 16, Middleware is renamed **Proxy** (`src/proxy.ts`)._
- **Tailwind CSS v4** (CSS-first `@theme`, no `tailwind.config.js`).
- **shadcn/ui** (CLI 4.x) with Radix primitives, heavily restyled (section 6.4).
- **Better Auth 1.7.x** with email and password, the Drizzle adapter and the `nextCookies()` plugin. Its peer ranges cover Next 16, `drizzle-orm ^0.45.2 || >=1.0.0-rc.1` and `drizzle-kit >=1.0.0-beta.1`.
  - We chose it over Auth.js/next-auth v5 because Auth.js is now in maintenance under the Better Auth team, its docs recommend Better Auth for new projects, and v5 has never left beta.
  - Credentials sign-in in Auth.js would also mean hand-rolling password hashing, sign-up and rate limiting, and it forces JWT sessions.
- **PostgreSQL 16+** with **Drizzle ORM 1.0** and **drizzle-kit 1.0** from the `rc` tag (currently 1.0.0-rc.4). Pin exact versions, because this is pre-release. What we take from 1.0:
  - built-in validators (`drizzle-orm/zod`), with no separate drizzle-zod package;
  - Relational Queries v2 with `defineRelations` in `src/db/relations.ts`, passed as `drizzle({ client, relations })`;
  - the v3 migrations folder layout (one folder per migration, no `journal.json`);
  - the rewritten drizzle-kit.

  The fallback, if the RC blocks us, is 0.45.x with `drizzle-zod` 0.8.x. The code changes are small: validator imports and relations syntax.
- **Zod 4** for every schema (payloads, answers, forms, env).
- **`drizzle-orm/zod`** (built into Drizzle 1.0, supports Zod 4) generates row schemas from the Drizzle tables.
- **chess.js 1.4** (rules and FEN) and **react-chessboard 5.x** (board UI, piece renderer overridden). Check the v5 API, which uses an `options` prop, before building.
- **motion** for animation.
- **`@vercel/analytics`** and **`@vercel/speed-insights`** (T176), mounted from their `/next` entry points in `src/app/layout.tsx`, on production only (section 7.7).
- Testing: **Vitest** for engines and checkers, **Playwright** for end-to-end flows.
- **PWA:** `src/app/manifest.ts` (standalone, Ink splash background), icons are "L." from the wordmark in `ludwig-red` on Ink: PNGs in `public/icons/`, `src/app/apple-icon.png` and `src/app/icon.svg` (made by `scripts/dev/make-icons.ts`). iOS launch screens are `public/splash/{paper,ink}-<w>x<h>@<ratio>.jpg` (made by `scripts/dev/make-splash.ts`): the ink-splat wordmark on the grain texture, chosen by the OS colour scheme through `appleWebApp.startupImage` in `layout.tsx` (a static image cannot follow the in-app theme). Android builds its own splash from the manifest: the 512px icon on the Ink background colour, so `icon-512.png` is the full ink-splat wordmark on a transparent square (made by `make-splash.ts`) while the other icons stay "L.". The service worker is described in section 7.1.1.
- Hosting: **Vercel**, with **Neon** Postgres from the Vercel Marketplace (section 7.7). The `pg` driver and `@vercel/functions` handle connection pooling.

#### 7.1.1 Service worker (T118)

Serwist (`@serwist/turbopack`) builds `src/app/sw.ts` into `/serwist/sw.js` (route `src/app/serwist/[path]/route.ts`), registered in production only by `ServiceWorkerRegistration` in the root layout, which ignores a refused registration. It does not use `SerwistProvider`, whose registration rejects unhandled. `next.config.ts` serves it with `Cache-Control: no-cache, no-store, must-revalidate` and `Content-Security-Policy: default-src 'self'; script-src 'self'`. `proxy.ts` does not match it. It takes over at once (`skipWaiting`, `clientsClaim`) and deletes the page cache on activation, so a deploy never strands an old shell.

- **Precached:** `.next/static` JS, CSS, fonts and JSON, `public/{glyphs,icons,textures}`, and `/offline`. The spot-difference images and splash screens are not touched by the worker.
- **Never precached: the Desk's three.js chunks** (T162). A `manifestTransforms` filter in the route (`withoutThreeChunks` in `src/utils/precache.ts`) drops every JS file containing three.js's `THREE.` log prefix, so the scene is fetched on demand on the Desk only and never downloaded in the background by other pages. Offline the chunk cannot load, so the Desk shows its shelves.
- **Runtime caching,** HTML navigations only, for `/`, `/puzzles`, `/puzzles/[type]`, `/reverse-chess`, `/gears` and `/this-week`, in one `pages` cache capped at 64 entries. It is network first with no timeout, so the cached copy appears only when the network fails: stale-while-revalidate, or a timeout, would hand a signed-in visitor the signed-out copy. A page is stored only if its body contains the opening tag `<div data-guest-menu=""`, which only the signed-out account slot renders, and which React escapes in user text, so a response that read a session is never stored. The rules are in `src/utils/offline-cache.ts`. A signed-in visitor who goes offline can therefore see a signed-out copy of a public page, never their own.
- **RSC is not cached.** A failed client navigation falls back to a document navigation, which the rules above serve. The guest menu is a client component, so its marker never appears in an RSC response and one could not be admitted, and a cached prefetch adds nothing offline: an unvisited page still shows `/offline`.
- **Never cached:** solve pages, `/casebook`, `/settings`, `/api/*`, sign-in pages, every non-GET (Server Actions), every RSC request and every response that read a session. Failed navigations show `/offline` (Walker, brand style).
- **Removing a bad worker.** Every deploy replaces the worker: the script is never HTTP-cached and differs per deploy, so browsers fetch it on navigation and it takes over at once. To remove it outright, keep the route serving `/serwist/sw.js`, because a 404 leaves the installed worker running. Replace the body of `src/app/sw.ts` with the block below, and remove `ServiceWorkerRegistration` from the root layout so pages stop registering it. It clears only Cache Storage; do not use `Clear-Site-Data: "storage"`, which wipes signed-out progress in `localStorage`.

  ```ts
  /// <reference lib="esnext" />
  /// <reference lib="webworker" />
  export {};
  declare const self: ServiceWorkerGlobalScope;

  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", (event) => {
    event.waitUntil(
      (async () => {
        await Promise.all((await caches.keys()).map((name) => caches.delete(name)));
        await self.registration.unregister();
      })(),
    );
  });
  ```

- **Not done:** offline solving with sync, and web push. Revisit `experimental.useOffline` once it is stable; Next documents it as experimental.
- Playwright blocks service workers by default (`serviceWorkers: "block"`); `e2e/offline.spec.ts` opts in.

### 7.2 Source layout

```
src/
  app/
    (marketing)/page.tsx            landing
    (auth)/sign-in/page.tsx, sign-up/page.tsx
    (app)/layout.tsx                nav, Suspense'd user menu
    (marketing)/(desk)/layout.tsx   the stage the Desk and the Casebook share: one canvas, kept across desk/ and casebook/ (T249)
    (app)/puzzles/…, reverse-chess/…, gears/…, this-week/…, settings/…
    api/auth/[...all]/route.ts      toNextJsHandler(auth)
    globals.css                     @theme tokens, textures, shadcn variables
  lib/auth.ts                       betterAuth({ database: drizzleAdapter(db, { provider: "pg" }), emailAndPassword, session, rateLimit, plugins: [nextCookies()] })
  lib/auth-client.ts                createAuthClient() from better-auth/react (signIn, signUp, signOut, useSession)
  proxy.ts                          optimistic redirect via getSessionCookie() from better-auth/cookies
  db/
    index.ts                        pg Pool + drizzle (node-postgres); attachDatabasePool on Vercel
    schema/index.ts                 re-exports core, progress, auth and every src/puzzles/<type>/tables.ts
    schema/core.ts, progress.ts     lookups, puzzles supertype, volumes, weekly_puzzles, attempts, hints
    auth-schema.ts                  generated by the Better Auth CLI (user, session, account, verification, rate_limit)
    relations.ts                    defineRelations (RQBv2)
  lib/data/                         server-only data access (puzzles, attempts, user)
  lib/actions/                      server actions (checkAnswer, saveState, signUp, signIn)
  puzzles/<type>/…                  per-type tables/schema/load/check/derive/solver/engine (section 4.1)
  puzzles/_shared/                  shared pure engines (visibility.ts) and solver parts (CellInput grid)
  puzzles/registry.ts
  app/dev/kitchen-sink/page.tsx     design-system showcase; notFound() when VERCEL_ENV === "production"
  components/ui/                    shadcn (restyled)
  components/brand/                 Wordmark, Credit, InkSplat, Walker, Grain, SolvedStamp, BulletHole
  fonts/                            licensed fonts (optional, git-ignored if required)
content/
  <type>/<slug>.ts                  curated puzzles: { meta, content } typed by the type's contentSchema
  weekly.ts                         weekly_puzzles schedule
  lookups.ts                        puzzle_categories, puzzle_types, pictogram_glyphs
  words.txt                         word-ladder and word-wheel dictionary (one word per line, seeded into words)
  common-words.txt                  the common words a generated word ladder is built from (never seeded; docs/research/generators.md section 9)
scripts/
  seed.ts                           upserts lookups, then each content file (supertype + subtype + children in one transaction)
  verify-puzzles.ts                 uniqueness and solver checks (CI)
  generate-gears.ts                 materialise generated diagrams
drizzle/                            migrations (v3 layout: one folder per migration; custom SQL migrations for triggers)
drizzle.config.ts
```

### 7.3 Authentication (Better Auth)

**Config (`src/lib/auth.ts`):**

- `emailAndPassword: { enabled: true, minPasswordLength: 10, autoSignIn: false, requireEmailVerification: true, revokeSessionsOnPasswordReset: true }`, plus `sendResetPassword` and `onExistingUserSignUp`. Sign-up creates an unverified user and no session.
- Password hashing uses Better Auth's built-in default, scrypt. The hash lives in `account.password` with `providerId = "credential"`, not on the user row.
- `advanced.database.generateId: "uuid"`, so ids are Postgres uuids.
- `plugins: [nextCookies()]`, so Server Actions can set the session cookie.

**Sign-up and sign-in:**

- Forms post to Server Actions.
- The action validates its input with the Zod form schema (section 7.4). It then calls `auth.api.signUpEmail({ body: { email, password, name } })` or `auth.api.signInEmail({ body })` and redirects.
- Errors (`APIError`) map onto form field messages.
- Sign-out uses `authClient.signOut()` from the user menu.

**Email (Resend):**

- `src/lib/email/send.ts` renders a React Email template to HTML and plain text and sends it through Resend (`RESEND_API_KEY`, `EMAIL_FROM`, default `Ludwig <auth@noreply.ludwigpuzzles.com>`). Outside production a missing key logs the email to the server console instead, and addresses on the reserved `.test` and `.local` domains are always logged, never sent. Sends run after the response (`advanced.backgroundTasks` with Next's `after`), so response time doesn't reveal whether an account exists. Shared layout components are in `src/lib/email/layout.tsx`, the token hex values in `src/lib/email/tokens.ts`, and one template per email in `src/lib/email/templates/` (verify email, reset password, "someone tried to sign up"). Every email is signed off "Ludwig".
- `emailVerification: { sendOnSignUp: true, sendOnSignIn: true, autoSignInAfterVerification: true }`. The verify link's `callbackURL` is `/verified?next=<path>`: success signs the user in and lands on `next`, a bad or expired token lands on `/sign-in?error=verification` with a resend form.
- Sign-up shows "Check your inbox" with a resend button. A new and an existing email give the same response (Better Auth's generic duplicate response); the existing address gets the "someone tried to sign up" email.
- An unverified sign-in (after the correct password) is refused with 403 `EMAIL_NOT_VERIFIED` and a fresh link is sent.
- `/forgot-password` always replies with the same message. `/reset-password?token=` sets a new password and redirects to `/sign-in?reset=1`; every session is revoked. Settings has a Password section that calls `auth.api.changePassword` with `revokeOtherSessions: true`.
- A migration sets `email_verified = true` on every user that existed before verification was required.
- **Opt-in emails (T157).** Two more kinds, both off by default and sent only to verified addresses, from the same sender and layout, signed "Ludwig": a **favourites digest** (new curated puzzles of the player's favourite types since the last digest, never dailies; on the morning after a streak reaches 7, 30, 100 or 365 days it also carries a one-line milestone note, and is sent for that alone) and a **streak nudge** ("your N-day streak ends at midnight", sent to players with a streak of 2 or more and no solve today, linking to today's troix daily). Settings has a checkbox for each (`user_settings.notify_favourites`, `notify_streak`). Every email carries a link to `/unsubscribe?token=`, an HMAC of the user id and kind keyed by `BETTER_AUTH_SECRET` (`src/lib/email/unsubscribe.ts`). Opening it changes nothing, because mail scanners prefetch links: the page checks the signature, needs no session and shows one Unsubscribe button, whose POST (a Server Action) clears that one setting and redirects to `/unsubscribed`. A bad or missing token shows "This link is not valid.", and no response reveals whether an address is registered. What was sent is two nullable timestamps on `user_settings`: `favourites_digest_at` is the digest cursor (set to now when the box is ticked, and to the run time after each run, so a user is handled at most once per London day and only puzzles published after it are listed) and `nudge_sent_at` is the last nudge. A failed send is not recorded, so the next call retries it.
- **Trail reminder (T188).** `/snowed-in` has a public form (one email field, "Remind me", and the wording "one email when the first clue opens, nothing else, address deleted afterwards") that needs no account; a signed-in visitor sees their address prefilled, read behind `<Suspense>` so the cached shell is the same for everyone. Submitting stores the lower-cased address in `trail_reminders` as pending and emails a confirmation link to `/snowed-in/confirm?token=` (an HMAC of the row id, `src/lib/email/trail-confirm.ts`). Opening it changes nothing; the Confirm button's POST sets `confirmed_at`. The reply is the same whether the address is new, pending, confirmed or belongs to an account. Limits use Better Auth's `rate_limit` table through `takeRateLimit`, under keys that start `trail-reminder:` and end in an HMAC of the client address or the email keyed by `BETTER_AUTH_SECRET`, so no limiter row holds either: 5 submissions per 15 minutes per client (then "Too many attempts."), and one confirmation email per address per day (silent, and counted for a confirmed address too, so every state runs the same queries). The reminder is one email on the London date of step 1 (`stepReleaseDate(1)`) to every confirmed address not yet reminded, then `reminded_at` is set; a failed send is not recorded and is retried by the next run. It also carries an unsubscribe link (`/unsubscribe?token=`, kind `trail`, whose POST deletes the row). Every run deletes unconfirmed rows older than 7 days, and from 14 days after the air date every row and every `trail-reminder:` limiter row. The work is `runTrailReminders` in `src/lib/email/trail-reminder.ts`, called from the digest cron route (section 7.7); no address is logged and none is added to any other list.
- On previews and in development, sign-ups at `@e2e.test` (`E2E_EMAIL_DOMAIN` in `src/config/email.ts`) are created verified by a `databaseHooks.user.create.before` hook, and the sign-up action signs a verified new user straight in, so Playwright needs no inbox and doesn't spend the sign-in rate limit. The hook is off in production, where sign-up never returns a verified user.

**Sessions:**

- Sessions are stored in the database (`session` table), so they can be revoked.
- `session: { expiresIn: 60*60*24*30, updateAge: 60*60*24, cookieCache: { enabled: true, maxAge: 300 } }`.
- The session is read with `auth.api.getSession({ headers: await headers() })`, wrapped once as `getCurrentUser()` in `lib/data/user.ts` and marked `server-only`.

**Route protection:**

- `proxy.ts` checks `getSessionCookie(request)` and redirects `/casebook` and `/settings` to `/sign-in` when there is no cookie. This is optimistic only.
- Authoritative checks happen in the data-access layer and in every Server Action, which call `requireUser()` and throw if there is no session. `requireUser()` reads the session row (`disableCookieCache`), so a session revoked by a password reset or change can't act even while its 5-minute cookie cache is still valid; rendering may show the stale user until the cache expires.
- Puzzle pages are public. Saving progress to the account requires a session; without one, state goes to `localStorage` (section 4.3).

**Rate limiting:** use Better Auth's built-in limiter with `rateLimit: { enabled: true, storage: "database" }` and custom rules of 5 requests per 15 minutes on `/sign-in/email` and 3 per 15 minutes on `/request-password-reset` and `/send-verification-email`. Database storage is used because in-memory limits don't survive serverless instances.

**Cache Components:** **on** (T006 spike: session UI streams behind `<Suspense>` and `use cache` + `cacheTag` data caches and revalidates correctly, with a clean build and no runtime errors). User-dependent UI such as the nav user menu and the Casebook must sit behind `<Suspense>`. **Cache life (T172):** every shared read in `src/lib/data` uses `cacheLife("hours")` (stale 5 minutes, revalidate 1 hour, expire 1 day), so a page regenerates, and writes to the ISR cache, at most about hourly however often it is visited; content changes still go through `cacheTag("puzzles")`. The trail teaser's date check is a shared read that moves to `cacheLife("max")` once the teaser is open (section 5.3). The one short-lived exception is a puzzle that is not published yet: `getPuzzleSummary` and `getPuzzleForPlay`, the two reads the solve page makes by slug, cache that `null` with the custom `unpublished` profile (`next.config.ts`: stale 60 seconds, revalidate 60 seconds, expire 5 minutes), so a request before London midnight cannot pin a 404 for an hour. **Worst-case delay for a midnight daily:** its shelf (`/puzzles/[type]`), `/puzzles` counts and `/this-week` can show the old list for up to one hour after London midnight (the entry cached just before midnight lives until its revalidate time), and, because a stale entry is served once while it regenerates, the first visit after that hour can still show the old list. A daily's own page is not affected beyond that minute: a 404 served for an unpublished daily revalidates after 60 seconds, so only a page requested in the last minutes before midnight can answer 404 once more after it (the stale entry is served once while it regenerates). No midnight `revalidateTag` is added: Hobby crons fire at an unpredictable point within their hour, so one would not beat the cache life. **No action revalidates the whole layout:** a per-user save (theme, settings, favourites) calls `refresh()`, which re-renders the caller's page without touching any shared cache entry, and `revalidatePath("/", "layout")` is never used. Puzzle payloads can be cached with `use cache` and `cacheTag("puzzle:"+id)`. See `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`.

### 7.4 Data model (Drizzle, Postgres)

#### 7.4.1 Rules (non-negotiable)

1. **Third normal form.** Every non-key column depends on the key, the whole key and nothing but the key.
   - **Anything derivable is not stored.** That covers crossword answers and clue numbers, sudoku and futoshiki solutions, acrostic messages, plaintexts, maze paths, blind spots, gear spin signs, hint counts and streaks. Derivations live in pure engine code. `puzzles:verify` proves each one exists and is unique.
2. **Denormalisation is DB-enforced or absent.** Any redundant column is kept consistent by the database itself, through a composite foreign key and, where the value would otherwise come from the app, a `BEFORE INSERT` trigger that fills it. App code never writes or maintains a redundant value. Every such column is listed in section 7.4.5.
3. **No polymorphic relationships.** Every foreign key points at exactly one table, and there are no `(target_type, target_id)` pairs.
   - Puzzle types use **class-table inheritance**. Each type has its own subtype table whose PK is also an FK to `puzzles`.
   - A generated constant `type_key` column plus a composite FK makes a subtype row for the wrong type impossible (section 7.4.2).
4. **Atomic cells only.** There are no `jsonb`, `json`, array, or delimited or encoded text columns, so no FEN strings, no "4,3" enumerations, and no comma lists. Composite data becomes child rows.
5. **Enums versus lookup tables versus checks:**
   - A `pgEnum` is used for a fixed set of options that carry only a name.
   - A **lookup table** is used only when options carry extra attributes or must be extensible without a migration. In v1 that means `puzzle_categories`, `puzzle_types`, `pictogram_glyphs` and `words`.
   - A `CHECK` is used only where an enum is impossible, i.e. numeric domains such as `difficulty BETWEEN 1 AND 5`, ranks 1–8, digits 1–9 and tooth counts.
6. **Third-party schema.** Better Auth's generated tables are used as generated. They contain no `jsonb` or array columns. `account.scope` is a delimited OAuth field but stays `NULL`, because we have no OAuth.

#### 7.4.2 Supertype/subtype pattern

```sql
puzzles       (id uuid pk, type_key text not null fk→puzzle_types, …, unique (id, type_key))
gear_puzzles  (puzzle_id uuid pk,
               type_key text generated always as ('gears') stored,
               …,
               foreign key (puzzle_id, type_key) references puzzles (id, type_key) on delete cascade)
```

- **Wrong type is impossible.** A `gear_puzzles` row can only attach to a puzzle whose `type_key` is `gears`.
- **Type is immutable.** Changing a puzzle's `type_key` is rejected by the referencing FK, so no trigger is needed.
- **Completeness is enforced.** The constraint trigger `puzzles_require_subtype` is `DEFERRABLE INITIALLY DEFERRED`, `AFTER INSERT` on `puzzles`. At commit it checks that a row exists in the subtype table named by `puzzle_types.subtype_table` for that type, using dynamic SQL with `format('%I')`. It rejects puzzles with no subtype. Seeding inserts the supertype and subtype in one transaction.
- **Prototype tested.** The pattern was checked on Postgres 17: the wrong-type insert, the missing subtype and the type change each fail.
- **Attempts use the same pattern.** `attempts` is the supertype, and each `<type>_attempts` row pins its `type_key` the same way.

#### 7.4.3 Core tables

```
// Auth: generated by the Better Auth CLI into src/db/auth-schema.ts. Do not hand-edit; regenerate.
user, session, account, verification, rate_limit

// Enums
theme                  ('paper','ink','system')
chess_notation         ('algebraic','descriptive')
book_cover             ('blue','red','ink')            // maps to design tokens
weekly_slot            ('first','second')
hint_kind              ('check_cell','reveal_cell','check_all','reveal_all')

// Lookups
puzzle_categories      key text pk, name, sort smallint
puzzle_types           key text pk, category_key fk→puzzle_categories, name, description,
                       subtype_table text unique, sort smallint

// Settings
user_settings          user_id pk fk→user, theme, chess_notation, reduce_motion bool, notify_favourites bool, notify_streak bool, favourites_digest_at timestamptz null, nudge_sent_at timestamptz null
trail_reminders        id pk, email unique (check: lower-case), created_at, confirmed_at null, reminded_at null (check: only once confirmed). No FK to user: an address is not an account

// Content
volumes                id uuid pk, slug unique, title, cover book_cover, sort smallint
puzzles                id uuid pk, type_key fk→puzzle_types, slug, title,
                       difficulty smallint check (1–5), volume_id fk→volumes null,
                       volume_position int null (null exactly when volume_id is null, check),
                       source_note text null, published_at timestamptz null, created_at
                       unique (type_key, slug), unique (id, type_key),
                       unique (volume_id, volume_position)
weekly_puzzles         week_start date, slot weekly_slot, puzzle_id fk→puzzles
                       pk (week_start, slot), unique (week_start, puzzle_id)
daily_puzzles          type_key text, date date, puzzle_id, generator_version smallint null check (> 0); null = authored (SPEC 4.6)
                       pk (type_key, date), unique puzzle_id,
                       fk (puzzle_id, type_key)→puzzles (id, type_key) on delete cascade (see 7.4.5)

// Desk (T219)
desk_place             enum ('left-top','left-middle','left-bottom','right-top','right-middle','right-bottom','under-pad')
case_files             slug text pk, title, place desk_place
case_file_paragraphs   case_slug fk→case_files on delete cascade, position smallint check (≥ 1), body, reveal_position smallint null, closes_case boolean not null default false;
                       pk (case_slug, position); check (not (reveal_position is not null and closes_case));
                       composite fk (case_slug, reveal_position)→hidden_puzzles (case_slug, case_position) on delete cascade, so a paragraph is revealed only by a puzzle of its own case (T229)
hidden_puzzles         puzzle_id pk fk→puzzles on delete cascade, place desk_place null,
                       case_slug fk→case_files null, case_position smallint null
                       check (exactly one of place and case_slug), check (case_position set exactly with case_slug, ≥ 1),
                       unique (case_slug, case_position)
desk_locks             place desk_place pk check (in 'left-top', 'right-top'), hint text null, solve_threshold smallint null check (> 0)
desk_lock_puzzles      place fk→desk_locks on delete cascade, puzzle_id fk→puzzles on delete cascade; pk (place, puzzle_id)
desk_lock_types        place fk→desk_locks on delete cascade, type_key fk→puzzle_types; pk (place, type_key)
desk_lock_keys         place fk→desk_locks on delete cascade, puzzle_id fk→hidden_puzzles on delete cascade; pk (place, puzzle_id)
                       Content only: no player data and no unlock state; a drawer's state is derived from attempts at read time

// Progress
attempts               id uuid pk, user_id fk→user, puzzle_id fk→puzzles,
                       type_key text  (trigger-filled, see 7.4.5),
                       started_at, completed_at null, duration_ms int null,
                       last_saved_at timestamptz default now() (set by state writes only, never by clear or check)
                       unique (user_id, puzzle_id), unique (id, puzzle_id, type_key),
                       unique (id, type_key) (target of the `<type>_attempts` FK),
                       fk (puzzle_id, type_key) → puzzles (id, type_key)
attempt_hints          id uuid pk, attempt_id fk→attempts, kind hint_kind,
                       row smallint null, col smallint null, used_at
user_favourite_types   user_id fk→user on delete cascade, type_key fk→puzzle_types, created_at
                       pk (user_id, type_key). A type the user starred; shown on the Desk and the Collection
user_type_visits       user_id fk→user on delete cascade, type_key fk→puzzle_types, visited_at
                       pk (user_id, type_key). When the user last opened the type page, written after hydration.
                       The Desk counts non-daily puzzles with published_at > visited_at (the 14-day New window when never visited)
```

A puzzle is "New" for 14 days after `published_at` (`NEW_WINDOW_DAYS`, `src/config/new-puzzles.ts`); dailies are excluded. It is derived at read time, never stored.

#### 7.4.4 Per-type tables

The conventions:

- Each `<type>_puzzles` table is the subtype (section 7.4.2). Child tables key on `puzzle_id` plus a position or coordinates.
- Columns marked **(S)** are solution data. They are **never** selected by play queries (section 4.2).
- Each `<type>_attempts` table is the 1:1 attempt subtype, pinned with a generated `type_key` and keyed by `attempt_id`, with optional `<type>_attempt_*` children.
- Coordinates are `row`/`col smallint check (>= 0)`.
- Shared enums: `compass8` ('n','ne','e','se','s','sw','w','nw') and `chess_colour` ('white','black').

| Type | Content tables | Attempt-state tables |
|---|---|---|
| **reverse-chess** (Modes A and B) | `reverse_chess_puzzles`: mode `retro_mode`('last_move','unwind'), side_to_move, four castling-right bools, en_passant_file `chess_file` null, halfmove smallint, fullmove smallint, ply_count smallint<br>`reverse_chess_goals` **(S)** (Mode B only, `display_text` is shown to the player): puzzle_id pk, kind `retro_goal_kind`('piece_on_square','castling_right','piece_count','initial_position'), display_text. Unique `(puzzle_id, kind)`<br>`reverse_chess_goal_piece_on_square`, `reverse_chess_goal_castling_right`, `reverse_chess_goal_piece_count` **(S)**: puzzle_id pk, kind (generated, fixed per table). FK `(puzzle_id, kind)` to `reverse_chess_goals`, so a goal can only have the subtype row of its own kind. Columns: colour with piece, file and rank (1–8); colour with side `retro_castle_side`('kingside','queenside'); colour with piece and count (0–10). A deferred trigger requires the subtype row of the goal's kind (`initial_position` has none), another requires a goal exactly when mode is 'unwind', a third requires `ply_count = 2 * (fullmove - 1) + (1 if side_to_move is black)` when the goal is `initial_position`, and a fourth requires `ply_count` to equal the number of solution plies for every other puzzle (Mode A exactly one)<br>`reverse_chess_pieces`: (puzzle_id, file `chess_file`, rank 1–8) pk, colour, piece `chess_piece`<br>`reverse_chess_solution_plies` **(S)**: (puzzle_id, ply) pk, from_file, from_rank, to_file, to_rank, uncapture `chess_piece` null, unpromote bool, special `retro_special`('none','en_passant','castle') | `reverse_chess_attempt_plies`, mirroring the solution plies |
| **rota** (Reverse Chess Mode D, its own type) | `rota_puzzles`: puzzle_id pk, brief (check 1–280 characters), victim_worker_id (composite FK `(puzzle_id, victim_worker_id)` → `rota_workers`, deferred because the workers are written after this row). The hazard zone is the victim's final square, derived<br>`rota_workers`: id, puzzle_id, name, unique (puzzle_id, name)<br>`rota_worker_squares`: (puzzle_id, worker_id, phase `rota_phase`('intended','final')) pk, file, rank 1–8, unique (puzzle_id, phase, file, rank) so no two workers share a zone in one phase. `puzzle_id` is part of that candidate key, so it is not redundancy<br>`rota_clues`: id, puzzle_id, position, kind `rota_clue_kind`('unpowered_square','adjacent_only','never_in_rank','max_swaps','not_instigator'), display_text, speaker_worker_id (nullable, deferred composite FK to `rota_workers`). The deferred constraint trigger `rota_clues_require_subtype` requires a subtype row for every kind except `adjacent_only`<br>One subtype table per parameterised clue kind, pinned by a generated `kind` and composite FK (clue_id, kind) → `rota_clues` (id, kind): `rota_clue_unpowered_square`(clue_id, file, rank), `rota_clue_never_in_rank`(clue_id, worker_id, rank), `rota_clue_max_swaps`(clue_id, max_swaps smallint), `rota_clue_not_instigator`(clue_id, puzzle_id, worker_id), whose puzzle_id is filled by `rota_clue_not_instigator_fill_puzzle_id` like `rota_clue_never_in_rank`<br>`rota_solution_swaps` **(S)**: (puzzle_id, step) pk, worker_a_id, worker_b_id, excuse **(S)**<br>`rota_solutions` **(S)**: puzzle_id pk, instigator_worker_id. The deferred constraint trigger `rota_instigator_in_first_swap` requires the instigator to be one of the two workers of step 1<br>Every worker reference is a composite FK (puzzle_id, worker_id) → `rota_workers` (puzzle_id, id) | `rota_attempts`: puzzle_id (redundant, section 7.4.5). `instigator_worker_id` is nullable (the accusation made so far), a deferred non-cascading composite FK to `rota_workers`<br>`rota_attempt_swaps`, mirroring the solution swaps |
| **gears** | `gear_puzzles`: slot_count, m_in, m_out, max_adjustments smallint (0 = normal), occlusion bool, generator_seed text null (provenance only)<br>`gear_puzzle_gears`: id, puzzle_id, label, teeth smallint check (8, 12, 16, 24), start_slot, initial_offset, half_width_deg, is_driver bool. Partial unique index on (puzzle_id) where is_driver, plus a deferred constraint trigger requiring exactly one driver<br>`gear_meshes`: (puzzle_id, gear_a_id, gear_b_id) pk, check (gear_a_id < gear_b_id), both FKs composite (puzzle_id, id)<br>`gear_solutions` **(S)**: puzzle_id pk, crank, convergence 1–8, killer_gear_id<br>`gear_solution_swaps` **(S)**: (puzzle_id, gear_a_id, gear_b_id)<br>`gear_daily`: date pk, puzzle_id unique | `gear_attempts`: crank, convergence null, accused_gear_id null<br>`gear_attempt_swaps` |
| **gear-train** (Gear Puzzle Mode B, its own type) | `gear_train_puzzles`: rows smallint check (4–12), cols smallint check (4–12), target_clockwise bool. The driver always turns clockwise<br>`gear_train_fixed_cogs`: (puzzle_id, role `gear_train_role`('driver','target')) pk, row, col, teeth smallint check (8, 16, 24), unique (puzzle_id, row, col). The deferred constraint triggers `trg_gear_train_puzzles_require_fixed_cogs` (on insert of the puzzle) and `trg_gear_train_fixed_cogs_keep_both` (on update of role or delete) require both roles at commit<br>`gear_train_bolts`: (puzzle_id, row, col) pk<br>`gear_train_inventory`: (puzzle_id, teeth) pk, count smallint check (1–6)<br>`gear_train_solution_cogs` **(S)**: (puzzle_id, row, col) pk, teeth. Composite FK (puzzle_id, teeth) → `gear_train_inventory`. Board bounds, bolts, collisions and the inventory count are checked by `puzzles:verify`, not the database | `gear_train_attempts`<br>`gear_train_attempt_cogs`: (attempt_id, row, col) pk, puzzle_id, teeth. Composite FK (puzzle_id, teeth) → `gear_train_inventory`. Saved state may be any work in progress, so only `check` applies the placement rules. `check` also returns `brokenRule`, the first of rules 1 to 7 (section 5.2.5) an invalid placement breaks, which depends only on the payload and the answer (a type-specific extra, not the shared `wrongParts` of section 4.1) |
| **crossword** (cryptic and quick merged, see section 2.3) | `crossword_puzzles`: style `crossword_style`('cryptic','quick','mini'), rows, cols<br>`crossword_cells`: (puzzle_id, row, col) pk, letter char(1) **(S)**, upper-case A to Z. Blocks are the absence of a row<br>`crossword_clues`: (puzzle_id, direction `clue_direction`('across','down'), row, col) pk, clue_text. FK to the start cell<br>`crossword_clue_segments`: (puzzle_id, direction, row, col, position) pk, length, separator `segment_separator`('word','hyphen'), the break after the segment. These give the "(4,3)" or "(5-4)" enumeration. A deferred trigger requires a separator on every segment but the last and rejects one on the last (null is never a word break). Content states `separators` only for hyphens | `crossword_attempts`: puzzle_id (redundant, section 7.4.5)<br>`crossword_attempt_cells`: (attempt_id, row, col) pk, puzzle_id (redundant, section 7.4.5), letter char(1). FK `(puzzle_id, row, col)` → `crossword_cells`, so an entry can only sit on a cell of its own puzzle. That FK is `DEFERRABLE INITIALLY DEFERRED` with no cascade, so a content edit that removes a filled cell fails the seed at commit instead of deleting saved letters |
| **anagram** | `anagram_puzzles`: answer **(S)**, definition_hint null, scramble_seed. Tiles are derived from the answer and seed | `anagram_attempts`: answer text null |
| **word-ladder** | `words` (lookup, seeded from `content/words.txt`, never removed): word pk, CHECK `^[a-z]{3,9}$` (the ladder's schemas accept 3 to 6 letters, the word wheel up to 9). The source is SCOWL (npm `wordlist-english` 1.2.1), whose notices are reproduced in `content/words.COPYRIGHT` and summarised in `scripts/seed-words.ts`<br>`word_ladder_puzzles`: start_word fk→words, end_word fk→words, rung_count smallint check (≥ 1). `rung_count` is the number of rungs **between** the two fixed words<br>`word_ladder_solution_rungs` **(S)**: (puzzle_id, position) pk, word fk→words (a reference ladder of exactly `rung_count` rungs). `load` returns only the endpoints and the count. `loadSolution` returns every dictionary word of the ladder's length (not the reference rungs, which only `puzzles:verify` checks), and `check` looks the player's rungs up in that list. The answer is the whole ladder (start, rungs, end); `check` also returns `rungProblems` (`position`, `reason` of `not-a-word`, `not-one-step` or `repeated`), which depend only on the answer and the dictionary | `word_ladder_attempts`<br>`word_ladder_attempt_rungs`: (attempt_id, position) pk, word text a–z, 1–6 letters. No FK to `words`: it holds what the player typed, partial words included |
| **acrostic** | `acrostic_puzzles`: rule `acrostic_rule`('first_letter_line','first_letter_word','last_letter_line')<br>`acrostic_lines`: (puzzle_id, position) pk, content (1–300 characters, at least one letter). There is no message column: `derive.ts` derives the message from the lines by the rule (upper-case A–Z, ignoring case, accents, spaces and punctuation), so nothing is **(S)** and `loadSolution` derives it for `check`. `load` returns the lines and the rule's display label only, not the rule key or the message. `puzzles:verify` needs a derived message of at least 4 letters and a letter in every line | `acrostic_attempts`: answer text null (what the player typed, at most 80 characters) |
| **word-search** | `word_search_puzzles`: rows, cols (3–15)<br>`word_search_cells`: (puzzle_id, row, col) pk, letter A–Z. Not secret: the payload carries every cell<br>`word_search_words`: (puzzle_id, word) pk, A–Z, 3–15 letters. There is no placement column: `derive.ts` finds each word in all eight directions, and `puzzles:verify` needs exactly one placement per word and a full rectangular grid. Nothing is **(S)**, since anyone can derive the placements from the payload; `loadSolution` derives them for `check`, whose answer is the two end cells of each selection | `word_search_attempts`: puzzle_id (redundant, section 7.4.5, trigger-filled)<br>`word_search_attempt_found`: (attempt_id, word) pk, puzzle_id (redundant, trigger-filled). FK `(puzzle_id, word)` → `word_search_words`, `DEFERRABLE INITIALLY DEFERRED` with no cascade, so a content edit that removes a found word fails the seed |
| **logic-grid** | `logic_grid_puzzles`: puzzle_id pk, `brief` text not null (check: 1 to 280 characters)<br>`logic_grid_categories`: (puzzle_id, position) pk, name<br>`logic_grid_items`: id, puzzle_id, category_position, position, label. `unique (puzzle_id, id)` and `unique (puzzle_id, category_position, position)`, FK `(puzzle_id, category_position)` → `logic_grid_categories`. Item ids stay stable across re-seeds because content rows upsert on the slot<br>`logic_grid_clues`: (puzzle_id, position) pk, content, is_false bool **(S)**, `speaker_item_id` uuid null (not (S)). FK `(puzzle_id, speaker_item_id)` → `logic_grid_items (puzzle_id, id)`, deferred and without cascade, plus the deferred constraint trigger `trg_logic_grid_clues_speaker_is_person`, which requires the speaker to be an item of category position 0. The payload carries `brief` and `speakerItemId` per clue. A partial unique index allows at most one false clue per puzzle. The variant is derived as "any clue is false" (`derive.ts`); the payload carries only that boolean<br>`logic_grid_solution_links` **(S)**: (puzzle_id, item_a_id, item_b_id) pk. FKs `(puzzle_id, item_a_id)` and `(puzzle_id, item_b_id)` → `logic_grid_items (puzzle_id, id)` keep both items in one puzzle. Content states one household per row, stored as links from the first category's item to the others; every other pair is derived by closing the links. `check` also returns `wrongParts`, the category pairs in which the player linked two items the solution does not (the shared field of section 4.1). A wrong link is named only in the pair where the player marked it, never in the pairs its households imply, so it never names a pair the player left unlinked. A full grid whose marks contradict each other is checked and rejected, not treated as unfinished | `logic_grid_attempts`: puzzle_id (redundant, section 7.4.5), false_clue_position (the clue the player flagged). FK `(puzzle_id, false_clue_position)` → `logic_grid_clues`<br>`logic_grid_attempt_marks`: (attempt_id, item_a_id, item_b_id) pk, puzzle_id (redundant, section 7.4.5), mark `grid_mark`('yes','no'). `item_a_id` is the item of the earlier category. FKs `(puzzle_id, item_a_id)` and `(puzzle_id, item_b_id)` → `logic_grid_items (puzzle_id, id)`<br>`logic_grid_attempt_struck_clues`: (attempt_id, clue_position) pk, puzzle_id (redundant, section 7.4.5). FK `(puzzle_id, clue_position)` → `logic_grid_clues`. The attempt FKs to content rows have no cascade, so a content edit that removes a marked item or a struck clue fails the seed |
| **accusation** | `accusation_puzzles`: puzzle_id pk, `brief` (check 1–280 characters), `summing_up` **(S)** text null (check 1–2000 characters): the authored summing-up, prose that names the answer, read only by `load-solution.ts` and returned by `check` at the end of the epilogue for a correct answer<br>`accusation_options`: id, puzzle_id, `kind` `accusation_kind`('who','how','when'), position, label. `unique (puzzle_id, id)`, `unique (puzzle_id, id, kind)`, `unique (puzzle_id, kind, position)` and `unique (puzzle_id, label)`; the payload serves them ordered by kind then position, never in an order that hints at the answer. Option ids stay stable across re-seeds because content rows upsert on the label<br>`accusation_facts`: id, puzzle_id, position, sentence (1–280 characters), `source_puzzle_id` FK → `puzzles` (the step whose solution yields the fact). Not (S): shown to a player who has solved the source step, so it is read by `load-solution.ts` for the summing-up and by T185's case file, and never by the play payload. That the source is in the same volume at a lower position is checked by `puzzles:verify`<br>`accusation_fact_eliminations` **(S)**: (fact_id, option_id) pk, puzzle_id (redundant, section 7.4.5, trigger-filled; part of the composite FKs `(puzzle_id, fact_id)` → `accusation_facts` and `(puzzle_id, option_id)` → `accusation_options`, so an elimination never points at another puzzle's option). No solution is stored: the surviving option of each kind is derived (`derive.ts`), and `load-solution.ts` and `check.ts` are the only readers of the eliminations | `accusation_attempts`: puzzle_id (redundant, section 7.4.5)<br>`accusation_attempt_choices`: (attempt_id, kind) pk, option_id, puzzle_id (redundant, section 7.4.5). Composite FK `(puzzle_id, option_id, kind)` → `accusation_options (puzzle_id, id, kind)` without cascade, so a choice is of the right kind and puzzle, and a content edit that removes a chosen option fails the seed |
| **knights-knaves** | `knights_knaves_puzzles`: question_text<br>`knights_knaves_characters`: (puzzle_id, position) pk, name, role `kk_role`('knight','knave') **(S)**<br>`knights_knaves_statements`: (puzzle_id, character_position, position) pk, content, FK `(puzzle_id, character_position)` → `knights_knaves_characters`. Position 0–4 and a unique name per puzzle, `DEFERRABLE INITIALLY DEFERRED` so a reseed can swap two names | `knights_knaves_attempts`: puzzle_id (redundant, section 7.4.5, trigger-filled)<br>`knights_knaves_attempt_roles`: (attempt_id, character_position) pk, puzzle_id (redundant, trigger-filled), role `kk_role`. FK `(puzzle_id, character_position)` → `knights_knaves_characters`, `DEFERRABLE INITIALLY DEFERRED` with no cascade, so a content edit that removes a character with a saved role fails the seed. A statement's predicate is never stored |
| **sudoku** | `sudoku_puzzles`<br>`sudoku_givens`: (puzzle_id, row, col) pk, row and col 0–8, digit 1–9<br>`sudoku_region_sets` (jigsaw and rainbow only; a classic sudoku has no row): puzzle_id pk, FK → `sudoku_puzzles`, kind `sudoku_region_kind`('jigsaw','rainbow')<br>`sudoku_region_cells`: (puzzle_id, row, col) pk, region smallint 0–8, FK puzzle_id → `sudoku_region_sets`. The deferred constraint trigger `sudoku_region_sets_require_cells` requires all 81 cells, with nine in each region. `puzzles:verify` checks that jigsaw regions are edge-connected<br>`sudoku_cages` (killer): (puzzle_id, cage) pk, sum smallint check (1–45)<br>`sudoku_cage_cells`: (puzzle_id, row, col) pk, cage, FK (puzzle_id, cage) → `sudoku_cages`. The deferred constraint trigger `sudoku_cages_require_cells` requires at least one cell per cage. `puzzles:verify` checks that cages are edge-connected and that their sums are reachable<br>`sudoku_xv_sets` (XV; its presence turns on the negative rule): puzzle_id pk, FK → `sudoku_puzzles`<br>`sudoku_xv_marks`: (puzzle_id, row, col, direction `ineq_direction`) pk, mark `xv_mark`('x','v'), FK puzzle_id → `sudoku_xv_sets`. A mark sits between a cell and its right or lower neighbour, as futoshiki signs do. The units are rows, columns, and either the boxes (classic and rainbow) or the jigsaw regions, plus the colour groups for rainbow. No solution is stored: `loadSolution` solves the givens, and `puzzles:verify` proves they have exactly one completion. `check` accepts any grid that respects the givens, repeats no digit in any unit or cage, makes every cage's sum and obeys the XV marks and the negative rule, and also returns `wrongParts`, the cells breaking a rule (the shared field of section 4.1, rule breaks only, never a diff against a solution) | `sudoku_attempt_cells`: (attempt_id, row, col) pk, digit, plus `sudoku_attempt_notes`: (attempt_id, row, col, digit) pk for pencil marks. Both carry the same 0–8 and 1–9 checks, and neither references the givens |
| **futoshiki** | `futoshiki_puzzles`: size 4–7<br>`futoshiki_givens`: (puzzle_id, row, col) pk, row and col 0–6, digit 1–9<br>`futoshiki_inequalities`: (puzzle_id, row, col, direction `ineq_direction`('right','down')) pk, relation `ineq_relation`('lt','gt'): `lt` means the cell is smaller than its right or lower neighbour. A CHECK cannot see `size`, so `contentSchema` and `check` validate that coordinates and digits fit it, and the signs stay on the grid. No solution is stored: `loadSolution` solves the puzzle, and `puzzles:verify` proves exactly one completion. `check` accepts any grid that respects the givens, repeats no digit in a row or column and obeys every sign, and also returns `wrongParts` (rule breaks only, as for sudoku) | `futoshiki_attempt_cells`: (attempt_id, row, col) pk, digit, plus `futoshiki_attempt_notes`: (attempt_id, row, col, digit) pk for pencil marks. Neither references the puzzle's rows |
| **odd-one-out** | `odd_one_out_puzzles`: prompt_text (1–300 characters)<br>`odd_one_out_items`: (puzzle_id, position) pk, position 0–4, label (1–60 characters). `unique (puzzle_id, label)` is `DEFERRABLE INITIALLY DEFERRED`, so labels can swap on a re-seed. The count of 4 to 5 is checked by `contentSchema` and `puzzles:verify`, not the database<br>`odd_one_out_solutions` **(S)**: puzzle_id pk (so exactly one row per puzzle), item_position, explanation (non-blank, up to 600 characters). FK `(puzzle_id, item_position)` → `odd_one_out_items`, so it cannot name a missing item and removing that item fails the seed | `odd_one_out_attempts`: item_position null until the player picks. FK `(puzzle_id, item_position)` → `odd_one_out_items`, `DEFERRABLE INITIALLY DEFERRED` and without cascade, so removing a picked item fails the seed instead of wiping saved progress |
| **sightlines** | `sightlines_puzzles`: rows, cols (3–15), target_row, target_col (a CHECK keeps the target inside the grid), brief (one line, 1–160 characters, not blank, no control characters; shown above the grid)<br>`sightlines_obstacles`: (puzzle_id, row, col) pk<br>`sightlines_observers`: (puzzle_id, row, col) pk, name (one line, 1–40 characters, not blank, unique per puzzle; the solver labels the observer with it and uses it in the accessible name), facing `compass8`('n','ne','e','se','s','sw','w','nw'), fov_deg 1–360 (CHECK). No blind or visible column is stored: the blind spots are derived with `visibility.ts` (`derive.ts`), and `loadSolution` derives them from the layout. The question is "mark every floor cell that no observer can see". The DB does not see the grid contents, so `puzzles:verify` requires every observer and the target in bounds, no two observers with one name, no observer or target on a pillar, no two observers on one cell, a non-empty blind-spot set, and the target among the blind spots. `check` requires the marked set to equal the derived set and also computes `cellsWrong`, the number of missing plus extra cells, server-side only: the module returns just `{ correct }` to `checkAnswer`, because a count sent to the browser would let a player find each blind spot by toggling one cell per check | `sightlines_attempt_marks`: (attempt_id, row, col) pk, row and col ≥ 0. A mark names no content row, so it has no FK to the puzzle's rows |
| **cctv-maze** | `cctv_maze_puzzles`: rows, cols (3–15), start_row, start_col, exit_row, exit_col (CHECKs keep the start and exit inside the grid), brief (one line, 1–160 characters, not blank, no control characters; shown above the grid)<br>`cctv_maze_walls`: (puzzle_id, row, col, side `wall_side`('north','west')) pk. A cell's south and east walls are its neighbours' north and west walls, and the outer boundary is implicit, so `derive.ts` (`hasWall`, `canStep`) reads all four sides and `puzzles:verify` rejects a stored boundary wall<br>`cctv_maze_cameras`: (puzzle_id, row, col) pk, facing `compass8` (defined with `sightlines`), fov_deg 1–360 (CHECK), range_cells ≥ 1 (CHECK). Cones are laid over the plan, so walls do not block a camera's view; `visibility.ts` computes them. No path or seen cell is stored: `loadSolution` derives the seen cells. `puzzles:verify` requires everything in bounds, the start and exit unseen and different, and exactly one shortest unseen path (`engine.ts` counts them, up to 2). `check` accepts any path that starts at the start, moves one cell at a time through no wall and over no seen cell, and ends at the exit, not only the shortest. It computes the first invalid step server-side, but the module returns only `{ correct }` to `checkAnswer`: the step would tell the player which cells are seen. The solver hides the cones; "Reveal cameras" shows them and, signed in, inserts one `attempt_hints` row of kind `reveal_all` per attempt, none once the attempt is completed | `cctv_maze_attempt_steps`: (attempt_id, step) pk, row, col ≥ 0. Step 0 is the start cell. A step names no content row, so it has no FK to the puzzle's rows |
| **spot-difference** | `spot_difference_puzzles`: scene_key text, non-empty CHECK. The key names an entry in the static scene registry `src/puzzles/spot-difference/scenes.ts` (pixel `width` and `height`, `credit`, `sourceUrl`), whose prepared images live at `public/spot-difference/<key>/original.webp` and `altered.webp`, with a 480 px `thumb.webp` of the original for the shelf preview. The registry is code, like the chess pieces, not a table. `load.ts` returns `{ puzzleId, sceneKey, width, height, differenceCount }` only<br>`spot_difference_differences` **(S)**: (puzzle_id, difference_index) pk, difference_index 0 to 14, x and y ≥ 0, width and height > 0, in scene pixels. The difference count is the row count and is not stored. Only `load-solution.ts` reads the regions (`load.ts` selects the indexes alone, to count them). `puzzles:verify` checks the scene key exists, every region lies inside the scene, the regions do not overlap, there are 1 to 15 of them, and pixel-diffs the two prepared images block by block: every cluster of changed blocks must lie inside a region, and every region must hold one. That is the exactly-N-differences proof | `spot_difference_attempts`: puzzle_id, redundant (section 7.4.5)<br>`spot_difference_attempt_found`: (attempt_id, difference_index) pk, redundant `puzzle_id` (section 7.4.5). The composite FK `(puzzle_id, difference_index)` → `spot_difference_differences` rejects an index the puzzle does not have, and makes a difference an attempt has found impossible to delete |
| **scene-difference** | `scene_difference_puzzles`: scene_key text, non-empty CHECK. The key names a scene in code, `src/puzzles/scene-difference/scenes/<key>/`: `scene.ts` (pure data: the room's bounds, the pane's aspect, the field of view, up to five viewpoints with the opening one first, the camera's limits and free-air volume, the fixtures, and the changes, each `{ key, before, after }` boxes) and `room.tsx` (the r3f drawing, which places every changed thing from `scene.ts`). Neither holds a region, a note or a difference index. Committed renders of each viewpoint, theme and version are at `public/scene-difference/<key>/`, with the hash `puzzles:verify` checks them against (`pnpm scenes:render`). `load.ts` returns `{ puzzleId, sceneKey, differenceCount }` only<br>`scene_difference_differences` **(S)**: (puzzle_id, difference_index) pk, difference_index 0 to 14, min_x, min_y, min_z, max_x, max_y, max_z integer millimetres (y up, the floor at 0) with a CHECK that each min is below its max, and note text, non-empty. The region and the note both describe the difference, so they share its row. Only `load-solution.ts` reads them; a note leaves the server only through the `tapRay` and `loadFound` actions. `puzzles:verify` proves the count on the data (regions inside the room and apart; each change's extent inside exactly one region and each region holding exactly one change; from the opening view the regions are in frame and their projections apart; each region at least 44 px on its short side on a 358 px pane in one viewpoint) and on the renders (every cluster of changed luminance lies inside one region's projection, and from the opening view every region holds one), and fails stale renders | `scene_difference_attempts`: puzzle_id, redundant (section 7.4.5)<br>`scene_difference_attempt_found`: (attempt_id, difference_index) pk, redundant `puzzle_id` (section 7.4.5). The composite FK `(puzzle_id, difference_index)` → `scene_difference_differences`, without cascade, rejects an index the puzzle does not have, and makes a difference an attempt has found impossible to delete |
| **book-cipher** | `book_texts`: id, slug unique, title, author, source, public_domain_basis<br>`book_text_lines`: (text_id, page, line) pk, content. Seeded from `content/book-texts/<slug>.ts` by `paginate`: words packed greedily into lines of at most 56 characters, 20 lines to a page, both counted from 1<br>`book_cipher_puzzles`: text_id fk→book_texts, unique (puzzle_id, text_id)<br>`book_cipher_refs`: (puzzle_id, position) pk, text_id (scoped, filled by trigger), page, line, word_index ≥ 1. The FK to `book_text_lines` has no cascade. There is no **(S)** column: the plaintext is derived (each referenced word, lowercased and stripped to letters, in position order). `load` returns the whole text and the references; `puzzles:verify` fails a reference to a missing line or a word beyond the line's word count | `book_cipher_attempts`: answer null. The saved `answer` is the player's words in reference order, separated by spaces, `_` for a word not yet written; `check` compares letters only |
| **pictogram-cipher** | `pictogram_glyphs` (lookup, seeded from `content/lookups.ts`): id smallint pk, asset_key unique (`glyph-NN`, a neutral number, checked), letter char(1) unique a–z **(S)**. The 26 SVGs are in `public/glyphs/<asset_key>.svg`; the numbering is shuffled against the alphabet, so neither name nor order gives a letter away. Glyphs are never removed<br>`pictogram_cipher_puzzles`<br>`pictogram_cipher_symbols`: (puzzle_id, word_index, position) pk, glyph_id fk→pictogram_glyphs (no cascade)<br>`pictogram_cipher_given_glyphs`: (puzzle_id, glyph_id) pk, glyph_id fk→pictogram_glyphs (no cascade). The plaintext is derived (the symbols' glyph letters, words split by `word_index`). `load` returns the glyph asset keys per word and the asset key and letter of the given glyphs only; `puzzles:verify` needs at least 20 letters, 8 distinct glyphs, given glyphs that occur in the message, and every other glyph readable from the given ones (a word of 3+ letters with at most two unknown glyphs and at least half its letters known gives those glyphs away, repeated to a fixpoint) | `pictogram_cipher_attempts` (no columns beyond the key), `pictogram_cipher_attempt_guesses`: (attempt_id, glyph_id) pk, glyph_id fk→pictogram_glyphs, letter a–z. Only the player's own guesses are saved, never the given glyphs. `check` compares the decoded letters only |
| **caesar** | `caesar_puzzles`: plaintext **(S)**, shift 1–25 **(S)** (CHECK). The ciphertext is derived (uppercase, non-letters unchanged) and is the whole payload. `check` compares letters only, so case, spacing and punctuation never count | `caesar_attempts`: answer null. The cipher-key panel's guesses are client-only; the saved `answer` is the decoded letters of the ciphertext in order, `_` for a letter not yet guessed |
| **keyword** | `keyword_puzzles`: plaintext **(S)**, keyword **(S)**, 3–12 letters. The cipher alphabet is derived: the keyword's letters once each in order, then the rest of the alphabet in order. The ciphertext is derived and is the whole payload | `keyword_attempts`: answer null, saved as for caesar |
| **napkin-maths** | `napkin_maths_puzzles`: question_text (1-300 characters), answer numeric(18,6) **(S)**<br>`napkin_maths_lines`: (puzzle_id, position) pk, position 0-11, content (1-120 characters) | `napkin_maths_attempts`: answer numeric(18,6) null, the last valid decimal the player typed. It references no content row, so it needs no redundant puzzle_id |
| **chess-problem** | `chess_problem_puzzles`: mate_in smallint check (1–2), four castling-right bools, en_passant_file `chess_file` null. White is always to move<br>`chess_problem_pieces`: (puzzle_id, file `chess_file`, rank 1–8) pk, colour `chess_colour`, piece `chess_piece`. The FEN is derived. Content files write the position as a `fen` string with White to move (section 4.6). No solution is stored: `loadSolution` and `check` solve the position (section 2.4) | `chess_problem_attempts`<br>`chess_problem_attempt_plies`: (attempt_id, ply) pk, from_file, from_rank, to_file, to_rank, promotion `chess_piece` null |
| **railroad** | `railroad_puzzles`: rows and cols smallint check (4–10), entry_row, entry_col, entry_side `compass8`, exit_row, exit_col, exit_side `compass8`. The sides are checked to be 'n', 'e', 's' or 'w', and each end to lie inside the grid. `contentSchema` checks that each end sits on the edge its side names<br>`railroad_row_counts`: (puzzle_id, row) pk, count smallint ≥ 0<br>`railroad_col_counts`: (puzzle_id, col) pk, count smallint ≥ 0<br>`railroad_given_pieces`: (puzzle_id, row, col) pk, piece `track_piece`('ns','ew','ne','nw','se','sw'). No solution is stored: `loadSolution` searches for the track (`engine.ts`), `puzzles:verify` requires exactly one, and `check` accepts any track that is one path from entry to exit with no piece off it, the counts met and the given pieces kept, naming the cells that break a rule | `railroad_attempts`<br>`railroad_attempt_pieces`: (attempt_id, row, col) pk, piece `track_piece`<br>`railroad_attempt_crosses`: (attempt_id, row, col) pk, for cells marked "no track" |
| **star-battle** | `star_battle_puzzles`: size smallint check (5–10), stars smallint check (1–2)<br>`star_battle_region_cells`: (puzzle_id, row, col) pk, region smallint check (0–9). `puzzles:verify` checks `size²` cells, `size` edge-connected regions, and exactly one solution. No solution is stored | `star_battle_attempts`<br>`star_battle_attempt_marks`: (attempt_id, row, col) pk, mark `star_mark`('star','dot') |
| **troix** | `troix_puzzles`: size smallint check (size IN (6, 9))<br>`troix_givens`: (puzzle_id, row, col) pk, symbol `troix_symbol`('x','o','i'). No solution is stored | `troix_attempts`<br>`troix_attempt_cells`: (attempt_id, row, col) pk, symbol `troix_symbol` |
| **circle9** | `circle9_puzzles`<br>`circle9_numbers`: (puzzle_id, row, col) pk, row and col 0–8, digit 1–9. No solution is stored | `circle9_attempts`<br>`circle9_attempt_circles`: (attempt_id, row, col) pk. Attempt rows don't reference the numbers; `check` rejects a circle on an empty cell |
| **word-wheel** | `word_wheel_puzzles`: target_word fk→words **(S)**, centre_position smallint check (0–8) **(S)**, scramble_seed, min_length smallint check (4–5). The wheel is derived as for the anagram: the centre letter is `target_word[centre_position]`, and the rim is the other eight letters in an order derived from the seed. The rating thresholds are derived from the dictionary (section 2.4). `target_word` also has a CHECK of nine letters. `load` returns the puzzle id (for the `submitWheelWord` action), the centre, the rim, `min_length` and the thresholds (computed with a query against `words`), never the target, the centre position or a word list. The answer is the target word; `check` compares it with `target_word`. The `submitWheelWord` action judges each word on the server (fits the wheel, is in `words`) and stores it for a signed-in player; `replaceAttemptState` keeps only words that fit the wheel | `word_wheel_attempts`<br>`word_wheel_attempt_words`: (attempt_id, word) pk, word fk→words |
| **nonogram** | `nonogram_puzzles`: rows and cols smallint check (5–25), caption **(S)**<br>`nonogram_cells` **(S)**: (puzzle_id, row, col) pk, the shaded cells of the picture. The run clues are derived from them; `load.ts` returns only the clues | `nonogram_attempts`<br>`nonogram_attempt_marks`: (attempt_id, row, col) pk, mark `nonogram_mark`('fill','cross') |
| **fillomino** | `fillomino_puzzles`: rows and cols smallint check (5–12)<br>`fillomino_givens`: (puzzle_id, row, col) pk, digit 1–9. No solution is stored: `loadSolution` solves the givens, and `check` is rule-based (returns `correct` and the cells of areas of the wrong size, a changed given or an empty cell as `wrongParts`, never a comparison with the solution) | `fillomino_attempts`<br>`fillomino_attempt_cells`: (attempt_id, row, col) pk, digit 1–9 |
| **norinori** | `norinori_puzzles`: rows and cols smallint check (5–12)<br>`norinori_region_cells`: (puzzle_id, row, col) pk, region smallint ≥ 0. `puzzles:verify` checks full coverage and edge-connected regions of at least two cells. No solution is stored | `norinori_attempts`<br>`norinori_attempt_marks`: (attempt_id, row, col) pk, mark `norinori_mark`('shade','dot') |
| **kakuro** | `kakuro_puzzles`: rows and cols smallint check (5–14)<br>`kakuro_cells` **(S)**: (puzzle_id, row, col) pk, digit 1–9. White cells are the rows; black cells are their absence, as for crossword. The clues are derived from the digits, and `load.ts` returns the white cells and the clues, never the digits. A clue is `{ direction, row, col, length, sum }`, positioned at the black cell before its run, so every run needs an on-grid black cell before it (the first row and column are black). `puzzles:verify` needs every run to be 2–9 cells with no repeated digit, and exactly one solution (`countSolutions`). `check` returns only `{ correct }`; the solver marks a full run that does not add up or repeats a digit itself, from the clues alone | `kakuro_attempts`<br>`kakuro_attempt_cells`: (attempt_id, row, col) pk, digit 1–9. Attempt rows don't reference `kakuro_cells`; `check` rejects a digit in a black cell |
| **reflections** | `reflections_puzzles`: rows and cols smallint check (4–10)<br>`reflections_fixed_mirrors`: (puzzle_id, row, col) pk, mirror `mirror_kind`('slash','backslash')<br>`reflections_slots`: (puzzle_id, row, col) pk. `puzzles:verify` checks that a slot never shares a cell with a fixed mirror<br>`reflections_ports`: (puzzle_id, side `compass8`, offset smallint ≥ 0) pk, label char(1), upper-case A–Z. The side is checked to be 'n', 'e', 's' or 'w', and `puzzles:verify` checks that every label appears exactly twice, that ports lie on real edges and that there is exactly one solution. Unlettered ports are not stored. No solution is stored: `loadSolution` solves the clues, and `check` is rule-based (returns `correct` and, as `wrongParts`, the lettered ports `{ side, offset }` whose beam leaves by a port other than its partner, never a comparison with the solution) | `reflections_attempts`<br>`reflections_attempt_mirrors`: (attempt_id, row, col) pk, mirror `mirror_kind` |
| **detective-scene** | `detective_scene_puzzles`: scene_key text unique, the key of a scene component in `src/puzzles/detective-scene/scenes/`, width and height smallint (scene units). `load` returns the puzzle id, scene key, size and the item count (derived from the item rows), never a title, alias or region. The answer is each find as the tap and the typed title, and `check` re-runs the match. The actions `tryFind`, `loadFoundItems` and `revealScene` match, restore and reveal on the server; a reveal is a `reveal_all` hint, and `loadFoundItems` returns a signed-in player only the items saved on their attempt (signed out, where a reveal is free, it returns the items asked for). Known limit, accepted: a signed-in player can save arbitrary positions with `saveState` and then load their titles, which skips the `reveal_all` hint. Finds are always re-verified on the server by `check`, so only the hint can be skipped, and `revealScene` shows every title by design<br>`detective_scene_items`: (puzzle_id, position) pk, title **(S)**, x, y, width, height smallint **(S)**, the item's region in scene units (position 0 to 49, a CHECK)<br>`detective_scene_item_aliases` **(S)**: (puzzle_id, position, alias) pk, FK (puzzle_id, position) → `detective_scene_items` | `detective_scene_attempts`: puzzle_id (redundant, section 7.4.5)<br>`detective_scene_attempt_found`: (attempt_id, position) pk, puzzle_id (redundant, section 7.4.5). FK `(puzzle_id, position)` → `detective_scene_items`, `DEFERRABLE INITIALLY DEFERRED` with no cascade, as for crossword attempt cells |

**Uniqueness exception.** A word ladder accepts **any** valid ladder of `rung_count` rungs that uses dictionary words. The stored ladder is only a reference. Every other type keeps the exactly-one-solution rule.

#### 7.4.5 Controlled redundancy (complete list)

| Column | Redundant with | Kept consistent by |
|---|---|---|
| `attempts.type_key` | `puzzles.type_key` through `puzzle_id` | Composite FK `(puzzle_id, type_key)` → `puzzles`, plus the `BEFORE INSERT OR UPDATE OF puzzle_id` trigger `attempts_fill_type_key` |
| `puzzle_id` on attempt rows that reference puzzle children (the general rule; each case has its own row below) | `attempts.puzzle_id` | The attempt subtype FKs `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, since `attempts` has no unique `(id, puzzle_id)`; its children FK `(attempt_id, puzzle_id)` → the subtype. Each column has a `BEFORE INSERT` fill trigger |
| `daily_puzzles.type_key` | `puzzles.type_key` through `puzzle_id` | Composite FK `(puzzle_id, type_key)` → `puzzles (id, type_key)`, `ON DELETE CASCADE`, so a puzzle of another type is rejected. The app supplies `type_key` (it names the type the daily belongs to); the FK rejects any drift. Tested in `src/db/daily-puzzles.test.ts` |
| `gear_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'gears'`, plus the `BEFORE INSERT` trigger `gear_attempts_fill_puzzle_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails |
| `gear_attempt_swaps.puzzle_id` | `gear_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `gear_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `gear_attempt_swaps_fill_puzzle_id`. Both gears are then scoped to the puzzle by `(puzzle_id, gear_*_id)` → `gear_puzzle_gears (puzzle_id, id)` |
| `gear_train_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'gear-train'`, plus the `BEFORE INSERT` trigger `trg_gear_train_attempts_fill_puzzle_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails |
| `gear_train_attempt_cogs.puzzle_id` | `gear_train_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `gear_train_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `trg_gear_train_attempt_cogs_fill_puzzle_id`. The cog size is then scoped to the puzzle by `(puzzle_id, teeth)` → `gear_train_inventory (puzzle_id, teeth)` |
| `crossword_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'crossword'`, plus the `BEFORE INSERT` trigger `crossword_attempts_fill_puzzle_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails |
| `crossword_attempt_cells.puzzle_id` | `crossword_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `crossword_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `crossword_attempt_cells_fill_puzzle_id`. The cell is then scoped to the puzzle by `(puzzle_id, row, col)` → `crossword_cells (puzzle_id, row, col)` |
| `spot_difference_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'spot-difference'`, plus the `BEFORE INSERT` trigger `trg_spot_difference_attempts_fill_puzzle_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails |
| `spot_difference_attempt_found.puzzle_id` | `spot_difference_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `spot_difference_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `trg_spot_difference_attempt_found_fill_puzzle_id`. The find is then scoped to the puzzle by `(puzzle_id, difference_index)` → `spot_difference_differences` |
| `scene_difference_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'scene-difference'`, plus the `BEFORE INSERT` trigger `trg_scene_difference_attempts_fill_puzzle_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails |
| `scene_difference_attempt_found.puzzle_id` | `scene_difference_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `scene_difference_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `trg_scene_difference_attempt_found_fill_puzzle_id`. The find is then scoped to the puzzle by `(puzzle_id, difference_index)` → `scene_difference_differences` |
| `word_search_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'word-search'`, plus the `BEFORE INSERT` trigger `trg_word_search_attempts_fill_puzzle_id` |
| `word_search_attempt_found.puzzle_id` | `word_search_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `word_search_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `trg_word_search_attempt_found_fill_puzzle_id`. The word is then scoped to the puzzle by `(puzzle_id, word)` → `word_search_words (puzzle_id, word)` |
| `knights_knaves_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'knights-knaves'`, plus the `BEFORE INSERT` trigger `trg_knights_knaves_attempts_fill_puzzle_id` |
| `odd_one_out_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'odd-one-out'`, plus the `BEFORE INSERT` trigger `trg_odd_one_out_attempts_fill_puzzle_id`. The picked item is then scoped to the puzzle by `(puzzle_id, item_position)` → `odd_one_out_items (puzzle_id, position)` |
| `knights_knaves_attempt_roles.puzzle_id` | `knights_knaves_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `knights_knaves_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `trg_knights_knaves_attempt_roles_fill_puzzle_id`. The character is then scoped to the puzzle by `(puzzle_id, character_position)` → `knights_knaves_characters (puzzle_id, position)` |
| `logic_grid_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'logic-grid'`, plus the `BEFORE INSERT` trigger `trg_logic_grid_attempts_fill_puzzle_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails |
| `logic_grid_attempt_marks.puzzle_id` | `logic_grid_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `logic_grid_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `trg_logic_grid_attempt_marks_fill_puzzle_id`. Both items are then scoped to the puzzle by `(puzzle_id, item_*_id)` → `logic_grid_items (puzzle_id, id)` |
| `logic_grid_attempt_struck_clues.puzzle_id` | `logic_grid_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `logic_grid_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `trg_logic_grid_attempt_struck_clues_fill_puzzle_id`. The clue is then scoped to the puzzle by `(puzzle_id, clue_position)` → `logic_grid_clues (puzzle_id, position)` |
| `rota_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'rota'`, plus the `BEFORE INSERT` trigger `rota_attempts_fill_puzzle_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails |
| `rota_attempt_swaps.puzzle_id` | `rota_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `rota_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `rota_attempt_swaps_fill_puzzle_id`. Both workers are then scoped to the puzzle by `(puzzle_id, worker_*_id)` → `rota_workers (puzzle_id, id)` |
| `accusation_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'accusation'`, plus the `BEFORE INSERT` trigger `accusation_attempts_fill_puzzle_id` |
| `accusation_attempt_choices.puzzle_id` | `accusation_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `accusation_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `accusation_attempt_choices_fill_puzzle_id`. The option is then scoped to the puzzle and the kind by `(puzzle_id, option_id, kind)` → `accusation_options` |
| `accusation_fact_eliminations.puzzle_id` | `accusation_facts.puzzle_id` | Composite FK `(puzzle_id, fact_id)` → `accusation_facts (puzzle_id, id)`, plus the `BEFORE INSERT` trigger `trg_accusation_fact_eliminations_fill_puzzle_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails. The option is then scoped to the puzzle by `(puzzle_id, option_id)` → `accusation_options (puzzle_id, id)` |
| `rota_clue_never_in_rank.puzzle_id` | `rota_clues.puzzle_id` | Composite FK `(clue_id, puzzle_id)` → `rota_clues (id, puzzle_id)`, plus the `BEFORE INSERT` trigger `rota_clue_never_in_rank_fill_puzzle_id`. The worker is then scoped to the puzzle by `(puzzle_id, worker_id)` → `rota_workers (puzzle_id, id)` |
| `book_cipher_refs.text_id` | `book_cipher_puzzles.text_id` | Composite FK `(puzzle_id, text_id)` → `book_cipher_puzzles (puzzle_id, text_id)`, plus the `BEFORE INSERT` trigger `trg_book_cipher_refs_fill_text_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails. The line is then scoped to the text by `(text_id, page, line)` → `book_text_lines` |
| `detective_scene_attempts.puzzle_id` | `attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id, type_key)` → `attempts (id, puzzle_id, type_key)`, where `type_key` is generated as `'detective-scene'`, plus the `BEFORE INSERT` trigger `detective_scene_attempts_fill_puzzle_id`. The trigger fills only a NULL, so an explicit mismatch reaches the FK and fails |
| `detective_scene_attempt_found.puzzle_id` | `detective_scene_attempts.puzzle_id` | Composite FK `(attempt_id, puzzle_id)` → `detective_scene_attempts (attempt_id, puzzle_id)`, plus the `BEFORE INSERT` trigger `detective_scene_attempt_found_fill_puzzle_id`. The item is then scoped to the puzzle by `(puzzle_id, position)` → `detective_scene_items (puzzle_id, position)` |
| `reverse_chess_puzzles.ply_count` (for an `initial_position` goal) | `fullmove` and `side_to_move` of the same row | The deferred constraint triggers `trg_reverse_chess_goals_initial_position_ply_count` and `trg_reverse_chess_puzzles_initial_position_ply_count`, which raise at commit when `ply_count` differs from `2 * (fullmove - 1) + (1 if Black is to move)` |
| `reverse_chess_puzzles.ply_count` (for any other puzzle) | `count(*)` of the puzzle's `reverse_chess_solution_plies` | The deferred constraint triggers `trg_reverse_chess_puzzles_solution_ply_count`, `trg_reverse_chess_goals_solution_ply_count` and `trg_reverse_chess_solution_plies_solution_ply_count`, which raise at commit when `ply_count` differs from the ply count, or when a Mode A puzzle has other than one ply. Proof Games are skipped (above) |
| Generated `type_key` / `kind` on subtype tables | The supertype row | `GENERATED ALWAYS AS (…) STORED` plus a composite FK |

How this looks in code:

- **Drizzle optional columns.** Trigger-filled columns are declared `.notNull().default(sql\`NULL\`)`, so Drizzle insert types treat them as optional and the trigger supplies the value before the `NOT NULL` check runs.
- **Triggers in custom migrations.** Triggers and functions live in custom SQL migrations (`drizzle-kit generate --custom --name=<name>`), one per concern. Each comes with a Vitest integration test that proves the trigger fires and the FK rejects drift.

#### 7.4.6 Code organisation and typing

- **Schema files:** core tables live in `src/db/schema/{core,progress}.ts`. Each type's tables are colocated in `src/puzzles/<type>/tables.ts` and re-exported from `src/db/schema/index.ts`. Relations are in `src/db/relations.ts` (RQBv2 `defineRelations`, using `defineRelationsPart` per type if the file grows).
- **Row schemas:** generated with `drizzle-orm/zod` (`createSelectSchema`, `createInsertSchema`, `createUpdateSchema`), and types come from those with `z.infer`. Nothing is hand-duplicated.
  - **Sign-up form:** `createInsertSchema(user, { email: z.email() }).pick({ email: true, name: true }).extend({ password: z.string().min(10) })`. The password is not a user column, because Better Auth stores it on `account`.
  - **Settings form:** `createUpdateSchema(userSettings)`.
- **Play DTO:** each type's `load.ts` assembles the client payload with one RQBv2 query. Its `payloadSchema` is composed from the generated select schemas with solution columns omitted, e.g. `z.object({ ...createSelectSchema(crosswordPuzzles).shape, cells: z.array(createSelectSchema(crosswordCells).omit({ letter: true })) })`.
- **Content and attempt schemas:** the `contentSchema` used to validate `content/` files is composed the same way from the insert schemas. Attempt state is the same again, from the `<type>_attempt*` insert schemas.
- **Arrays exist only in transit.** They appear in DTOs and content files, never in a column.
- **Data access:**
  - Play queries name their columns explicitly and never use `select *` on tables that have **(S)** columns.
  - Only `check.ts` and `load-solution.ts` (both `server-only`) read solution columns.
  - A Vitest test asserts that every type's play payload, run through `payloadSchema.strict()`, contains no solution field.
- **Stats:** streaks and stats are computed from `attempts.completed_at` in SQL views. There are no stored counters. Days are London calendar days. The current streak counts consecutive London days with at least one solve, ending on the day of the most recent solve; it stays alive until the end of the London day after that solve, and is 0 after that.

### 7.5 Environment

| Variable | Local | Vercel (Neon) |
|---|---|---|
| `DATABASE_URL` | `postgres://…@localhost:5432/ludwig` | Neon **pooled** URL (`-pooler` host), used by the app at runtime |
| `DATABASE_URL_UNPOOLED` | same as `DATABASE_URL` | Neon **direct** URL, used only by drizzle-kit migrations |
| `BETTER_AUTH_SECRET` | any random 32+ bytes | per environment, set in Vercel |
| `BETTER_AUTH_URL` | `http://localhost:3000` | production domain. On previews, derive it from `VERCEL_URL` |
| `CRON_SECRET` | optional, 16+ characters, the bearer for the two email cron routes (T157); they return 401 without it | per environment, set in Vercel; a Vercel cron would send it as `Authorization: Bearer` |
| `TRAIL_AIR_DATE` | optional ISO date, overrides `AIR_DATE` in `src/config/trail.ts` for every trail release date (section 5.3); empty counts as unset | set on a preview to open the whole trail with a past date; never set on production |

These are validated with Zod in `src/env.ts`. A local Postgres runs through `docker compose` (`compose.yaml` with `postgres:17`), and needs no Neon account.

### 7.6 Scripts (package.json)

`db:generate`, `db:migrate`, `db:studio`, `db:seed`, `puzzles:verify`, `puzzles:gen-gears`, `typecheck` (`tsc --noEmit`), `test`, `test:e2e`, `perf:lighthouse` (T069), `smoke` (T070), `puzzles:gears-report` (T037).

---

### 7.7 Deployment (Vercel + Neon)

**Hosting:** Vercel Hobby, which allows non-commercial use and fits this fan site.

- Fluid compute is on (the default), so function instances are reused and connection pools survive between requests.
- Next.js deploys through Vercel's own adapter, so Cache Components, `use cache`, tags and PPR work with no extra cache-handler config.

**Database:** Neon Postgres, provisioned through the Vercel Marketplace integration. The integration injects the env vars into each Vercel environment.

- Neon is plain Postgres. Drizzle and Better Auth are unchanged; only the connection URL differs from local.
- **Region:** put the Neon database and the Vercel functions in the same region (e.g. `aws-eu-west-2` London with Vercel `lhr1`). Set it with `regions` in `vercel.json`.
- **Preview branches:** the integration creates a Neon branch per preview deployment, copied from the main branch with its data and auth tables. Previews never touch production data. Branches are deleted when the git branch is deleted.
- **Free-tier note:** the database scales to zero when idle, so expect a cold start of a few hundred ms on the first query after inactivity. That is acceptable for v1.

**Connection handling:**

- Use one code path everywhere: the `pg` driver with `drizzle-orm/node-postgres`, against local Docker and Neon alike. We don't use the Neon serverless HTTP/WebSocket driver, because it can't talk to local Docker without a proxy.
- `src/db/index.ts` creates a single module-level `Pool` from `DATABASE_URL`, with a small `max` (e.g. 5) and a short `idleTimeoutMillis`. On Vercel it calls `attachDatabasePool(pool)` from `@vercel/functions`, so idle connections are released before an instance is suspended. That helper supports `pg`, which is why we use it.
- At runtime the app always goes through Neon's pooled (PgBouncer) endpoint.

**Migrations:**

- `drizzle.config.ts` reads `DATABASE_URL_UNPOOLED`, because DDL should not go through PgBouncer.
- The Vercel build command is `pnpm db:migrate && pnpm db:seed && pnpm puzzles:top-up-dailies && pnpm build`. Production deploys migrate, seed and top up the production branch, and previews do the same on their own Neon branch (copied from `main`, so the top-up writes at most the days since the branch point).
- Migrations must be backward-compatible with the previous deploy (add columns, then backfill, then remove later), because the old version keeps serving until the new one is live.

**Seeding:** `pnpm db:seed` runs in every Vercel build. It is an idempotent upsert of `content/` (SPEC §4.6), so content changes ship with the deploy that contains them, and nobody writes to production by hand.

**Auth on Vercel:**

- `BETTER_AUTH_URL` and `trustedOrigins` must include the production domain.
- Previews add `https://${VERCEL_URL}` dynamically, so sign-in works on preview URLs.
- The rate-limit store is the database (section 7.3), which is required on serverless.

**CI:** a GitHub Action runs typecheck, lint, Vitest and `puzzles:verify` on each PR. Vercel's git integration handles deploys. End-to-end Playwright tests run against the preview URL once it is ready.

**Crons (T157):** the only scheduler is Vercel Cron, and these two are the only crons. The favourite-digest route also calls `runTrailReminders` (T188) after the digest, each isolated from the other, so the trail reminder and its deletions add no cron. `/api/cron/favourite-digest` (`0 8 * * *`) and `/api/cron/streak-nudge` (`0 17 * * *`), both authorised by `Authorization: Bearer $CRON_SECRET` and idempotent within a London day. Vercel crons run in UTC, so these are 09:00 and 18:00 in London in summer (BST) and 08:00 and 17:00 in winter (GMT); Hobby also fires a cron at any point within its hour. Both are acceptable for these emails, and "today" in the selection always means the London date, whatever the hour. Because opt-in is off by default, a deploy sends nothing until players opt in.

**Hobby limits:** the plan allows 200K ISR writes, 1M CDN requests, 1M ISR reads and 4h Fluid Active CPU per cycle. In the cycle from 2026-10-08 ISR writes reached 363K, because writes exceeded reads and so came from builds: each build prerendered every `puzzles` row, including about 1,400 unpublished future dailies, and each prerender writes the page and its `use cache` entries. Rules that follow:

- `getPuzzleStaticParams` returns published curated puzzles and the 14 newest published `daily_puzzles` per type (each type's shelf, generated or authored), and the newest published `gear_daily` (today's diagram, the only one `/gears` links). Every other puzzle renders on first request through the same cached functions. An unpublished daily is never prerendered, so the first visitor after midnight gets a 200, not a prerendered 404.
- **Cache life and prefetch (T172).** A page that regenerates on every stale request writes to the ISR cache on every regeneration, and a prefetch of a stale page counts as a request. In the cycle from 2026-11-08 one engaged player took ISR writes from about 50% to about 100% of the limit: with `cacheLife("minutes")` and the nav prefetching every page on each view, one evening cost 6K to 12K writes. So shared reads use `cacheLife("hours")` (section 7.3), and `prefetch={false}` goes on the header, mobile nav, footer and logo links, the sign-in links (guest menu and the signed-out favourite star), the type cards on `/puzzles`, and every puzzle list: a type page, the `/gears` and `/reverse-chess` lists, the earlier weeks on `/this-week` and the Casebook's solved list. Prefetching stays on for the remaining links, where there are few (today's diagram, this week's pair, the landing desk, back links and the next-puzzle link). No action revalidates the whole layout (section 7.3).
- Merges to `main` are batched (`.claude/skills/ludwig-orchestrate/SKILL.md`), so production builds are few. Previews are opt-in.
- Where to look: the Vercel Usage page (each resource by path and over time) and the Firewall page (traffic by user agent). Hobby has no usage API and keeps about 30 minutes of request logs.

**Web Analytics and Speed Insights (T176).** `src/app/layout.tsx` renders `<Analytics />` and `<SpeedInsights />` only when the validated `env.VERCEL_ENV` is `production`. Previews, `pnpm dev`, the ticket gate (`VERCEL_ENV=preview`) and CI (`next start` off Vercel) request nothing under `/_vercel/`, so previews do not pollute the numbers and off Vercel those paths never 404. Both are enabled in the Vercel project settings (a human step); the packages do nothing until then. The service worker ignores them: its runtime matchers only handle `navigate` requests, and the precache manifest holds build assets only, so no `/_vercel/*` request is precached or cached. No CSP change is needed (the strict policy is only on `/serwist/*`).

- **What is counted:** page views, referrer, country, device, browser and path (Web Analytics, no cookies, no visitor identity); and real-user Core Web Vitals (Speed Insights). The `/about` page says so.
- **Routes and paths:** the `/next` components read the route from the router, so the Route dimension shows the pattern (`/puzzles/[type]/[slug]`) and the Path dimension the real URL.
- **Signed-in visits to `/`:** `proxy.ts` rewrites `/` to `/desk` server-side, and the browser URL stays `/`. Analytics reports `/` for both guests and signed-in visitors, so the landing and Desk are not separable by path; read `/` as landing plus Desk. (To be confirmed against production data after the products are enabled.)
- **Hobby allowances** ([Web Analytics](https://vercel.com/docs/analytics/limits-and-pricing), [Speed Insights](https://vercel.com/docs/speed-insights/limits-and-pricing), read 2026-11-27): Web Analytics 50,000 events a month, one month of reporting, no custom events or UTM parameters; when the limit is reached there is a three-day grace period and then collection pauses until the cycle resets. Speed Insights (free tier) 10,000 events over a rolling 30 days, shared across the team, Real Experience Score only, path and route breakdowns, 24 hour and 7 day ranges; when the limit is reached collection pauses for at least 14 days, and stays paused while the last 30 days are above half the allowance. Neither product bills anything on Hobby. `sampleRate` is left at its default until there is production traffic to size it against.
- **Reading the numbers:** the Vercel dashboard (Analytics and Speed Insights tabs), or Vercel MCP `aggregate_pageviews` and `count_pageviews` (group by `requestPath` or `route`).

## 8. Quality and acceptance

### 8.1 Engine tests (Vitest)

- **Gears:**
  - The mesh 2-colouring rejects odd cycles.
  - Tooth arithmetic is exact over L.
  - Facing and seeing match hand-computed fixtures.
  - The generator only emits unique-solution diagrams.
  - Fix the Diagram yields exactly one repair.
- **Reverse Chess:**
  - Retro-move application covers normal moves, uncaptures, unpromotions, en passant and castling.
  - Positions that would leave the non-moving side in check are rejected.
  - Every seeded puzzle has exactly one surviving retro move.
- **Rota:** clue predicates, swap application, and a uniqueness BFS.
- **Gear train:** mesh, collision and bolt geometry, jam detection, the minimality rule, and a uniqueness search that finds exactly one valid placement per content file.
- **Database integrity** (Vitest against local Postgres):
  - inserting a wrong-type subtype row fails;
  - a puzzle with no subtype fails at commit;
  - a puzzle's type cannot change;
  - every fill trigger in section 7.4.5 populates its column and its FK rejects drift;
  - a gear puzzle needs exactly one driver;
  - no play payload contains a solution field.
- **Every other type:** `check()` accepts the solution and rejects single-cell perturbations.

### 8.2 End-to-end (Playwright)

1. Sign up, solve a quick crossword, and see it in the Casebook.
2. Play signed out, sign up, and confirm progress is merged.
3. Solve Reverse Chess Mode A by dragging backwards and choosing an uncapture.
4. Gears: crank, scrub to the convergence, accuse, and see the success stamp.
5. Keyboard-only solve of a sudoku.

### 8.3 Brand acceptance checklist

- The wordmark reads "Ludwig." in script with a full stop, in red on paper and in ink with a splat on the dark landing.
- Every page title uses the stacked caps credits pattern.
- No rounded corners anywhere, including shadcn defaults and focus rings.
- Paper grain is visible on every surface. There are no flat whites (`#fff` is banned in tokens).
- The only accent hue is red. Blue appears only as shadow and book-blue focus rings.
- Entered letters look hand-filled in red.
- The loading state is the silhouette walker.
- Lighthouse: Performance ≥ 90 on the solve pages, and Accessibility ≥ 95.

---

## 9. Delivery plan

| Milestone | Contents |
|---|---|
| **M0 Foundations** | Tokens, fonts, textures and brand components. shadcn restyle. Drizzle schema and migrations. Better Auth email/password sign-up and sign-in, with the schema generated into Drizzle and a sign-up/sign-in end-to-end test. `proxy.ts`. Docker Postgres locally. Vercel project with Neon integration, preview branches and migrate-on-build. CI (typecheck, lint, test) |
| **M1 Framework** | Registry, solve-page chrome, `checkAnswer`/`saveState` actions, localStorage merge, Casebook basics. First types: anagram and crossword (quick style), as in `PLAN.md` |
| **M2 Reverse Chess** | Engine plus verify script. Modes A and B. Descriptive notation. Ten curated puzzles |
| **M3 Gear Puzzle** | Engine, generator, SVG board, crank, scrubber, accuse. Fix the Diagram. Twelve curated diagrams plus a daily seed |
| **M4 Library** | Cryptic crosswords (the `crossword` type's cryptic style), logic grid (with false-statement variant), knights and knaves, futoshiki, acrostic, ciphers, sightlines, CCTV maze, spot the difference, word search, odd-one-out, napkin maths. Reverse Chess Mode D (the `rota` type). Gear Puzzle Mode B (the `gear-train` type) |
| **M5 Polish** | Bullet-hole transitions, landing title sequence (scroll-driven grid rooms, walker, toppled pieces), This Week. Phones and PWA: installable PWA baseline, solve mode on touch phones, the shared on-screen keyboard for typed types, and a touch pass (T112–T117). Accessibility audit, performance pass |
| **M6 Radio Times set** (after launch) | The types from the Radio Times special (section 2.4): sudoku jigsaw and rainbow variants, chess problem, railroad, star battle, Troix, Circle9, word wheel, detective scene. The KrazyDad formats: killer and XV sudoku, nonogram, fillomino, norinori, kakuro, reflections. Deterministic seeded generators for the grid types (T099, T100) |
| **M7 Offline PWA** (after launch) | Service worker with an offline fallback, never caching session-dependent responses (T118). Native apps stay deferred (section 10, decision 7) |

---

## 10. Decisions

1. **Fonts.** Use the free look-alikes (section 6.1). There is no licensed Hummingbird or Gravesend Sans.
2. **Chess pieces.** Use the cburnett set under its licence, with attribution in the footer/about page.
3. **Content.** All cryptic clues and retro positions are original to this app.
4. **Public fan site,** non-commercial, just for fun. Branding follows the show as closely as we like, with no further licensing review.
5. **Email verification and password reset** are in v1, sent through Resend from the verified domain `noreply.ludwigpuzzles.com`. Sign-up does not reveal whether an email is registered.
6. **Third-party puzzles are format references only.** We take rules and formats from the Radio Times special (section 1.2.1) and from puzzle sites such as KrazyDad, never the instances: no clue text, positions, grids, word lists or artwork. KrazyDad's terms allow reproduction only for "personal, church, school, hospital or institutional use", which a public website is not. Published puzzles may serve as engine test fixtures, because their answers are known, but never as `content/` files.
7. **Native apps are deferred.** A store app under the show's name runs into Apple 5.2.1 / 4.1(c) and Google's impersonation policy. The options are a licence from the BBC / Big Talk, a generic store app with its own identity, or web and PWA only. They stay open, and are recorded with the prerequisites and the recommended stack in `docs/research/native-app.md`. The PWA comes first (M5 baseline, M7 offline).
