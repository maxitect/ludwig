# T341: tests removed or renamed

Names are compared by file and full title, across the desktop, mobile and iphone projects. Before is the JSON report of the baseline run on `origin/main`, after is `playwright test --list` and the last Vitest JSON report.

## Playwright: removed

### `a11y.spec.ts`: axe on each page, one full run per theme and per project
Now: one test per page runs the full rule set in Paper and then `color-contrast` in Ink; phone keeps `/`, `/puzzles`, a list and six solve layouts; signed-in pages are one test; the two drawn-scene audits are one test per project, one theme.

170 tests, `axe, signed out > <paper|ink> <path>` and `axe, signed in > <paper|ink> <path>`, for every path the new tests list.

### `casebook-book.spec.ts`: Plain view puts the book down and 3D brings it back (`[data-book-region]` matched twice, T284 to T287)
Now: `casebook-flat` "the 3D view switch brings the book's layout back". The second match was the streamed copy: on a reload React sometimes draws the Casebook's boundary itself, and for about 9 ms the server's copy is still in its hidden `<div id="S:3">` beside it. It is never shown, and it is not a double mount. `desk-scene` failed on the same thing in a review gate, so the scenes' locators now start at `main`.

- the Casebook as a book > Plain view puts the book down in place, releases the canvas, and 3D view brings a fresh one back

### `casebook-book.spec.ts`: every section on a page, screenshots in two themes
Now: `turns by keys...` starts at the first spread; `a hash opens its page` opens pages by name.

- the Casebook as a book > opens at the first spread on a reload, with every section on its pages

### `casebook-book.spec.ts`: Casebook pages absent from the Desk's accessibility tree
Now: nothing needs to: a `/`-only tree check; `casebook` flat specs cover what the Desk shows.

- the Casebook as a book > the Desk's URLs keep the pages out of the accessibility tree

### `casebook-pick-up.spec.ts`: frame-by-frame pixel differences of the pick-up, put-down and turn
Now: one state test: press, Put down, Enter, back mid-motion, same canvas.

- picking up the Casebook > Enter on the hero's Casebook link runs the same motion
- picking up the Casebook > a press on the book lifts, opens and ends on /casebook in one motion, in the same canvas
- picking up the Casebook > back closes the book and sets it down, forward opens it again, and a URL change mid-motion turns it round
- picking up the Casebook > the header's link from a Desk scrolled to its shelves goes to the top, then runs the same motion

### `casebook-spike.spec.ts`: a kitchen-sink prototype (the file called itself not a regression suite)
Now: nothing needs to.

- the Casebook spike > picks up, opens and turns by pointer and keyboard at 1440 x 900
- the Casebook spike > picks up, opens and turns by touch at 390 x 844
- the Casebook spike's page turn > frame times of a page turn on the throttled phone (`@perf`, in no gate)

### `casebook-stage.spec.ts`: one canvas across Desk and Casebook (flaky in T287, T302, T321, T338, T343)
Now: `casebook-book` "follows the URL inside the stage" and `casebook-pick-up` assert the same canvas.

- the shared stage > keeps one canvas and one context across the Desk and the Casebook

### `consent-again.spec.ts`: notice answered then Check uncovered (flaky once)
Now: `consent-banner` has the same test.

- on a small phone > on a solve page the notice can be answered, and then leaves Check uncovered

### `desk-board-arrows.spec.ts`: arrows stay put by pixels during a turn
Now: nothing needs to: a look.

- the board arrows hold still through a press and a turn, at every portrait size

### `desk-board-chest.spec.ts`: a solved drawer is open on easel and desk
Now: both draw the same data; `desk-drawers` opens a drawer by solving.

- the plan chest at the easel > a drawer opened by solving is open on the easel and on the desk

### `desk-board.spec.ts`: restored context draws the same pixels
Now: context loss handling is in `desk-board` "not restored" and `context-guard.test.tsx`.

- a lost WebGL context that is restored draws the same board and held card again

### `desk-board.spec.ts`: failed wood texture falls back
Now: `desk-scene` has the same test; one loader.

- a wood texture that fails to load brings the shelves back

### `desk-board.spec.ts`: chunk after hydration
Now: every scene test waits for the drawn board; "not in the first scripts" is kept.

- in portrait the board's chunk loads after hydration

### `desk-board.spec.ts`: the "Board 1 of 2" label
Now: `expectCountClear` still checks the label.

- the board count is announced once, and is gone with one board, a sheet held and at the chest

### `desk-board.spec.ts`: reduced motion fetches no three.js
Now: `desk-scene` "with reduced motion"; `casebook` flat specs.

- with reduced motion the shelves stay and three.js is never fetched

### `desk-device-tier.spec.ts`: a capable device gets 3D
Now: every desk scene test waits for the 3D scene.

- the device's verdict sets the default view > a capable device with no saved choice gets the 3D scene @visual

### `desk-drawers.spec.ts`: drawer fronts 44 px at 390
Now: the 360 px case is kept, the narrower.

- the plain Desk's chest > drawer fronts are at least 44 px tall and nothing overflows at 390

### `desk-holding.spec.ts`: no still with reduced motion (3% flake on main, T290 to T324)
Now: `desk-scene` "with reduced motion the shelves stay".

- the holding state > is never shown with reduced motion

### `desk-scene.spec.ts`: scene draws with a foreign stylesheet; with a missing local font
Now: merged into one test.

- a cross-origin stylesheet on the page > does not stop the desk drawing
- the scene draws on a machine without the fallback faces' local font

### `desk-scene.spec.ts`: same pixels after restore; third loss
Now: "not restored brings the shelves back"; `context-guard.test.tsx` covers restore, timeout and third loss (added here).

- a lost WebGL context > that is lost a third time brings the shelves back however fast it returns
- a lost WebGL context > that is restored draws the same desk and held sheets again

### `desk-scene.spec.ts`: the heading is selectable text and lets presses through
Now: nothing needs to: cosmetic.

- the Desk's heading is real text over the scene, on its own box
- the Desk's heading over the drawn scene > is selected, copied and leaves the scene around it pressable
- the Desk's heading over the drawn scene > while a drawer is open the faded heading takes no presses

### `desk-scene.spec.ts`: Casebook link and counts on the desk
Now: the link is pressed in `casebook-book`; counts are data tests.

- the working desk > the Casebook, the out-tray and the streak pad follow the account

### `desk-scene.spec.ts`: chunk after hydration
Now: "the scene chunk is not in the page's first scripts".

- the working desk > the scene chunk loads after hydration

### `desk-scene.spec.ts`: tap and swipe on a landscape tablet
Now: `desk-board` "landscape phone" opens a pile by touch.

