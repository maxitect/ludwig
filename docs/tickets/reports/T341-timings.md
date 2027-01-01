# T341: time per file and per test

Before: `origin/main` with Playwright's and Vitest's JSON reporters, 1-minute load 6 to 25 on 10 cores. After: the last of the five gates in the report (e2e) and the Vitest run of that gate. A dash means the file or test did not run (deleted, added or renamed). Times are each test's own, so they add up to more than the wall time.

Totals: e2e 6160 s before, 1877 s after; Vitest 2274 s before, 413 s after.

## Playwright, per file (both batches, trail build left out)

| Before (s) | After (s) | Name |
|---:|---:|---|
| 782.2 | 7.9 | landing-walls.spec.ts |
| 645.0 | 214.1 | a11y.spec.ts |
| 380.7 | 63.8 | desktop-layout.spec.ts |
| 295.4 | 41.8 | desk-scene.spec.ts |
| 288.0 | - | casebook-book.spec.ts |
| 284.7 | 161.1 | scene-difference-live.spec.ts |
| 244.9 | 43.2 | desk-board.spec.ts |
| 181.4 | - | casebook-stage.spec.ts |
| 153.3 | 3.9 | desk-view-switch.spec.ts |
| 141.1 | 33.2 | desk-drawers.spec.ts |
| 113.9 | 41.0 | desk-holding.spec.ts |
| 108.6 | 6.5 | footer-layout-shift.spec.ts |
| 102.9 | 88.8 | crossword-mobile.spec.ts |
| 101.6 | 68.5 | install-offer-mobile.spec.ts |
| 96.8 | 82.1 | offline-solving.spec.ts |
| 87.1 | 29.5 | reasons-to-return.spec.ts |
| 76.4 | 31.1 | print-puzzle.spec.ts |
| 74.6 | 17.8 | offline.spec.ts |
| 74.5 | 66.8 | outage.spec.ts |
| 70.8 | 44.3 | device-copy.spec.ts |
| 69.7 | 23.9 | sudoku-killer-xv.spec.ts |
| 63.7 | 27.9 | quick-play.spec.ts |
| 55.1 | - | desk-board-arrows.spec.ts |
| 52.5 | 11.1 | desk-device-tier.spec.ts |
| 51.7 | 7.2 | solved-footer.spec.ts |
| 50.7 | 40.5 | consent-again.spec.ts |
| 43.4 | 2.1 | desk-trail.spec.ts |
| 42.2 | 17.8 | nonogram.spec.ts |
| 41.7 | 35.6 | casebook-flat.spec.ts |
| 39.6 | 14.6 | installed-app.spec.ts |
| 38.6 | 16.2 | accusation-trail-finale.spec.ts |
| 38.2 | 33.7 | share-result.spec.ts |
| 38.1 | 13.9 | epilogue-revisit.spec.ts |
| 38.0 | 22.1 | desk-layout.spec.ts |
| 37.2 | 26.5 | trail-landing.spec.ts |
| 36.5 | - | flow-1-signup-solve-casebook.spec.ts |
| 35.3 | 17.8 | desk-board-chest.spec.ts |
| 35.0 | 23.0 | word-wheel.spec.ts |
| 33.8 | 27.8 | collection-cards-mobile.spec.ts |
| 31.9 | - | casebook-spike.spec.ts |
| 30.2 | 11.5 | back-to-launch.spec.ts |
| 28.9 | 23.4 | feedback.spec.ts |
| 27.8 | 6.3 | chess-problem.spec.ts |
| 26.8 | 11.6 | quick-play-entry-points.spec.ts |
| 26.7 | 15.8 | consent-banner.spec.ts |
| 25.0 | 8.9 | rota.spec.ts |
| 24.2 | 13.9 | detective-scene.spec.ts |
| 24.0 | 8.4 | sudoku-regions.spec.ts |
| 23.6 | 14.7 | casebook.spec.ts |
| 22.5 | 8.4 | logic-grid.spec.ts |
| 22.1 | 6.9 | privacy-account.spec.ts |
| 22.0 | 8.2 | wrong-parts.spec.ts |
| 21.5 | 21.6 | gears-layout.spec.ts |
| 21.2 | 11.4 | book-cipher-layout.spec.ts |
| 20.9 | 6.1 | gears-coach.spec.ts |
| 19.5 | 4.8 | flow-2-signed-out-merge.spec.ts |
| 19.0 | 15.8 | sudoku-mobile.spec.ts |
| 18.8 | 17.3 | preview-raster-mobile.spec.ts |
| 18.1 | 4.8 | email-notifications.spec.ts |
| 17.6 | 5.6 | gear-train.spec.ts |
| 17.4 | 4.7 | cipher-keyboard.spec.ts |
| 17.1 | 6.4 | trail-case-file.spec.ts |
| 16.9 | 4.7 | word-search.spec.ts |
| 16.7 | 5.5 | favourites.spec.ts |
| 16.6 | 12.4 | reverse-chess-whole-history.spec.ts |
| 15.4 | 3.5 | scene-difference-room-12-trail.spec.ts |
| 15.2 | 5.9 | account-menu-settings.spec.ts |
| 15.0 | 12.2 | cipher-mobile.spec.ts |
| 14.8 | 11.2 | accusation-trail-playthrough.spec.ts |
| 14.3 | 5.3 | desk.spec.ts |
| 13.9 | 4.5 | recommendations.spec.ts |
| 13.7 | 4.9 | reflections-keyboard.spec.ts |
| 13.6 | 5.8 | railroad.spec.ts |
| 13.0 | 4.5 | fillomino.spec.ts |
| 12.9 | 4.0 | kakuro-keyboard.spec.ts |
| 12.8 | 7.1 | reverse-chess.spec.ts |
| 12.7 | 5.9 | how-to-play.spec.ts |
| 12.6 | 6.4 | trail-back-link.spec.ts |
| 12.4 | 8.3 | book-cipher-mobile.spec.ts |
| 11.3 | 3.9 | norinori.spec.ts |
| 11.2 | 3.8 | circle9.spec.ts |
| 10.5 | 4.1 | futoshiki-keyboard.spec.ts |
| 10.5 | 2.8 | sudoku-keyboard.spec.ts |
| 10.5 | 3.0 | troix.spec.ts |
| 9.9 | 2.8 | knights-knaves.spec.ts |
| 9.4 | 13.8 | casebook-pick-up.spec.ts |
| 9.4 | 5.6 | admin-own-visits.spec.ts |
| 9.3 | 2.8 | star-battle.spec.ts |
| 9.3 | 2.8 | acrostic.spec.ts |
| 8.6 | 8.6 | solve-prefetch.spec.ts |
| 8.4 | 2.8 | journeys-consented.spec.ts |
| 8.0 | 2.5 | odd-one-out.spec.ts |
| 7.8 | 2.4 | napkin-maths.spec.ts |
| 7.6 | 6.0 | trail.spec.ts |
| 7.2 | 3.0 | caesar-authored-daily.spec.ts |
| 7.1 | 2.5 | gears.spec.ts |
| 7.0 | 2.2 | casebook-pages.spec.ts |
| 6.8 | 2.1 | word-ladder.spec.ts |
| 6.7 | 5.1 | smoke.spec.ts |
| 6.3 | 2.9 | pictogram-cipher.spec.ts |
| 5.7 | 2.1 | admin-pages.spec.ts |
| 5.2 | 4.1 | reverse-chess-whole-story-set.spec.ts |
| 5.2 | 1.9 | admin-journeys.spec.ts |
| 5.1 | 4.2 | puzzle-keyboard.spec.ts |
| 4.8 | 2.0 | new-markers.spec.ts |
| 4.8 | 1.3 | book-cipher.spec.ts |
| 4.4 | 1.5 | theme-save.spec.ts |
| 4.1 | 2.0 | print-pack.spec.ts |
| 4.1 | 2.2 | anagram-stream-cut.spec.ts |
| 3.9 | 2.3 | nav-sheet-mobile.spec.ts |
| 3.2 | 2.9 | reverse-chess-mobile.spec.ts |
| 3.0 | 1.8 | spot-difference-mobile.spec.ts |
| 2.2 | 2.5 | solve-shell-mobile.spec.ts |
| 1.9 | 0.9 | spot-difference-desktop.spec.ts |
| 1.9 | 2.2 | sign-in-mobile.spec.ts |
| 1.5 | 0.8 | bullet-hole-transition.spec.ts |
| 1.4 | 0.7 | sightlines-brief.spec.ts |
| 1.1 | 0.8 | crossword-late-clues.spec.ts |