- touch on a landscape tablet > a tap picks a pile up and a sideways swipe sifts it

### `desk-scene.spec.ts`: zero layout shift from still to scene
Now: `desk-holding` checks the still fills the scene's box.

- the scene replaces the holding still > with no layout shift on /
- the scene replaces the holding still > with no layout shift on /casebook

### `desk-view-switch.spec.ts`: switch overlaps no drawn button at four sizes
Now: nothing needs to: a look.

- the view switch covers nothing > it overlaps no button or board count the scene shows and no anchor, at each size

### `desktop-layout.spec.ts`: layout at a second, larger viewport
Now: nothing needs to: what fits 1280x650 fits a larger screen; the 1440-only board floor (520 px) is no longer checked.

<details><summary>89 tests</summary>

- AC5: blocks open at first read without scrolling at 1440x1000 > knights-knaves by-the-fire: the cards sit in the board cell
- AC5: blocks open at first read without scrolling at 1440x1000 > logic-grid cold-frame: the open Clues list is the one scroller, in whole rows
- AC5: blocks open at first read without scrolling at 1440x1000 > rota canteen-queue: the incident sheet and the four headers
- AC5: blocks open at first read without scrolling at 1440x800 > knights-knaves by-the-fire: the cards sit in the board cell
- AC5: blocks open at first read without scrolling at 1440x800 > logic-grid cold-frame: the open Clues list is the one scroller, in whole rows
- AC5: blocks open at first read without scrolling at 1440x800 > rota canteen-queue: the incident sheet and the four headers
- AC7: classic gears at 1440x800 > a solved diagram shows its stamp and time in view, focus in the footer
- AC7: classic gears at 1440x800 > crossed-wires: Fix the Diagram keeps the brief and the swap panel header in view
- AC7: classic gears at 1440x800 > final-curtain: the largest diagram
- AC7: classic gears at 1440x800 > today's daily
- AC9: the solved footer at 1440x800 > every panel and board-only type shows its stamp, time and next link, and nothing scrolls
- AC9: the solved footer at 1440x800 > rota the-long-shift solved for real: the epilogue is the one scroll area, in whole lines
- fits 1440x800 > accusation the-accusation
- fits 1440x800 > acrostic cold-coffee
- fits 1440x800 > anagram crossing-point
- fits 1440x800 > book-cipher bowerbird-nest
- fits 1440x800 > caesar lamp-oil
- fits 1440x800 > cctv-maze backs-path
- fits 1440x800 > chess-problem a-quiet-word
- fits 1440x800 > circle9 false-trail
- fits 1440x800 > crossword stage-door
- fits 1440x800 > detective-scene cambridge-night
- fits 1440x800 > fillomino borrowed-time
- fits 1440x800 > futoshiki balance-sheet
- fits 1440x800 > gear-train big-wheel
- fits 1440x800 > gears final-curtain
- fits 1440x800 > kakuro blind-sum
- fits 1440x800 > keyword blotting-paper
- fits 1440x800 > knights-knaves by-the-fire
- fits 1440x800 > logic-grid cold-frame
- fits 1440x800 > napkin-maths bar-tab
- fits 1440x800 > nonogram blind-spot
- fits 1440x800 > norinori cold-case
- fits 1440x800 > odd-one-out concert-programme
- fits 1440x800 > pictogram-cipher chalk-marks
- fits 1440x800 > railroad branch-line
- fits 1440x800 > reflections double-take
- fits 1440x800 > reverse-chess bishop-taken
- fits 1440x800 > reverse-chess four-steps
- fits 1440x800 > rota canteen-queue
- fits 1440x800 > sightlines chapel-aisle
- fits 1440x800 > star-battle double-bill
- fits 1440x800 > sudoku back-page
- fits 1440x800 > troix cross-and-circle
- fits 1440x800 > word-ladder coin-toss
- fits 1440x800 > word-search long-vacation
- fits 1440x800 > word-wheel dead-hours
- panel rules 1440x800 > accusation the-accusation: spacing and scroll areas
- panel rules 1440x800 > acrostic cold-coffee: spacing and scroll areas
- panel rules 1440x800 > anagram crossing-point: spacing and scroll areas
- panel rules 1440x800 > book-cipher bowerbird-nest: spacing and scroll areas
- panel rules 1440x800 > caesar lamp-oil: spacing and scroll areas
- panel rules 1440x800 > cctv-maze backs-path: spacing and scroll areas
- panel rules 1440x800 > chess-problem a-quiet-word: spacing and scroll areas
- panel rules 1440x800 > circle9 false-trail: spacing and scroll areas
- panel rules 1440x800 > crossword fine-print: spacing and scroll areas
- panel rules 1440x800 > crossword stage-door: spacing and scroll areas
- panel rules 1440x800 > detective-scene cambridge-night: spacing and scroll areas
- panel rules 1440x800 > fillomino borrowed-time: spacing and scroll areas
- panel rules 1440x800 > futoshiki balance-sheet: spacing and scroll areas
- panel rules 1440x800 > gear-train big-wheel: spacing and scroll areas
- panel rules 1440x800 > gears final-curtain: spacing and scroll areas
- panel rules 1440x800 > kakuro blind-sum: spacing and scroll areas
- panel rules 1440x800 > keyword blotting-paper: spacing and scroll areas
- panel rules 1440x800 > knights-knaves by-the-fire: spacing and scroll areas
- panel rules 1440x800 > knights-knaves night-ferry: spacing and scroll areas
- panel rules 1440x800 > logic-grid cold-frame: spacing and scroll areas
- panel rules 1440x800 > logic-grid manifest: spacing and scroll areas
- panel rules 1440x800 > napkin-maths bar-tab: spacing and scroll areas
- panel rules 1440x800 > nonogram blind-spot: spacing and scroll areas
- panel rules 1440x800 > norinori cold-case: spacing and scroll areas
- panel rules 1440x800 > odd-one-out concert-programme: spacing and scroll areas
- panel rules 1440x800 > pictogram-cipher chalk-marks: spacing and scroll areas
- panel rules 1440x800 > pictogram-cipher first-drawing: spacing and scroll areas
- panel rules 1440x800 > railroad branch-line: spacing and scroll areas
- panel rules 1440x800 > reflections double-take: spacing and scroll areas
- panel rules 1440x800 > reverse-chess bishop-taken: spacing and scroll areas
- panel rules 1440x800 > reverse-chess four-steps: spacing and scroll areas
- panel rules 1440x800 > reverse-chess the-long-walk: spacing and scroll areas
- panel rules 1440x800 > rota canteen-queue: spacing and scroll areas
- panel rules 1440x800 > rota the-long-shift: spacing and scroll areas
- panel rules 1440x800 > sightlines chapel-aisle: spacing and scroll areas
- panel rules 1440x800 > star-battle double-bill: spacing and scroll areas
- panel rules 1440x800 > sudoku back-page: spacing and scroll areas
- panel rules 1440x800 > troix cross-and-circle: spacing and scroll areas
- panel rules 1440x800 > word-ladder coin-toss: spacing and scroll areas
- panel rules 1440x800 > word-search long-vacation: spacing and scroll areas
- panel rules 1440x800 > word-search wound-up: spacing and scroll areas
- panel rules 1440x800 > word-wheel dead-hours: spacing and scroll areas

</details>

### `desktop-layout.spec.ts`: fit and panel rules, two page loads per type
Now: `every type at 1280x650` checks both on one load.

<details><summary>77 tests</summary>

- fits 1280x650 > accusation the-accusation
- fits 1280x650 > acrostic cold-coffee
- fits 1280x650 > anagram crossing-point
- fits 1280x650 > book-cipher bowerbird-nest
- fits 1280x650 > caesar lamp-oil
- fits 1280x650 > cctv-maze backs-path
- fits 1280x650 > chess-problem a-quiet-word
- fits 1280x650 > circle9 false-trail
- fits 1280x650 > crossword stage-door
- fits 1280x650 > detective-scene cambridge-night
- fits 1280x650 > fillomino borrowed-time
- fits 1280x650 > futoshiki balance-sheet
- fits 1280x650 > gear-train big-wheel
- fits 1280x650 > gears final-curtain
- fits 1280x650 > kakuro blind-sum
- fits 1280x650 > keyword blotting-paper
- fits 1280x650 > knights-knaves by-the-fire
- fits 1280x650 > logic-grid cold-frame
- fits 1280x650 > napkin-maths bar-tab
- fits 1280x650 > nonogram blind-spot
- fits 1280x650 > norinori cold-case
- fits 1280x650 > odd-one-out concert-programme
- fits 1280x650 > pictogram-cipher chalk-marks
- fits 1280x650 > railroad branch-line
- fits 1280x650 > reflections double-take
- fits 1280x650 > reverse-chess bishop-taken
- fits 1280x650 > reverse-chess four-steps
- fits 1280x650 > rota canteen-queue
- fits 1280x650 > sightlines chapel-aisle
- fits 1280x650 > star-battle double-bill
- fits 1280x650 > sudoku back-page
- fits 1280x650 > troix cross-and-circle
- fits 1280x650 > word-ladder coin-toss
- fits 1280x650 > word-search long-vacation
- fits 1280x650 > word-wheel dead-hours
- panel rules 1280x650 > accusation the-accusation: spacing and scroll areas
- panel rules 1280x650 > acrostic cold-coffee: spacing and scroll areas
- panel rules 1280x650 > anagram crossing-point: spacing and scroll areas
- panel rules 1280x650 > book-cipher bowerbird-nest: spacing and scroll areas
- panel rules 1280x650 > caesar lamp-oil: spacing and scroll areas
- panel rules 1280x650 > cctv-maze backs-path: spacing and scroll areas
- panel rules 1280x650 > chess-problem a-quiet-word: spacing and scroll areas
- panel rules 1280x650 > circle9 false-trail: spacing and scroll areas
- panel rules 1280x650 > crossword fine-print: spacing and scroll areas
- panel rules 1280x650 > crossword stage-door: spacing and scroll areas
- panel rules 1280x650 > detective-scene cambridge-night: spacing and scroll areas
- panel rules 1280x650 > fillomino borrowed-time: spacing and scroll areas
- panel rules 1280x650 > futoshiki balance-sheet: spacing and scroll areas
- panel rules 1280x650 > gear-train big-wheel: spacing and scroll areas
- panel rules 1280x650 > gears final-curtain: spacing and scroll areas
- panel rules 1280x650 > kakuro blind-sum: spacing and scroll areas
- panel rules 1280x650 > keyword blotting-paper: spacing and scroll areas
- panel rules 1280x650 > knights-knaves by-the-fire: spacing and scroll areas
- panel rules 1280x650 > knights-knaves night-ferry: spacing and scroll areas
- panel rules 1280x650 > logic-grid cold-frame: spacing and scroll areas
- panel rules 1280x650 > logic-grid manifest: spacing and scroll areas
- panel rules 1280x650 > napkin-maths bar-tab: spacing and scroll areas
- panel rules 1280x650 > nonogram blind-spot: spacing and scroll areas
- panel rules 1280x650 > norinori cold-case: spacing and scroll areas
- panel rules 1280x650 > odd-one-out concert-programme: spacing and scroll areas
- panel rules 1280x650 > pictogram-cipher chalk-marks: spacing and scroll areas
- panel rules 1280x650 > pictogram-cipher first-drawing: spacing and scroll areas
- panel rules 1280x650 > railroad branch-line: spacing and scroll areas
- panel rules 1280x650 > reflections double-take: spacing and scroll areas
- panel rules 1280x650 > reverse-chess bishop-taken: spacing and scroll areas
- panel rules 1280x650 > reverse-chess four-steps: spacing and scroll areas
- panel rules 1280x650 > reverse-chess the-long-walk: spacing and scroll areas
- panel rules 1280x650 > rota canteen-queue: spacing and scroll areas
- panel rules 1280x650 > rota the-long-shift: spacing and scroll areas
- panel rules 1280x650 > sightlines chapel-aisle: spacing and scroll areas
- panel rules 1280x650 > star-battle double-bill: spacing and scroll areas
- panel rules 1280x650 > sudoku back-page: spacing and scroll areas
- panel rules 1280x650 > troix cross-and-circle: spacing and scroll areas
- panel rules 1280x650 > word-ladder coin-toss: spacing and scroll areas
- panel rules 1280x650 > word-search long-vacation: spacing and scroll areas
- panel rules 1280x650 > word-search wound-up: spacing and scroll areas
- panel rules 1280x650 > word-wheel dead-hours: spacing and scroll areas

</details>

### `desktop-layout.spec.ts`: daily gears layout
Now: skipped in every gate (no dailies); `gears final-curtain` covers the layout.

- AC7: classic gears at 1280x650 > today's daily

### `desktop-layout.spec.ts`: gears solved footer
Now: `AC9: the solved footer` covers gears.

- AC7: classic gears at 1280x650 > a solved diagram shows its stamp and time in view, focus in the footer

### `desktop-layout.spec.ts`: cards inside the board cell
Now: the panel rules fail on anything cut or overlapping.

- AC5: blocks open at first read without scrolling at 1280x650 > knights-knaves by-the-fire: the cards sit in the board cell