## Playwright, the 40 slowest tests before and after

| Before (s) | After (s) | Name |
|---:|---:|---|
| 139.4 | - | [desktop] casebook-stage.spec.ts keeps one canvas and one context across the Desk and the Casebook |
| 112.0 | 20.7 | [desktop] desktop-layout.spec.ts every panel and board-only type shows its stamp, time and next link, and nothing scrolls |
| 105.1 | 3.9 | [desktop] desk-view-switch.spec.ts the other view's switch is under the pointer that pressed this one, on the Desk and the Casebook |
| 88.7 | - | [desktop] footer-layout-shift.spec.ts the footer holds still on signed-in pages |
| 74.0 | 6.8 | [mobile] desk-board.spec.ts at every portrait size the easel and its buttons are on one screen, clear of the file at its foot |
| 71.6 | 15.4 | [desktop] desk-drawers.spec.ts open by pointer, and a locked one opens once its key is found |
| 63.8 | - | [mobile] casebook-book.spec.ts opens at the first spread on a reload, with every section on its pages |
| 56.8 | 3.2 | [mobile] desk-board.spec.ts on a landscape phone the desk shows whole, and a pile and a drawer open by touch |
| 48.4 | 12.3 | [desktop] desk-scene.spec.ts piles are picked up, sifted, opened and put down by pointer |
| 42.0 | - | [mobile] casebook-stage.spec.ts keeps one canvas and one context across the Desk and the Casebook |
| 41.0 | - | [desktop] desk-view-switch.spec.ts it overlaps no button or board count the scene shows and no anchor, at each size |
| 40.6 | - | [mobile] casebook-book.spec.ts a hash opens its page, a turn replaces it, and back and forward keep the page |
| 36.9 | 37.3 | [desktop] outage.spec.ts moves made during an outage reach the account afterwards |
| 36.9 | - | [desktop] casebook-book.spec.ts a hash opens its page, a turn replaces it, and back and forward keep the page |
| 34.3 | 3.6 | [desktop] desk-drawers.spec.ts open by keyboard from the hero's lists |
| 33.0 | 7.7 | [desktop] desk-scene.spec.ts the keyboard picks up with Tab, sifts with Tab and arrows, opens with Enter and puts down with Escape |
| 32.6 | - | [desktop] casebook-book.spec.ts opens at the first spread on a reload, with every section on its pages |
| 31.1 | - | [desktop] landing-walls.spec.ts AC4 AC6 one room at every dwell and in the opening (timeline 2000x1245) |
| 30.6 | - | [desktop] desk-scene.spec.ts is selected, copied and leaves the scene around it pressable |
| 30.6 | - | [desktop] casebook-book.spec.ts turns by keys, the Previous / Next pair, tap, pointer drag or swipe, and a short drag falls back |
| 30.4 | - | [mobile] casebook-book.spec.ts turns by keys, the Previous / Next pair, tap, pointer drag or swipe, and a short drag falls back |
| 28.0 | - | [mobile] desk-board-arrows.spec.ts the board arrows hold still through a press and a turn, at every portrait size |
| 27.8 | - | [desktop] landing-walls.spec.ts AC4 AC6 one room at every dwell and in the opening (timeline 1920x1080) |
| 27.2 | - | [desktop] desk-board-arrows.spec.ts the board arrows hold still through a press and a turn, at every portrait size |
| 26.7 | - | [desktop] landing-walls.spec.ts AC4 AC6 one room at every dwell and in the opening (fallback 2000x1245) |
| 25.9 | - | [desktop] flow-1-signup-solve-casebook.spec.ts sign up, solve a quick crossword and see it in the Casebook |
| 24.4 | - | [desktop] landing-walls.spec.ts AC4 AC6 one room at every dwell and in the opening (fallback 1920x1080) |
| 23.4 | 11.1 | [mobile] desk-board.spec.ts a card is taken, browsed, opened and put back by touch, and the back gesture puts it back |
| 22.0 | - | [desktop] desk-scene.spec.ts that is restored draws the same desk and held sheets again |
| 21.3 | - | [desktop] desk-scene.spec.ts while a drawer is open the faded heading takes no presses |
| 21.2 | 9.3 | [desktop] desk-holding.spec.ts gives way to the shelves when the scene has not drawn within the time limit |
| 20.9 | - | [desktop] landing-walls.spec.ts AC4 AC6 one room at every dwell and in the opening (timeline 1440x900) |
| 20.9 | - | [mobile] desk-board.spec.ts a lost WebGL context that is restored draws the same board and held card again |
| 20.1 | 6.5 | [desktop] offline.spec.ts no session-dependent response is cached and sign-out leaves nothing readable |
| 19.9 | 6.5 | [desktop] footer-layout-shift.spec.ts the footer holds still on public pages and the anagram solve page |
| 19.3 | 7.3 | [desktop] device-copy.spec.ts crossword: a saved copy it cannot read leaves the puzzle as set, not an error page |
| 18.6 | - | [desktop] landing-walls.spec.ts AC4 AC6 one room at every dwell and in the opening (fallback 1440x900) |
| 18.5 | - | [mobile] desk-holding.spec.ts gives way to the shelves when the scene has not drawn within the time limit |
| 18.1 | 6.2 | [desktop] offline-solving.spec.ts opens offline, takes a move and keeps it over a reload, signed out |
| 18.0 | - | [desktop] desk-scene.spec.ts a tap picks a pile up and a sideways swipe sifts it |
| 17.9 | 18.2 | [desktop] scene-difference-live.spec.ts every camera button moves the camera as its gesture does, within the limits, and says so |
| 17.8 | 8.3 | [desktop] desk-holding.spec.ts holds a still, never the lists or the plain Casebook, on a full load and on client navigation |
| 17.5 | 9.5 | [desktop] outage.spec.ts pages that need no data show in full, with and without a session |
| 17.3 | 17.2 | [mobile] scene-difference-live.spec.ts every camera button moves the camera as its gesture does, within the limits, and says so |
| 15.8 | 14.9 | [mobile] crossword-mobile.spec.ts a crossword is solved by tapping alone |
| 15.2 | 13.1 | [desktop] nonogram.spec.ts taps cycle a cell, a drag paints a run, and the picture shows in both themes |
| 15.1 | 14.6 | [iphone] crossword-mobile.spec.ts a crossword is solved by tapping alone |
| 14.8 | 11.2 | [desktop] accusation-trail-playthrough.spec.ts the whole trail, played through the page's links, signed out |
| 14.4 | 14.6 | [mobile] desk-board-chest.spec.ts by touch: the note under the pad, a locked drawer, a hidden card and a case file |
| 14.0 | 9.7 | [desktop] accusation-trail-finale.spec.ts the trail is played from the first step to a closed case, signed out |
| 13.0 | 13.1 | [desktop] scene-difference-live.spec.ts every camera move has a key: Shift and an arrow moves, Alt and an arrow turns, plus and minus zoom |
| 12.4 | 9.3 | [desktop] casebook-flat.spec.ts the 3D view switch brings the book's layout back in place and saves it, and is gone where no scene could show |
| 11.2 | 10.8 | [mobile] share-result.spec.ts nothing prompts a share |
| 11.2 | 10.8 | [desktop] share-result.spec.ts nothing prompts a share |
| 10.6 | 8.7 | [iphone] install-offer-mobile.spec.ts waits for a first solve, appears once and stays dismissed |
| 10.2 | 10.6 | [desktop] scene-difference-live.spec.ts the whole game fits one screen, from arrival to the last difference (1280x800, paper) |
| 10.0 | 8.7 | [iphone] crossword-mobile.spec.ts next walks every entry once and returns to 1 Across |
| 9.6 | 9.6 | [mobile] scene-difference-live.spec.ts the whole game fits one screen, from arrival to the last difference (360x780, paper) |
| 9.5 | 8.6 | [desktop] preview-raster-mobile.spec.ts every type's preview reaches the 3D Desk's sheets from a hidden container |
| 9.5 | 9.7 | [iphone] collection-cards-mobile.spec.ts the puzzle lists fit a phone with New and Solved on a row |
| 9.3 | 9.2 | [mobile] casebook-flat.spec.ts the 3D view switch brings the book's layout back in place and saves it, and is gone where no scene could show |
| 9.3 | 8.7 | [iphone] preview-raster-mobile.spec.ts every type's preview reaches the 3D Desk's sheets from a hidden container |
| 9.0 | 9.0 | [desktop] quick-play.spec.ts a pick that never returns shows Try again and a link, and Try again picks |
| 8.8 | 8.4 | [desktop] offline-solving.spec.ts is fetched once a day by the installed app without a press |
| 8.6 | 8.6 | [desktop] solve-prefetch.spec.ts a repeat visit to a solve page leaves no type-page prefetch hanging |
| 8.4 | 8.6 | [desktop] scene-difference-live.spec.ts is solved in live mode, and the window and the fire are found and read (paper) |
| 8.2 | 7.8 | [iphone] crossword-mobile.spec.ts the clue sheet opens on the active clue |
| 8.2 | 8.3 | [mobile] scene-difference-live.spec.ts is solved in live mode, and the window and the fire are found and read (paper) |
| 5.1 | 13.9 | [desktop] offline-solving.spec.ts no saved copy holds an attempt, and a locked drawer's copy is the locked page |
| 1.1 | 8.2 | [desktop] print-puzzle.spec.ts a half-filled crossword prints as set |
| - | 10.0 | [mobile] a11y.spec.ts /puzzles/crossword/[slug] |
| - | 9.7 | [desktop] a11y.spec.ts the sudoku variants and the long acrostic |
| - | 9.0 | [desktop] a11y.spec.ts /puzzles/crossword/[slug] |
| - | 7.7 | [desktop] a11y.spec.ts axe, signed in: the Desk, the Casebook and Settings |

## Vitest, per file (the 60 slowest before and after)

| Before (s) | After (s) | Name |
|---:|---:|---|
| 86.6 | - | src/puzzles/sudoku/generate-variants.property-10.test.ts |
| 81.2 | 18.7 | src/puzzles/reverse-chess/goal-chains.test.ts |
| 79.3 | - | src/puzzles/norinori/generate.property-2.test.ts |
| 78.6 | - | src/puzzles/sudoku/generate-variants.property-2.test.ts |
| 75.0 | - | src/puzzles/reflections/generate.property-4.test.ts |
| 70.7 | - | src/puzzles/fillomino/generate.property-2.test.ts |
| 70.3 | - | src/puzzles/sudoku/generate-regions.property-2.test.ts |
| 69.0 | - | src/puzzles/sudoku/generate-variants.property-1.test.ts |
| 68.7 | - | src/puzzles/sudoku/generate-variants.property-3.test.ts |
| 68.2 | - | src/puzzles/sudoku/generate-variants.property-6.test.ts |
| 66.7 | - | src/puzzles/reflections/generate.property-2.test.ts |
| 66.4 | - | src/puzzles/sudoku/generate-variants.property-5.test.ts |
| 61.3 | - | src/puzzles/sudoku/generate-variants.property-8.test.ts |
| 58.2 | - | src/puzzles/reflections/generate.property-1.test.ts |
| 57.6 | - | src/puzzles/sudoku/generate-variants.property-7.test.ts |
| 57.5 | - | src/puzzles/star-battle/generate.property-2.test.ts |
| 54.6 | - | src/puzzles/reflections/generate.property-3.test.ts |
| 52.3 | - | src/puzzles/sudoku/generate-variants.property-4.test.ts |
| 50.7 | - | src/puzzles/norinori/generate.property-3.test.ts |
| 48.8 | - | src/puzzles/fillomino/generate.property-1.test.ts |
| 45.9 | 56.2 | scripts/seed-all-types.test.ts |
| 43.9 | 9.8 | src/puzzles/futoshiki/generate.test.ts |
| 43.5 | - | src/puzzles/circle9/generate.property-1.test.ts |
| 42.6 | - | src/puzzles/reflections/generate.property-5.test.ts |
| 42.6 | - | src/puzzles/circle9/generate.property-2.test.ts |
| 39.5 | 11.2 | src/puzzles/sudoku/grade-variants.test.ts |
| 39.3 | - | src/puzzles/sudoku/generate-regions.property-1.test.ts |
| 39.0 | - | src/puzzles/sudoku/generate-variants.property-9.test.ts |
| 36.9 | - | src/puzzles/kakuro/generate.property-2.test.ts |
| 34.9 | - | src/puzzles/kakuro/generate.property-3.test.ts |
| 34.7 | - | src/puzzles/norinori/generate.property-1.test.ts |
| 33.3 | 11.2 | src/puzzles/reverse-chess/locked-cage.test.ts |
| 33.0 | - | src/puzzles/fillomino/generate.property-3.test.ts |
| 32.3 | - | src/puzzles/kakuro/generate.property-1.test.ts |
| 29.4 | 5.9 | src/puzzles/reverse-chess/deep-retro-sound.test.ts |
| 29.3 | - | src/puzzles/star-battle/generate.property-1.test.ts |
| 24.2 | - | src/puzzles/railroad/generate.property-1.test.ts |
| 24.1 | - | src/puzzles/kakuro/generate.property-4.test.ts |
| 24.1 | - | src/puzzles/star-battle/generate.property-3.test.ts |
| 24.0 | - | src/puzzles/railroad/generate.property-3.test.ts |
| 16.2 | - | src/puzzles/railroad/generate.property-2.test.ts |
| 16.2 | 1.9 | src/puzzles/sudoku/generate.test.ts |
| 16.0 | 14.9 | src/puzzles/sudoku/generate-variants.test.ts |
| 15.5 | 3.3 | src/puzzles/reverse-chess/retro-board.test.ts |
| 15.4 | - | src/puzzles/railroad/generate.property-4.test.ts |
| 13.1 | 2.0 | src/puzzles/reverse-chess/proof-search.test.ts |
| 12.1 | - | src/puzzles/troix/generate.property-1.test.ts |
| 11.5 | - | src/puzzles/troix/generate.property-2.test.ts |
| 9.6 | 12.4 | scripts/generate-daily.test.ts |
| 9.2 | 3.6 | src/puzzles/reverse-chess/forward-moves.test.ts |
| 7.3 | 9.5 | scripts/dev/fill-crossword.test.ts |
| 7.2 | 7.1 | src/app/og-card.test.ts |
| 7.2 | 6.7 | src/puzzles/sudoku/generate-regions.test.ts |
| 5.0 | 4.5 | src/puzzles/star-battle/generate.test.ts |
| 4.7 | 4.6 | src/puzzles/kakuro/generate.test.ts |
| 3.8 | 3.9 | src/components/puzzle/solve-chrome.test.tsx |
| 3.4 | 2.2 | src/puzzles/gears/generate.test.ts |
| 3.2 | 2.9 | src/puzzles/reverse-chess/proof-game.test.ts |
| 3.1 | 3.3 | src/puzzles/registry-imports.test.ts |
| 3.0 | 4.2 | scripts/seed.test.ts |
| 2.9 | 2.7 | src/puzzles/norinori/generate.test.ts |
| 2.6 | 2.8 | src/puzzles/railroad/generate.test.ts |
| 2.2 | 2.0 | src/puzzles/fillomino/generate.test.ts |
| 2.0 | 2.6 | scripts/dev/daily-ciphers.test.ts |
| 1.8 | 1.7 | src/puzzles/word-ladder/generate.test.ts |
| 1.8 | 2.1 | src/puzzles/gears/coach-solver.test.tsx |
| 1.6 | 1.8 | src/puzzles/reverse-chess/verify-whole-history.test.ts |
| 1.6 | 1.8 | src/puzzles/reverse-chess/screen-reader.test.tsx |
| 1.4 | 1.7 | src/puzzles/fillomino/grade.test.ts |
| 1.2 | 1.3 | src/puzzles/circle9/solver.test.tsx |
| 1.2 | 1.2 | src/puzzles/crossword/screen-reader.test.tsx |
| 1.2 | 1.3 | src/puzzles/reverse-chess/verify-deep.test.ts |
| 1.1 | 1.2 | src/puzzles/sudoku/solver.test.tsx |
| 1.0 | 1.1 | src/puzzles/troix/generate.test.ts |
| 1.0 | 1.1 | src/puzzles/rota/verify.test.ts |
| 0.9 | 1.1 | src/puzzles/caesar/solver.test.tsx |
| 0.9 | 1.1 | src/puzzles/crossword/solver.test.tsx |
| 0.8 | 0.9 | src/puzzles/nonogram/solver.test.tsx |
| 0.8 | 0.9 | src/puzzles/logic-grid/solver.test.tsx |
| 0.8 | 0.8 | src/puzzles/railroad/solver.test.tsx |
| 0.8 | 0.9 | src/utils/local-progress.test.ts |
| 0.7 | 0.9 | src/puzzles/norinori/solver.test.tsx |
| 0.7 | 0.9 | src/lib/data/account.test.ts |
| 0.7 | 0.9 | src/puzzles/sudoku/variants.test.ts |
| 0.7 | 0.9 | src/puzzles/reflections/generate.test.ts |
| 0.7 | 0.9 | src/lib/data/desk-drawers.test.ts |
| 0.6 | 0.8 | src/puzzles/troix/solver.test.tsx |
| 0.5 | 0.8 | src/lib/data/search-console.test.ts |
| - | 40.2 | src/puzzles/sudoku/generate-variants.property.test.ts |
| - | 15.7 | src/puzzles/norinori/generate.property.test.ts |
| - | 14.7 | src/puzzles/circle9/generate.property.test.ts |
| - | 13.6 | src/puzzles/kakuro/generate.property.test.ts |
| - | 13.1 | src/puzzles/fillomino/generate.property.test.ts |
| - | 9.3 | src/puzzles/railroad/generate.property.test.ts |
| - | 9.1 | src/puzzles/sudoku/generate-regions.property.test.ts |
| - | 5.3 | src/puzzles/star-battle/generate.property.test.ts |
| - | 4.0 | src/puzzles/reflections/generate.property.test.ts |
| - | 2.1 | src/puzzles/troix/generate.property.test.ts |