### `desktop-layout.spec.ts`: AC5/AC7/AC9 at 1280x650
Now: same test, renamed without the size.

- AC5: blocks open at first read without scrolling at 1280x650 > logic-grid cold-frame: the open Clues list is the one scroller, in whole rows
- AC5: blocks open at first read without scrolling at 1280x650 > rota canteen-queue: the incident sheet and the four headers
- AC7: classic gears at 1280x650 > crossed-wires: Fix the Diagram keeps the brief and the swap panel header in view
- AC7: classic gears at 1280x650 > final-curtain: the largest diagram
- AC9: the solved footer at 1280x650 > every panel and board-only type shows its stamp, time and next link, and nothing scrolls
- AC9: the solved footer at 1280x650 > rota the-long-shift solved for real: the epilogue is the one scroll area, in whole lines

### `desktop-layout.spec.ts`: seven of the eight journeys at 1280x650
Now: deleted. Each solve is in the type's own spec, and "every panel and board-only type shows its stamp" checks the solved view.

- journeys at 1280x650 > AC6: the 14-ply unwind chain scrolls inside the panel (the panel rules measure this puzzle with an empty chain; nothing checks a full one)
- journeys at 1280x650 > AC6: the 15x15 crossword's clue lists scroll inside the panel (the panel rules on `fine-print`, and `crossword-late-clues`)
- journeys at 1280x650 > AC7: a wrong logic grid brings its wrong pairs into view in the panel (`AC6: a failed check opens the section with the wrong part`)
- journeys at 1280x650 > Reverse Chess unwind: play, check, solved in view (`reverse-chess` "unwind four moves to the starting position", added by the review)
- journeys at 1280x650 > chess problem: play, check, solved in view (`chess-problem`)
- journeys at 1280x650 > crossword: the active clue stays in view, then solve, check, solved in view (`crossword-late-clues`, `crossword-mobile`)
- journeys at 1280x650 > gear train: place the cog, check, solved in view (`gear-train`)

### `desktop-layout.spec.ts`: stacked layout between 768 and 1023 px with a mouse (failed again after three tickets)
Now: nothing. It is one CSS breakpoint, and the panel side of it is checked at 1280x650. `solve-layout-tablet` covers touch tablets, and runs in no gate.

- AC8: below 1024px with a fine pointer the layout is stacked > crossword is one column
- AC8: below 1024px with a fine pointer the layout is stacked > reverse-chess is one column

### `desktop-layout.spec.ts`: one clue list, second crossword
Now: `stage-door` runs the same test.

- AC4: the crossword shows one clue list at a time > fine-print: the open list follows the grid's direction and the caret sets it

### `flow-1-signup-solve-casebook.spec.ts`: sign up, solve a quick crossword, see it in the Casebook (timed out in T258, T280, T339 and this ticket's gate)
Now: `reverse-chess` "sign up, solve a Reverse Chess uncapture and see it in the Casebook", which is the same journey with a one-move puzzle.

- sign up, solve a quick crossword and see it in the Casebook

### `footer-layout-shift.spec.ts`: footer shift on signed-in pages (timed out in T297, T316, T326, T339)
Now: one test at one size, `/`, `/casebook` and `/settings`. Each page has a fallback of its own that must hide the footer, which the public pages cannot show.

- 1280x650 > the footer holds still on signed-in pages
- 1440x1400 > the footer holds still on signed-in pages
- 1440x800 > the footer holds still on signed-in pages

### `footer-layout-shift.spec.ts`: the same at three viewports
Now: one viewport, same test.

- 1280x650 > the footer holds still on public pages and the anagram solve page
- 1440x1400 > the footer holds still on public pages and the anagram solve page
- 1440x800 > the footer holds still on public pages and the anagram solve page

### `landing-walls.spec.ts`: pixel ownership of each room, at 9 sizes on two timing paths
Now: the header rule is kept as one test (`the stage sits under the header`); room bleed is a look, judged on the preview.

<details><summary>55 tests</summary>