## Vitest, the 30 slowest tests before and after

| Before (s) | After (s) | Name |
|---:|---:|---|
| 51.1 | - | src/puzzles/norinori/generate.property-2.test.ts property slice 2 of 3 norinori difficulty 5, seeds 30 to 40: each unique and solved by technique alon |
| 49.8 | - | src/puzzles/sudoku/generate-variants.property-10.test.ts property slice 10 of 10 sudoku-xv difficulty 4, seeds 36 to 40: each unique and solved by tec |
| 48.2 | - | src/puzzles/sudoku/generate-variants.property-2.test.ts property slice 2 of 10 sudoku-xv difficulty 4, seeds 4 to 8: each unique and solved by techniq |
| 47.7 | - | src/puzzles/norinori/generate.property-3.test.ts property slice 3 of 3 norinori difficulty 5, seeds 10 to 20: each unique and solved by technique alon |
| 43.6 | - | src/puzzles/futoshiki/generate.test.ts futoshiki generator produces unique puzzles solvable by technique alone, at the requested difficulty (80 seeds, |
| 41.0 | - | src/puzzles/sudoku/generate-variants.property-5.test.ts property slice 5 of 10 sudoku-xv difficulty 4, seeds 16 to 20: each unique and solved by techn |
| 38.2 | - | src/puzzles/sudoku/generate-variants.property-6.test.ts property slice 6 of 10 sudoku-xv difficulty 4, seeds 20 to 24: each unique and solved by techn |
| 36.9 | - | src/puzzles/sudoku/generate-variants.property-1.test.ts property slice 1 of 10 sudoku-xv difficulty 4, seeds 0 to 4: each unique and solved by techniq |
| 34.4 | - | src/puzzles/fillomino/generate.property-2.test.ts property slice 2 of 3 fillomino difficulty 5, seeds 30 to 40: each unique and solved by technique al |
| 32.7 | - | src/puzzles/star-battle/generate.property-2.test.ts property slice 2 of 3 star battle difficulty 5, seeds 0 to 10: each unique and solved by technique |
| 31.1 | - | src/puzzles/sudoku/generate-variants.property-3.test.ts property slice 3 of 10 sudoku-xv difficulty 4, seeds 8 to 12: each unique and solved by techni |
| 29.6 | - | src/puzzles/norinori/generate.property-1.test.ts property slice 1 of 3 norinori difficulty 5, seeds 20 to 30: each unique and solved by technique alon |
| 29.4 | 5.3 | src/puzzles/sudoku/grade-variants.test.ts soundness sudoku-xv at 4 never removes the solution's digit |
| 28.5 | - | src/puzzles/sudoku/generate-variants.property-7.test.ts property slice 7 of 10 sudoku-xv difficulty 4, seeds 24 to 28: each unique and solved by techn |
| 27.8 | - | src/puzzles/sudoku/generate-variants.property-8.test.ts property slice 8 of 10 sudoku-xv difficulty 4, seeds 28 to 32: each unique and solved by techn |
| 27.1 | - | src/puzzles/fillomino/generate.property-1.test.ts property slice 1 of 3 fillomino difficulty 5, seeds 20 to 30: each unique and solved by technique al |
| 26.2 | - | src/puzzles/norinori/generate.property-2.test.ts property slice 2 of 3 norinori difficulty 5, seeds 0 to 10: each unique and solved by technique alone |
| 26.0 | - | src/puzzles/reflections/generate.property-2.test.ts property slice 2 of 5 reflections difficulty 5, seeds 12 to 14: each unique and solved by techniqu |
| 25.3 | - | src/puzzles/sudoku/generate-variants.property-4.test.ts property slice 4 of 10 sudoku-xv difficulty 4, seeds 12 to 16: each unique and solved by techn |
| 25.2 | - | src/puzzles/circle9/generate.property-1.test.ts property slice 1 of 2 circle9 difficulty 5, seeds 0 to 10: each unique and solved by technique alone |
| 24.1 | - | src/puzzles/sudoku/generate-regions.property-2.test.ts property slice 2 of 2 sudoku-jigsaw difficulty 5, seeds 30 to 40: each unique and solved by tec |
| 23.0 | - | src/puzzles/reflections/generate.property-1.test.ts property slice 1 of 5 reflections difficulty 5, seeds 30 to 32: each unique and solved by techniqu |
| 22.9 | - | src/puzzles/sudoku/generate-variants.property-10.test.ts property slice 10 of 10 sudoku-killer difficulty 5, seeds 36 to 40: each unique and solved by |
| 21.7 | - | src/puzzles/fillomino/generate.property-2.test.ts property slice 2 of 3 fillomino difficulty 5, seeds 0 to 10: each unique and solved by technique alo |
| 21.5 | - | src/puzzles/railroad/generate.property-3.test.ts property slice 3 of 4 railroad difficulty 5, seeds 20 to 30: each unique and solved by technique alon |
| 21.3 | - | src/puzzles/star-battle/generate.property-1.test.ts property slice 1 of 3 star battle difficulty 5, seeds 20 to 30: each unique and solved by techniqu |
| 20.4 | - | src/puzzles/reflections/generate.property-3.test.ts property slice 3 of 5 reflections difficulty 5, seeds 34 to 36: each unique and solved by techniqu |
| 20.2 | - | src/puzzles/circle9/generate.property-2.test.ts property slice 2 of 2 circle9 difficulty 5, seeds 10 to 20: each unique and solved by technique alone |
| 19.9 | - | src/puzzles/sudoku/generate-variants.property-3.test.ts property slice 3 of 10 sudoku-killer difficulty 5, seeds 8 to 12: each unique and solved by te |
| 19.5 | - | src/puzzles/star-battle/generate.property-2.test.ts property slice 2 of 3 star battle difficulty 5, seeds 30 to 40: each unique and solved by techniqu |
| 14.7 | 10.9 | scripts/seed-all-types.test.ts seed of the real content skips every file of every type on an unchanged re-seed |
| 5.5 | 7.2 | scripts/dev/fill-crossword.test.ts fillMini gives the same grid for the same seed and a Mini that meets the standard |
| 5.0 | 4.6 | src/puzzles/sudoku/generate-variants.test.ts sudoku-killer layouts cover every cell with cages whose sums match the solved grid |
| 4.8 | 4.4 | src/puzzles/star-battle/generate.test.ts star battle generator keeps every size and star count in range, with no region of one cell |
| 4.5 | 4.4 | src/puzzles/kakuro/generate.test.ts kakuro generator keeps every puzzle schema-valid |
| 4.0 | 4.0 | src/puzzles/sudoku/generate-variants.test.ts sudoku-killer generator is deterministic for a seed, version and difficulty |
| 3.9 | 3.8 | src/puzzles/reverse-chess/locked-cage.test.ts the locked-cage rule rejects a king that home pawns keep out of the camp it stands in |
| 3.7 | 3.5 | src/puzzles/sudoku/generate-variants.test.ts sudoku-killer layouts can leave a puzzle with no givens |
| 3.7 | 4.7 | scripts/generate-daily.test.ts generateDailies regenerates a kakuro daily from its seed |
| 2.8 | 2.9 | src/puzzles/sudoku/generate-regions.test.ts jigsaw layouts have no region that is a line, and differ from seed to seed |
| 2.3 | 2.9 | scripts/generate-daily.test.ts generateDailies regenerates a word-ladder daily from its seed |
| 1.6 | 2.9 | scripts/seed-all-types.test.ts seed of the real content crossword updates exactly the puzzle whose content changed |
| - | 27.0 | src/puzzles/sudoku/generate-variants.property.test.ts property sudoku-xv difficulty 4: 2 seeds, each unique and solved by technique alone |
| - | 15.1 | src/puzzles/norinori/generate.property.test.ts property norinori difficulty 5: 3 seeds, each unique and solved by technique alone |
| - | 13.6 | src/puzzles/circle9/generate.property.test.ts property circle9 difficulty 5: 4 seeds, each unique and solved by technique alone |
| - | 9.5 | src/puzzles/futoshiki/generate.test.ts futoshiki generator produces unique puzzles solvable by technique alone, at the requested difficulty (two seeds |
| - | 8.4 | src/puzzles/fillomino/generate.property.test.ts property fillomino difficulty 5: 4 seeds, each unique and solved by technique alone |
| - | 7.2 | src/puzzles/kakuro/generate.property.test.ts property kakuro difficulty 5: 4 seeds, each unique and solved by technique alone |
| - | 6.1 | src/puzzles/sudoku/generate-variants.property.test.ts property sudoku-killer difficulty 5: 2 seeds, each unique and solved by technique alone |
| - | 6.0 | src/puzzles/railroad/generate.property.test.ts property railroad difficulty 5: 4 seeds, each unique and solved by technique alone |
| - | 5.9 | src/puzzles/reverse-chess/deep-retro-sound.test.ts every rule accepts the true prior position at every ply of 200 real games accepts them |
| - | 5.6 | src/puzzles/kakuro/generate.property.test.ts property kakuro difficulty 4: 4 seeds, each unique and solved by technique alone |
| - | 4.4 | src/puzzles/star-battle/generate.property.test.ts property star battle difficulty 5: 3 seeds, each unique and solved by technique alone |
| - | 4.1 | src/puzzles/sudoku/generate-regions.property.test.ts property sudoku-jigsaw difficulty 5: 4 seeds, each unique and solved by technique alone |
| - | 3.4 | src/puzzles/reverse-chess/forward-moves.test.ts legalMoves agrees with chess.js on moves and position key through 12 random games |
| - | 3.1 | src/puzzles/reverse-chess/retro-board.test.ts the compact retro generator takes back the move played at every ply of the sampled games |
| - | 2.8 | src/puzzles/reverse-chess/locked-cage.test.ts the locked-cage rule can follow the real take-backs at every ply of the sampled games |
| - | 2.8 | src/puzzles/sudoku/generate-variants.property.test.ts property sudoku-killer difficulty 4: 2 seeds, each unique and solved by technique alone |
| - | 2.7 | src/puzzles/fillomino/generate.property.test.ts property fillomino difficulty 4: 4 seeds, each unique and solved by technique alone |