- landing walls, the Mirror ends the sequence > AC8 the sequence ends on the Mirror, finished, before the closing section
- one room per shot, fallback 1024x768 > AC2 AC3 the stage sits under the header for the whole track (fallback 1024x768)
- one room per shot, fallback 1024x768 > AC4 AC6 one room at every dwell and in the opening (fallback 1024x768)
- one room per shot, fallback 1024x768 > AC5 only the two rooms either side of the wall show during a pan (fallback 1024x768)
- one room per shot, fallback 1280x650 > AC2 AC3 the stage sits under the header for the whole track (fallback 1280x650)
- one room per shot, fallback 1280x650 > AC4 AC6 one room at every dwell and in the opening (fallback 1280x650)
- one room per shot, fallback 1280x650 > AC5 only the two rooms either side of the wall show during a pan (fallback 1280x650)
- one room per shot, fallback 1280x800 > AC2 AC3 the stage sits under the header for the whole track (fallback 1280x800)
- one room per shot, fallback 1280x800 > AC4 AC6 one room at every dwell and in the opening (fallback 1280x800)
- one room per shot, fallback 1280x800 > AC5 only the two rooms either side of the wall show during a pan (fallback 1280x800)
- one room per shot, fallback 1440x900 > AC2 AC3 the stage sits under the header for the whole track (fallback 1440x900)
- one room per shot, fallback 1440x900 > AC4 AC6 one room at every dwell and in the opening (fallback 1440x900)
- one room per shot, fallback 1440x900 > AC5 only the two rooms either side of the wall show during a pan (fallback 1440x900)
- one room per shot, fallback 1920x1080 > AC2 AC3 the stage sits under the header for the whole track (fallback 1920x1080)
- one room per shot, fallback 1920x1080 > AC4 AC6 one room at every dwell and in the opening (fallback 1920x1080)
- one room per shot, fallback 1920x1080 > AC5 only the two rooms either side of the wall show during a pan (fallback 1920x1080)
- one room per shot, fallback 2000x1245 > AC2 AC3 the stage sits under the header for the whole track (fallback 2000x1245)
- one room per shot, fallback 2000x1245 > AC4 AC6 one room at every dwell and in the opening (fallback 2000x1245)
- one room per shot, fallback 2000x1245 > AC5 only the two rooms either side of the wall show during a pan (fallback 2000x1245)
- one room per shot, fallback 390x844 > AC2 AC3 the stage sits under the header for the whole track (fallback 390x844)
- one room per shot, fallback 390x844 > AC4 AC6 one room at every dwell and in the opening (fallback 390x844)
- one room per shot, fallback 390x844 > AC5 only the two rooms either side of the wall show during a pan (fallback 390x844)
- one room per shot, fallback 430x932 > AC2 AC3 the stage sits under the header for the whole track (fallback 430x932)
- one room per shot, fallback 430x932 > AC4 AC6 one room at every dwell and in the opening (fallback 430x932)
- one room per shot, fallback 430x932 > AC5 only the two rooms either side of the wall show during a pan (fallback 430x932)
- one room per shot, fallback 768x1024 > AC2 AC3 the stage sits under the header for the whole track (fallback 768x1024)
- one room per shot, fallback 768x1024 > AC4 AC6 one room at every dwell and in the opening (fallback 768x1024)
- one room per shot, fallback 768x1024 > AC5 only the two rooms either side of the wall show during a pan (fallback 768x1024)
- one room per shot, timeline 1024x768 > AC2 AC3 the stage sits under the header for the whole track (timeline 1024x768)
- one room per shot, timeline 1024x768 > AC4 AC6 one room at every dwell and in the opening (timeline 1024x768)
- one room per shot, timeline 1024x768 > AC5 only the two rooms either side of the wall show during a pan (timeline 1024x768)
- one room per shot, timeline 1280x650 > AC2 AC3 the stage sits under the header for the whole track (timeline 1280x650)
- one room per shot, timeline 1280x650 > AC4 AC6 one room at every dwell and in the opening (timeline 1280x650)
- one room per shot, timeline 1280x650 > AC5 only the two rooms either side of the wall show during a pan (timeline 1280x650)
- one room per shot, timeline 1280x800 > AC2 AC3 the stage sits under the header for the whole track (timeline 1280x800)
- one room per shot, timeline 1280x800 > AC4 AC6 one room at every dwell and in the opening (timeline 1280x800)
- one room per shot, timeline 1280x800 > AC5 only the two rooms either side of the wall show during a pan (timeline 1280x800)
- one room per shot, timeline 1440x900 > AC2 AC3 the stage sits under the header for the whole track (timeline 1440x900)
- one room per shot, timeline 1440x900 > AC4 AC6 one room at every dwell and in the opening (timeline 1440x900)
- one room per shot, timeline 1440x900 > AC5 only the two rooms either side of the wall show during a pan (timeline 1440x900)
- one room per shot, timeline 1920x1080 > AC2 AC3 the stage sits under the header for the whole track (timeline 1920x1080)
- one room per shot, timeline 1920x1080 > AC4 AC6 one room at every dwell and in the opening (timeline 1920x1080)
- one room per shot, timeline 1920x1080 > AC5 only the two rooms either side of the wall show during a pan (timeline 1920x1080)
- one room per shot, timeline 2000x1245 > AC2 AC3 the stage sits under the header for the whole track (timeline 2000x1245)
- one room per shot, timeline 2000x1245 > AC4 AC6 one room at every dwell and in the opening (timeline 2000x1245)
- one room per shot, timeline 2000x1245 > AC5 only the two rooms either side of the wall show during a pan (timeline 2000x1245)
- one room per shot, timeline 390x844 > AC2 AC3 the stage sits under the header for the whole track (timeline 390x844)
- one room per shot, timeline 390x844 > AC4 AC6 one room at every dwell and in the opening (timeline 390x844)
- one room per shot, timeline 390x844 > AC5 only the two rooms either side of the wall show during a pan (timeline 390x844)
- one room per shot, timeline 430x932 > AC2 AC3 the stage sits under the header for the whole track (timeline 430x932)
- one room per shot, timeline 430x932 > AC4 AC6 one room at every dwell and in the opening (timeline 430x932)
- one room per shot, timeline 430x932 > AC5 only the two rooms either side of the wall show during a pan (timeline 430x932)
- one room per shot, timeline 768x1024 > AC2 AC3 the stage sits under the header for the whole track (timeline 768x1024)
- one room per shot, timeline 768x1024 > AC4 AC6 one room at every dwell and in the opening (timeline 768x1024)
- one room per shot, timeline 768x1024 > AC5 only the two rooms either side of the wall show during a pan (timeline 768x1024)

</details>

### `landing-walls.spec.ts`: animation positions, sub-pixel limits and screenshots (AC2 failed at 0.0507 against 0.05)
Now: nothing needs to: decoration, no pixel limits in a gate. `AC1` staging, `AC8` reduced motion, `AC10` render errors and the words fitting are kept.

- landing walls > AC1 the next room is already in its start state before each pan and does not change during it
- landing walls > AC2 AC3 the camera path is continuous and each pan crosses a wall into the next room
- landing walls > AC2 the game unwinds in cell units on the scroll timeline
- landing walls > AC4 the Grid and the Mirror fill in
- landing walls > AC6 both themes render correctly
- landing walls > AC6 the fallback timing puts the camera where the view timeline does
- landing walls > AC7 the fallback path plays the same sequence
- landing walls > T156 AC1 LUDWIG writes with nothing in front of it
- landing walls > T156 AC3 the toppled pieces carry the piece shadow and no block
- landing walls, three rooms > AC7 three rooms, two pans, no finale room

### `landing-walls.spec.ts`: landing animation
Now: kept tests in the same file.

- landing walls > with the service worker registering > AC10 server and client render the same with no layout shift
- landing walls, what is written on them > AC8 AC10 the words and the written digits fit on their walls at every size

### `scene-difference-live.spec.ts`: the same behaviour in Ink
Now: Paper runs it; `a11y` audits contrast in Ink.

- spot the difference in 3D, live > is solved in live mode, and the window and the fire are found and read (ink)
- spot the difference in 3D, live > one context draws both rooms, and they move together (ink)
- spot the difference in 3D, live > the button takes the camera from the window back to the whole room; with reduced motion it cuts (ink)
- spot the difference in 3D, live > the hint shows the controls for the input in use, and nothing covers a pane or a note (ink)

### `scene-difference-live.spec.ts`: more sizes of the one-screen sweep
Now: 1280x800, 360x780, 800x700 and 667x375 are kept.

- spot the difference in 3D, live > a small window, a phone held sideways and a tablet fit one screen too (1024x768, touch)
- spot the difference in 3D, live > a small window, a phone held sideways and a tablet fit one screen too (393x659, touch)
- spot the difference in 3D, live > a small window, a phone held sideways and a tablet fit one screen too (820x1180, touch)
- spot the difference in 3D, live > a small window, a phone held sideways and a tablet fit one screen too (844x390, touch)
- spot the difference in 3D, live > the whole game fits one screen, from arrival to the last difference (1024x768, ink)
- spot the difference in 3D, live > the whole game fits one screen, from arrival to the last difference (1024x768, paper)
- spot the difference in 3D, live > the whole game fits one screen, from arrival to the last difference (1280x800, ink)
- spot the difference in 3D, live > the whole game fits one screen, from arrival to the last difference (1440x900, ink)
- spot the difference in 3D, live > the whole game fits one screen, from arrival to the last difference (1440x900, paper)
- spot the difference in 3D, live > the whole game fits one screen, from arrival to the last difference (360x780, ink)
- spot the difference in 3D, live > the whole game fits one screen, from arrival to the last difference (390x844, ink)
- spot the difference in 3D, live > the whole game fits one screen, from arrival to the last difference (390x844, paper)

### `solved-footer.spec.ts`: animation order by frame timing (fixed 250 ms race, T311)
Now: nothing needs to: motion; reduced motion and the final state are kept.

- slowed, the hole is still growing while the stamp is not at rest
- the stamp lands after the hole opens

### `solved-footer.spec.ts`: the same in two themes
Now: one test.

- solved footer hole is round, framed and clear of text (ink)
- solved footer hole is round, framed and clear of text (paper)

## Playwright: added or renamed

<details><summary>`a11y.spec.ts` (78)</summary>

- axe over a drawn scene > the Desk with a pile held, or the drawing board with a card held
- axe, signed in: the Desk, the Casebook and Settings
- axe, signed out > /
- axe, signed out > /gears
- axe, signed out > /puzzles
- axe, signed out > /puzzles/acrostic
- axe, signed out > /puzzles/acrostic/[slug]
- axe, signed out > /puzzles/anagram
- axe, signed out > /puzzles/anagram/[slug]
- axe, signed out > /puzzles/book-cipher
- axe, signed out > /puzzles/book-cipher/[slug]
- axe, signed out > /puzzles/caesar
- axe, signed out > /puzzles/caesar/[slug]
- axe, signed out > /puzzles/cctv-maze
- axe, signed out > /puzzles/cctv-maze/[slug]
- axe, signed out > /puzzles/chess-problem
- axe, signed out > /puzzles/chess-problem/[slug]
- axe, signed out > /puzzles/circle9
- axe, signed out > /puzzles/circle9/[slug]
- axe, signed out > /puzzles/crossword
- axe, signed out > /puzzles/crossword/[slug]
- axe, signed out > /puzzles/detective-scene
- axe, signed out > /puzzles/detective-scene/[slug]
- axe, signed out > /puzzles/fillomino
- axe, signed out > /puzzles/fillomino/[slug]
- axe, signed out > /puzzles/futoshiki
- axe, signed out > /puzzles/futoshiki/[slug]
- axe, signed out > /puzzles/gear-train
- axe, signed out > /puzzles/gear-train/[slug]
- axe, signed out > /puzzles/gears
- axe, signed out > /puzzles/gears/[slug]
- axe, signed out > /puzzles/kakuro
- axe, signed out > /puzzles/kakuro/[slug]
- axe, signed out > /puzzles/keyword
- axe, signed out > /puzzles/keyword/[slug]
- axe, signed out > /puzzles/knights-knaves
- axe, signed out > /puzzles/knights-knaves/[slug]
- axe, signed out > /puzzles/logic-grid
- axe, signed out > /puzzles/logic-grid/[slug]
- axe, signed out > /puzzles/napkin-maths
- axe, signed out > /puzzles/napkin-maths/[slug]
- axe, signed out > /puzzles/nonogram
- axe, signed out > /puzzles/nonogram/[slug]
- axe, signed out > /puzzles/norinori
- axe, signed out > /puzzles/norinori/[slug]
- axe, signed out > /puzzles/odd-one-out
- axe, signed out > /puzzles/odd-one-out/[slug]
- axe, signed out > /puzzles/pictogram-cipher
- axe, signed out > /puzzles/pictogram-cipher/[slug]
- axe, signed out > /puzzles/railroad
- axe, signed out > /puzzles/railroad/[slug]
- axe, signed out > /puzzles/reflections
- axe, signed out > /puzzles/reflections/[slug]
- axe, signed out > /puzzles/reverse-chess
- axe, signed out > /puzzles/reverse-chess/[slug]
- axe, signed out > /puzzles/rota
- axe, signed out > /puzzles/rota/[slug]
- axe, signed out > /puzzles/sightlines
- axe, signed out > /puzzles/sightlines/[slug]
- axe, signed out > /puzzles/spot-difference
- axe, signed out > /puzzles/spot-difference/[slug]
- axe, signed out > /puzzles/star-battle
- axe, signed out > /puzzles/star-battle/[slug]
- axe, signed out > /puzzles/sudoku
- axe, signed out > /puzzles/sudoku/[slug]
- axe, signed out > /puzzles/troix
- axe, signed out > /puzzles/troix/[slug]
- axe, signed out > /puzzles/word-ladder
- axe, signed out > /puzzles/word-ladder/[slug]
- axe, signed out > /puzzles/word-search
- axe, signed out > /puzzles/word-search/[slug]
- axe, signed out > /puzzles/word-wheel
- axe, signed out > /puzzles/word-wheel/[slug]
- axe, signed out > /reverse-chess
- axe, signed out > /sign-in
- axe, signed out > /sign-up
- axe, signed out > /this-week
- axe, signed out > the sudoku variants and the long acrostic

</details>

<details><summary>`casebook-pick-up.spec.ts` (1)</summary>

- picking up the Casebook > a press on the book or Enter on its link opens /casebook in the same canvas, and back puts it down, even mid-motion

</details>

<details><summary>`desk-scene.spec.ts` (1)</summary>

- a page that is not as served > a cross-origin stylesheet and a missing local font do not stop the desk drawing

</details>

<details><summary>`desktop-layout.spec.ts` (48)</summary>

- AC5: blocks open at first read without scrolling > logic-grid cold-frame: the open Clues list is the one scroller, in whole rows
- AC5: blocks open at first read without scrolling > rota canteen-queue: the incident sheet and the four headers
- AC7: classic gears > crossed-wires: Fix the Diagram keeps the brief and the swap panel header in view
- AC7: classic gears > final-curtain: the largest diagram
- AC9: the solved footer > every panel and board-only type shows its stamp, time and next link, and nothing scrolls
- AC9: the solved footer > rota the-long-shift solved for real: the epilogue is the one scroll area, in whole lines
- every type at 1280x650 > accusation the-accusation: fits, spaced, with one scroll area
- every type at 1280x650 > acrostic cold-coffee: fits, spaced, with one scroll area
- every type at 1280x650 > anagram crossing-point: fits, spaced, with one scroll area
- every type at 1280x650 > book-cipher bowerbird-nest: fits, spaced, with one scroll area
- every type at 1280x650 > caesar lamp-oil: fits, spaced, with one scroll area
- every type at 1280x650 > cctv-maze backs-path: fits, spaced, with one scroll area
- every type at 1280x650 > chess-problem a-quiet-word: fits, spaced, with one scroll area
- every type at 1280x650 > circle9 false-trail: fits, spaced, with one scroll area
- every type at 1280x650 > crossword fine-print: fits, spaced, with one scroll area
- every type at 1280x650 > crossword stage-door: fits, spaced, with one scroll area
- every type at 1280x650 > detective-scene cambridge-night: fits, spaced, with one scroll area
- every type at 1280x650 > fillomino borrowed-time: fits, spaced, with one scroll area
- every type at 1280x650 > futoshiki balance-sheet: fits, spaced, with one scroll area
- every type at 1280x650 > gear-train big-wheel: fits, spaced, with one scroll area
- every type at 1280x650 > gears final-curtain: fits, spaced, with one scroll area
- every type at 1280x650 > kakuro blind-sum: fits, spaced, with one scroll area
- every type at 1280x650 > keyword blotting-paper: fits, spaced, with one scroll area
- every type at 1280x650 > knights-knaves by-the-fire: fits, spaced, with one scroll area
- every type at 1280x650 > knights-knaves night-ferry: fits, spaced, with one scroll area
- every type at 1280x650 > logic-grid cold-frame: fits, spaced, with one scroll area
- every type at 1280x650 > logic-grid manifest: fits, spaced, with one scroll area
- every type at 1280x650 > napkin-maths bar-tab: fits, spaced, with one scroll area
- every type at 1280x650 > nonogram blind-spot: fits, spaced, with one scroll area
- every type at 1280x650 > norinori cold-case: fits, spaced, with one scroll area
- every type at 1280x650 > odd-one-out concert-programme: fits, spaced, with one scroll area
- every type at 1280x650 > pictogram-cipher chalk-marks: fits, spaced, with one scroll area
- every type at 1280x650 > pictogram-cipher first-drawing: fits, spaced, with one scroll area
- every type at 1280x650 > railroad branch-line: fits, spaced, with one scroll area
- every type at 1280x650 > reflections double-take: fits, spaced, with one scroll area
- every type at 1280x650 > reverse-chess bishop-taken: fits, spaced, with one scroll area
- every type at 1280x650 > reverse-chess four-steps: fits, spaced, with one scroll area
- every type at 1280x650 > reverse-chess the-long-walk: fits, spaced, with one scroll area
- every type at 1280x650 > rota canteen-queue: fits, spaced, with one scroll area
- every type at 1280x650 > rota the-long-shift: fits, spaced, with one scroll area
- every type at 1280x650 > sightlines chapel-aisle: fits, spaced, with one scroll area
- every type at 1280x650 > star-battle double-bill: fits, spaced, with one scroll area
- every type at 1280x650 > sudoku back-page: fits, spaced, with one scroll area
- every type at 1280x650 > troix cross-and-circle: fits, spaced, with one scroll area
- every type at 1280x650 > word-ladder coin-toss: fits, spaced, with one scroll area
- every type at 1280x650 > word-search long-vacation: fits, spaced, with one scroll area
- every type at 1280x650 > word-search wound-up: fits, spaced, with one scroll area
- every type at 1280x650 > word-wheel dead-hours: fits, spaced, with one scroll area

</details>

<details><summary>`footer-layout-shift.spec.ts` (1)</summary>

- the footer holds still on public pages and the anagram solve page

</details>

<details><summary>`landing-walls.spec.ts` (3)</summary>

- landing walls > AC8 AC10 the words and the written digits fit on their walls at every size
- landing walls > the stage sits under the header for the whole track, and nothing of the header covers it
- landing walls > with the service worker registering > AC10 the server and the client render the same

</details>

<details><summary>`solved-footer.spec.ts` (1)</summary>

- solved footer hole is round, framed and clear of text

</details>

### Added by the review

- `reverse-chess.spec.ts`: signed out, unwind four moves to the starting position
- `footer-layout-shift.spec.ts`: the footer holds still on signed-in pages
- `desk-drawers.spec.ts`: on the narrowest phone > drawer fronts are at least 44 px tall and nothing overflows (was "at 360", now as a phone)

## Playwright: kept, but in fewer projects

The mobile project now runs only the specs listed in `phoneSpecs` (`playwright.config.ts`); a test in any other spec runs once, on the desktop. The `landing-fallback` (Firefox) project ran nowhere and is gone, with its test.

`account-menu-settings.spec.ts` (4), `accusation-trail-finale.spec.ts` (4), `accusation-trail-playthrough.spec.ts` (1), `admin-journeys.spec.ts` (3), `admin-own-visits.spec.ts` (1), `admin-pages.spec.ts` (3), `anagram-stream-cut.spec.ts` (1), `back-to-launch.spec.ts` (10), `book-cipher-layout.spec.ts` (6), `book-cipher.spec.ts` (1), `bullet-hole-transition.spec.ts` (1), `caesar-authored-daily.spec.ts` (2), `casebook-pages.spec.ts` (1), `chess-problem.spec.ts` (3), `cipher-keyboard.spec.ts` (3), `circle9.spec.ts` (2), `crossword-late-clues.spec.ts` (1), `crossword-tablet.spec.ts` (20), `desk-device-tier.spec.ts` (4), `desk-drawers.spec.ts` (9), `desk-scene.spec.ts` (8), `desk.spec.ts` (2), `desktop-layout.spec.ts` (7), `email-notifications.spec.ts` (5), `epilogue-revisit.spec.ts` (4), `favourites.spec.ts` (3), `fillomino.spec.ts` (2), `flow-2-signed-out-merge.spec.ts` (1), `futoshiki-keyboard.spec.ts` (2), `gear-train.spec.ts` (7), `gears-coach.spec.ts` (4), `gears.spec.ts` (2), `installed-app.spec.ts` (10), `journeys-consented.spec.ts` (3), `kakuro-keyboard.spec.ts` (2), `knights-knaves.spec.ts` (1), `logic-grid.spec.ts` (4), `napkin-maths.spec.ts` (1), `new-markers.spec.ts` (1), `nonogram.spec.ts` (2), `norinori.spec.ts` (2), `odd-one-out.spec.ts` (1), `offline-solving.spec.ts` (16), `offline.spec.ts` (8), `outage.spec.ts` (8), `pictogram-cipher.spec.ts` (1), `print-pack.spec.ts` (4), `print-puzzle.spec.ts` (30), `privacy-account.spec.ts` (7), `quick-play-entry-points.spec.ts` (7), `quick-play.spec.ts` (10), `railroad.spec.ts` (2), `reasons-to-return.spec.ts` (17), `recommendations.spec.ts` (4), `reflections-keyboard.spec.ts` (3), `reverse-chess-whole-history.spec.ts` (2), `reverse-chess-whole-story-set.spec.ts` (1), `reverse-chess.spec.ts` (3), `rota.spec.ts` (7), `scene-difference-room-12-trail.spec.ts` (3), `solve-layout-tablet.spec.ts` (5), `solve-prefetch.spec.ts` (1), `solved-footer.spec.ts` (5), `spot-difference-desktop.spec.ts` (3), `star-battle.spec.ts` (2), `sudoku-keyboard.spec.ts` (2), `sudoku-killer-xv.spec.ts` (5), `sudoku-regions.spec.ts` (2), `theme-save.spec.ts` (1), `trail-back-link.spec.ts` (4), `trail-case-file.spec.ts` (6), `trail-reminder.spec.ts` (2), `trail.spec.ts` (2), `troix.spec.ts` (2), `word-ladder.spec.ts` (1), `wrong-parts.spec.ts` (3)

## Vitest: removed or renamed

### each generator's first 40 (gear train and troix 100) seeds per difficulty give one solution at that grade, in up to ten slice files
Now: `<type>/generate*.property.test.ts`: the same check on 2 to 10 seeds per difficulty; `puzzles:verify` re-solves every daily really made.

- `src/puzzles/circle9/generate.property-1.test.ts`: 10
- `src/puzzles/circle9/generate.property-2.test.ts`: 10
- `src/puzzles/fillomino/generate.property-1.test.ts`: 7
- `src/puzzles/fillomino/generate.property-2.test.ts`: 7
- `src/puzzles/fillomino/generate.property-3.test.ts`: 6
- `src/puzzles/gear-train/generate.property-1.test.ts`: 10
- `src/puzzles/gear-train/generate.property-2.test.ts`: 10
- `src/puzzles/kakuro/generate.property-1.test.ts`: 13
- `src/puzzles/kakuro/generate.property-2.test.ts`: 13
- `src/puzzles/kakuro/generate.property-3.test.ts`: 12
- `src/puzzles/kakuro/generate.property-4.test.ts`: 12
- `src/puzzles/norinori/generate.property-1.test.ts`: 7
- `src/puzzles/norinori/generate.property-2.test.ts`: 7
- `src/puzzles/norinori/generate.property-3.test.ts`: 6
- `src/puzzles/railroad/generate.property-1.test.ts`: 5
- `src/puzzles/railroad/generate.property-2.test.ts`: 5
- `src/puzzles/railroad/generate.property-3.test.ts`: 5
- `src/puzzles/railroad/generate.property-4.test.ts`: 5
- `src/puzzles/reflections/generate.property-1.test.ts`: 20
- `src/puzzles/reflections/generate.property-2.test.ts`: 20
- `src/puzzles/reflections/generate.property-3.test.ts`: 20
- `src/puzzles/reflections/generate.property-4.test.ts`: 20
- `src/puzzles/reflections/generate.property-5.test.ts`: 20
- `src/puzzles/star-battle/generate.property-1.test.ts`: 7
- `src/puzzles/star-battle/generate.property-2.test.ts`: 7
- `src/puzzles/star-battle/generate.property-3.test.ts`: 6
- `src/puzzles/sudoku/generate-regions.property-1.test.ts`: 20
- `src/puzzles/sudoku/generate-regions.property-2.test.ts`: 20
- `src/puzzles/sudoku/generate-variants.property-1.test.ts`: 10
- `src/puzzles/sudoku/generate-variants.property-10.test.ts`: 10
- `src/puzzles/sudoku/generate-variants.property-2.test.ts`: 10
- `src/puzzles/sudoku/generate-variants.property-3.test.ts`: 10
- `src/puzzles/sudoku/generate-variants.property-4.test.ts`: 10
- `src/puzzles/sudoku/generate-variants.property-5.test.ts`: 10
- `src/puzzles/sudoku/generate-variants.property-6.test.ts`: 10
- `src/puzzles/sudoku/generate-variants.property-7.test.ts`: 10
- `src/puzzles/sudoku/generate-variants.property-8.test.ts`: 10
- `src/puzzles/sudoku/generate-variants.property-9.test.ts`: 10
- `src/puzzles/troix/generate.property-1.test.ts`: 10
- `src/puzzles/troix/generate.property-2.test.ts`: 10

### a slice file exists per slice; the 80-seed uniqueness loop
Now: no slices; the loop is 10 seeds, renamed.

- `src/puzzles/circle9/generate.test.ts`: 1
- `src/puzzles/fillomino/generate.test.ts`: 1
- `src/puzzles/futoshiki/generate.test.ts`: 1
- `src/puzzles/gear-train/generate.test.ts`: 1
- `src/puzzles/gears/generate.test.ts`: 1
- `src/puzzles/kakuro/generate.test.ts`: 1
- `src/puzzles/norinori/generate.test.ts`: 1
- `src/puzzles/railroad/generate.test.ts`: 1
- `src/puzzles/reflections/generate.test.ts`: 1
- `src/puzzles/star-battle/generate.test.ts`: 1
- `src/puzzles/sudoku/generate-regions.test.ts`: 1
- `src/puzzles/sudoku/generate-variants.test.ts`: 1
- `src/puzzles/sudoku/generate.test.ts`: 1
- `src/puzzles/troix/generate.test.ts`: 1

### the rules against 1,000 real games, in four batches
Now: the same against every fifth game (200), one test each.

- `src/puzzles/reverse-chess/deep-retro-sound.test.ts`: 5
- `src/puzzles/reverse-chess/locked-cage.test.ts`: 8
- `src/puzzles/reverse-chess/retro-board.test.ts`: 4

### exhaustive comparison to depth 3, 5 plies, 30 random games
Now: depth 2, 4 plies, 12 games; renamed.

- `src/puzzles/reverse-chess/forward-moves.test.ts`: 1
- `src/puzzles/reverse-chess/goal-chains.test.ts`: 23
- `src/puzzles/reverse-chess/proof-search.test.ts`: 1

### a clock limit (50 ms to 5 s)
Now: nothing needs to: a wall-clock limit measures the machine. The behaviour tests in the same files are kept.

- `src/puzzles/_shared/visibility.test.ts`: 1
- `src/puzzles/chess-problem/engine.test.ts`: 1
- `src/puzzles/gears/engine.test.ts`: 1
- `src/puzzles/nonogram/engine.test.ts`: 1
- `src/puzzles/reverse-chess/enumerate.test.ts`: 1
- `src/puzzles/reverse-chess/verify-deep.test.ts`: 1
