# Tickets

The execution protocol is in [`INSTRUCTIONS.md`](./INSTRUCTIONS.md) and the ticket format is in [`_TEMPLATE.md`](./_TEMPLATE.md). Reports go in `reports/<id>.md`. Tickets whose status is `done` or `dropped` live in [`done/`](./done/); `pnpm ticket:archive` moves them.

The orchestrator updates the status column below: `todo` → `in-progress` → `review` → `done` (or `blocked`, or `dropped` if it will not be done). A ticket can start once everything in its **Depends on** column is `done`. **Mig** marks tickets that create migrations; serialise those (`/ludwig-orchestrate` skill). **Human** marks tickets that need the user to act.

## M0: Foundations and risk spikes

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T001](./done/T001-tooling-and-local-env.md) | Tooling, scripts, env validation and local Postgres | — | | | done |
| [T002](./done/T002-ci-pipeline.md) | GitHub Actions CI pipeline | T001 | | | done |
| [T003](./done/T003-spike-drizzle-better-auth.md) | Spike S1: Drizzle 1.0 RC + Better Auth + auth schema | T001 | ✔ | | done |
| [T004](./done/T004-core-schema.md) | Core schema: lookups, puzzles supertype, volumes, weekly, attempts, hints, settings | T003 | ✔ | | done |
| [T005](./done/T005-generic-triggers-and-integrity-harness.md) | Generic triggers and the DB-integrity test harness | T004 | ✔ | | done |
| [T006](./done/T006-spike-cache-components.md) | Spike S2: Cache Components decision | T003 | | | done |
| [T007](./done/T007-design-tokens-fonts-textures.md) | Design tokens, themes, fonts and textures | T001 | | | done |
| [T008](./done/T008-auth-pages-proxy-rate-limit.md) | Auth pages, actions, `proxy.ts`, `getCurrentUser` and rate limiting | T003, T007 | | | done |
| [T009](./done/T009-spike-vercel-neon.md) | Spike S3: Vercel + Neon deployment | T005, T008 | | | done |

## M1: Design system and puzzle framework

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T010](./done/T010-brand-components.md) | Brand components | T007 | | | done |
| [T011](./done/T011-shadcn-group-a.md) | shadcn restyle A: button, input, label, card, badge, separator, skeleton | T007 | | | done |
| [T012](./done/T012-shadcn-group-b.md) | shadcn restyle B: dialog, alert-dialog, sheet, dropdown-menu, tooltip, sonner | T011 | | | done |
| [T013](./done/T013-shadcn-group-c.md) | shadcn restyle C: tabs, toggle-group, slider, progress, form | T011 | | | done |
| [T014](./done/T014-kitchen-sink.md) | `/dev/kitchen-sink` route | T010, T012, T013 | | | done |
| [T015](./done/T015-app-shell.md) | App shell: layout, nav, footer, theme switching, landing placeholder | T008, T010, T011 | | | done |
| [T016](./done/T016-registry-and-content-pipeline.md) | Puzzle registry, type contract, content pipeline (seed + verify) | T005 | | | done |
| [T017](./done/T017-attempts-actions-data-access.md) | Attempts data access and `checkAnswer`/`saveState`/hint actions | T016, T008 | | | done |
| [T018](./done/T018-solve-page-chrome-and-routes.md) | Collection, category and solve routes, plus solve-page chrome | T015, T017 | | | done |
| [T019](./done/T019-type-anagram.md) | Puzzle type: anagram (pilot) | T018 | ✔ | | done |
| [T020](./done/T020-local-progress-merge.md) | Signed-out progress in `localStorage` and merge on sign-up | T019 | | | done |
| [T021](./done/T021-shared-cell-input-grid.md) | Shared `CellInput` grid | T018 | | | done |
| [T022](./done/T022-type-crossword-quick.md) | Puzzle type: crossword (quick style) | T019, T021 | ✔ | | done |
| [T023](./done/T023-casebook-v1.md) | Casebook v1 (stats views, progress page) | T019 | ✔ | | done |
| [T024](./done/T024-e2e-flows-1-2.md) | Playwright end-to-end flows 1 and 2 | T002, T009, T020, T022, T023 | | | done |
| [T071](./done/T071-split-solver-registry.md) | Split client solvers out of the server puzzle registry | T019 | | | done |
| [T072](./done/T072-seed-update-in-place.md) | Seed updates content in place and never touches attempt data | T016, T022 | | | done |
| [T073](./done/T073-seed-clears-omitted-meta.md) | Seed clears optional meta fields that a content file omits | T072 | | | done |
| [T075](./done/T075-flush-pending-save.md) | Flush the pending autosave on check, navigation and page hide | T030 | | | done |
| [T079](./done/T079-seed-confirm-removal.md) | Confirm before the seed removes a puzzle that has attempts | T073 | | | done |

## M2: Reverse Chess

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T025](./done/T025-reverse-chess-tables-fen.md) | Reverse Chess tables and FEN derivation | T016 | ✔ | | done |
| [T026](./done/T026-retro-move-engine.md) | Retro-move engine | T025 | | | done |
| [T027](./done/T027-retro-verifier.md) | Retro enumerator and uniqueness verifier | T026 | | | done |
| [T028](./done/T028-chess-board-component.md) | Chess board component (react-chessboard v5, cburnett, arrow, tray) | T010, T025 | | | done |
| [T029](./done/T029-reverse-chess-mode-a.md) | Mode A "The Last Move": UI and check | T026, T028, T018, T071 | | | done |
| [T030](./done/T030-reverse-chess-mode-b-notation.md) | Mode B "Unwind" plus descriptive notation | T029 | ✔ | | done |
| [T031](./done/T031-reverse-chess-hub.md) | `/reverse-chess` hub | T029 | | | done |
| [T076](./done/T076-retro-verify-pruning.md) | Prune the Mode B goal-chain search in the verifier | T030 | | | done |
| [T032](./done/T032-reverse-chess-content-e2e.md) | Reverse Chess content ×10 and end-to-end flow 3 | T027, T030, T031, T073, T076 | | | done |
| [T081](./done/T081-reverse-chess-proof-game.md) | Reverse Chess: Proof Game (unwind to the starting position) | T032, T076 | ✔ | | done |
| [T328](./done/T328-deep-retro-spike.md) | Spike: can the verifier certify deep retrograde analysis positions, and rate them? Sound elimination rules, a certificate per position, and a shelf for players who want a real challenge if the yield allows (user, 2026-12-28) | — | | | done |
| [T333](./done/T333-reverse-chess-whole-history-rules.md) | Reverse Chess: last moves proved from the whole history of the game. The verifier uses T328's rules and replays the game, and the written proof is shown once solved (user, 2026-12-31) | T328 | ✔ | | done |
| [T335](./done/T335-the-whole-story-content.md) | Reverse Chess: a short set of eight to twelve last moves that need the whole history, from four ideas, each with a written proof (user, 2026-12-31) | T333 | | | done |
| [T336](./done/T336-games-for-deep-positions-spike.md) | Spike: truly deep Reverse Chess positions. Find a legal game to a given position, starting with four published problems, compose original ones, and try a rule for cages that can never be opened (user, 2026-12-31) | T328 | | | done |
| [T343](./done/T343-one-deep-position-for-the-whole-story.md) | Reverse Chess: add T336's original deep position to The Whole Story on 18 January, once a search finds no earlier publication (user, 2026-12-31) | T335, T336 | | | done |
| [T342](./T342-more-deep-positions.md) | Reverse Chess: compose more deep positions, two days at most, aiming for four with three different ideas (user, 2026-12-31; it may fail) | T336, T343 | | | todo |

## M3: The Gear Puzzle

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T033](./done/T033-gear-tables.md) | Gear tables, driver constraint trigger, `gear_daily` | T016 | ✔ | | done |
| [T034](./done/T034-gear-engine-core.md) | Gear engine core | T033 | | | done |
| [T035](./done/T035-gear-generators.md) | Gear generator and Fix the Diagram generator | T034 | | | done |
| [T036](./done/T036-gen-gears-script.md) | `puzzles:gen-gears` script and daily diagrams | T035 | | | done |
| [T037](./done/T037-gear-board-prototype.md) | SVG gear board, prototype and parameter evaluation | T034, T018 | | | done |
| [T038](./done/T038-gear-crank.md) | Crank interaction (drag, keyboard, ±) | T037 | | | done |
| [T039](./done/T039-gear-scrubber-animation.md) | Dance scrubber, animation and sightlines | T038 | | | done |
| [T040](./done/T040-gear-accuse-check.md) | Accuse flow and server check | T039 | | | done |
| [T041](./done/T041-gear-fix-the-diagram-ui.md) | Fix the Diagram UI | T040, T035 | | | done |
| [T042](./done/T042-gear-state-table.md) | Accessible gear state table | T039 | | | done |
| [T043](./done/T043-gears-hub.md) | `/gears` hub and daily diagram | T036, T040 | | | done |
| [T044](./done/T044-gear-content-e2e-perf.md) | Gear content ×12, end-to-end flow 4, performance budget | T041, T042, T043 | | | done |
| [T078](./done/T078-daily-gears-production.md) | Keep a year of daily gear diagrams generated in production (Vercel cron) | T036 | | | done |
| [T119](./done/T119-gear-perf-guard.md) | Guard the gear performance budget in CI and cap generated diagrams to it | T044, T078 | | | done |
| [T337](./done/T337-gears-people-finish.md) | Gears people finish: play three as a stranger, find the first thing that stops a first-timer, make one change and measure it (from T285; user, 2026-12-31) | T292 | | | done |

## M4: Library breadth

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T045](./done/T045-crossword-cryptic.md) | Crossword: cryptic style and content | T022 | | | done |
| [T046](./done/T046-type-sudoku.md) | Puzzle type: sudoku (+ end-to-end flow 5, keyboard-only) | T021 | ✔ | | done |
| [T047](./done/T047-type-futoshiki.md) | Puzzle type: futoshiki | T046 | ✔ | | done |
| [T048](./done/T048-type-logic-grid.md) | Puzzle type: logic grid (+ false-statement variant) | T021 | ✔ | | done |
| [T049](./done/T049-type-word-ladder.md) | Puzzle type: word ladder and the `words` dictionary | T019 | ✔ | | done |
| [T050](./done/T050-type-acrostic.md) | Puzzle type: acrostic | T019 | ✔ | | done |
| [T051](./done/T051-type-word-search.md) | Puzzle type: word search ("The Fob-Off") | T021 | ✔ | | done |
| [T052](./done/T052-type-caesar-keyword.md) | Puzzle types: caesar and keyword (shared cipher-key panel) | T019 | ✔ | | done |
| [T053](./done/T053-type-book-cipher.md) | Puzzle type: book cipher and `book_texts` | T052 | ✔ | | done |
| [T054](./done/T054-type-pictogram-cipher.md) | Puzzle type: pictogram cipher and glyph set | T052 | ✔ | | done |
| [T055](./done/T055-type-knights-knaves.md) | Puzzle type: knights and knaves | T019 | ✔ | | done |
| [T056](./done/T056-type-odd-one-out.md) | Puzzle type: odd one out | T019 | ✔ | | done |
| [T057](./done/T057-type-napkin-maths.md) | Puzzle type: napkin maths | T019 | ✔ | | done |
| [T058](./done/T058-shared-visibility-engine.md) | Shared `visibility.ts` engine | T016 | | | done |
| [T059](./done/T059-type-sightlines.md) | Puzzle type: sightlines | T058, T021 | ✔ | | done |
| [T060](./done/T060-type-cctv-maze.md) | Puzzle type: CCTV maze | T058, T021 | ✔ | | done |
| [T061](./done/T061-type-spot-difference.md) | Puzzle type: spot the difference (seeded SVG scenes) | T018 | ✔ | | done |
| [T062](./done/T062-rota-tables-engine.md) | Rota (Reverse Chess Mode D): tables, clue kinds, engine | T016 | ✔ | | done |
| [T063](./done/T063-rota-ui-content.md) | Rota UI, hub integration and content | T062, T028, T031 | | | done |
| [T074](./done/T074-crossword-enumeration-separators.md) | Crossword enumeration separators (hyphen or word break) | T045 | ✔ | | done |
| [T080](./done/T080-crossword-separator-required.md) | Require a separator on every non-last crossword segment | T074 | ✔ | | done |
| [T082](./done/T082-gear-train-tables-engine.md) | Gear train (Gear Puzzle Mode B): tables, engine, uniqueness search | T016, T034 | ✔ | | done |
| [T083](./done/T083-gear-train-ui-content.md) | Gear train UI, gears hub integration and content | T082, T043 | | | done |
| [T064](./done/T064-this-week.md) | This Week page and the weekly schedule | T019 | | | done |
| [T132](./done/T132-drop-rota-attempt-instigator.md) | Stop naming `rota_attempts.instigator_worker_id` in the Drizzle schema | T063 | | | done |
| [T141](./done/T141-drop-rota-instigator-column.md) | Drop the `rota_attempts.instigator_worker_id` column (after T132 is in production) | T132 | ✔ | | done |
| [T133](./done/T133-reverse-chess-ply-count-trigger.md) | Enforce `reverse_chess_puzzles.ply_count` for every mode with a trigger | T081 | ✔ | | done |

## M5: Polish and launch

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T065](./done/T065-settings-page.md) | Settings page (theme, notation, reduced motion, display name) | T015, T030 | | | done |
| [T066](./done/T066-bullet-hole-transitions.md) | Bullet-hole view transitions | T018 | | | done |
| [T067](./done/T067-landing-title-sequence.md) | Title-sequence landing | T015, T028 | | | done |
| [T068](./done/T068-accessibility-audit.md) | Accessibility audit (axe and screen reader) | all M4, T112–T117, T120–T138 | | ✔ | done |
| [T069](./done/T069-performance-pass.md) | Performance pass (Lighthouse targets) | all M4, T066, T067, T113–T116, T120–T138 | | | done |
| [T070](./done/T070-production-launch.md) | Production verification on ludwigpuzzles.com (smoke, accessibility, automated screen-reader checks) | T068, T069, T143, T144, T146 | | | done |
| [T077](./done/T077-pg-sslmode.md) | Connect with an explicit `sslmode=verify-full` | — | | | done |
| [T112](./done/T112-pwa-baseline.md) | PWA baseline (manifest, icons, viewport, safe areas, install hint) | T015 | | | done |
| [T113](./done/T113-solve-mode-layout.md) | Solve mode, the full-height phone layout for the solve page | T018, T112 | | | done |
| [T114](./done/T114-puzzle-keyboard.md) | Shared on-screen `PuzzleKeyboard`, `CellGrid` keyboard mode and the device-keyboard setting | T113 | | | done |
| [T115](./done/T115-crossword-on-phones.md) | Crossword on phones (clue bar, clue sheet, keyboard) | T114 | | | done |
| [T116](./done/T116-keyboard-other-types.md) | On-screen keyboard for sudoku, futoshiki and the ciphers | T114 | | | done |
| [T117](./done/T117-touch-pass.md) | Touch pass (tap targets, chess tap-to-move, spot-difference compare, Android backspace, WebKit project) | T113 | | | done |
| [T120](./done/T120-theme-surfaces-cast-shadows.md) | Theme-aware surfaces and cast shadows, with a guard against raw tokens | — | | | done |
| [T121](./done/T121-chess-piece-outlines.md) | Chess pieces outlined in the opposite colour in both themes | T120 | | | done |
| [T122](./done/T122-solved-footer-tear.md) | Solved footer, a small, ordered, framed tear behind the stamp | T120 | | | done |
| [T123](./done/T123-simplify-bullet-route-transition.md) | Simplify the bullet-hole route transition into the Collection | T122 | | | done |
| [T124](./done/T124-states-contrast-focus.md) | Disabled, error, contrast and focus states | T120 | | | done |
| [T125](./done/T125-grid-lines-textures.md) | Single-draw grid lines, crossword numbers on phones, and textures | — | | | done |
| [T126](./done/T126-themed-not-found.md) | Themed 404 page and the root script-tag error | — | | | done |
| [T127](./done/T127-book-cipher-layout.md) | Book cipher: lines never wrap on desktop, clear continuations on phones, aligned references | T120 | | | done |
| [T128](./done/T128-page-polish.md) | Per-page polish (rota, hubs, collection, sign-in, kitchen sink) | T120 | | | done |
| [T129](./done/T129-puzzle-preview-engine.md) | Puzzle preview engine and per-puzzle thumbnails | — | | | done |
| [T130](./done/T130-collection-type-thumbnails.md) | Collection type cards show a representative preview | T129, T128 | | | done |
| [T131](./done/T131-check-shows-wrong-parts.md) | A failed check names the wrong parts, in the shared contract and the UI | T048, T100 | | | done |
| [T134](./done/T134-volume-position.md) | Order puzzles within a volume by an authored position | — | ✔ | | done |
| [T135](./done/T135-crossword-content-polish.md) | Crossword content polish (fill, repeated roots, symmetry) | T080 | | | done |
| [T136](./done/T136-generated-sudoku-futoshiki-content.md) | Generated sudoku and futoshiki at difficulties 3 and 4 | T100 | | | done |
| [T137](./done/T137-reverse-chess-mode-letters.md) | Reverse Chess mode letters: Proof Game is Mode C, the Rota is Mode D | — | | | done |
| [T138](./done/T138-v1-reveal-and-desk-scope.md) | Hide Reveal where it isn't built, and mark the Desk as post-launch | — | | | done |
| [T140](./done/T140-landing-wall-motion.md) | Landing walls come alive, a game unwinding on The Board, letters on The Grid and digits in The Mirror (nice-to-have) | T067 | | | done |
| [T142](./done/T142-solve-page-lcp.md) | Solve-page LCP on crossword and reverse chess (post-launch) | T069 | | | done |
| [T143](./done/T143-email-verification-password-reset.md) | Email verification, password reset and password change through Resend | — | ✔ | ✔ | done |
| [T144](./done/T144-about-page.md) | About page (who made this, why, and how to get in touch) | — | | ✔ | done |
| [T145](./done/T145-spot-difference-engraved-scenes.md) | Spot the difference: authored engraving scenes replace the procedural SVG | — | ✔ | | done |
| [T146](./done/T146-spot-difference-launch-scenes.md) | Spot the difference: five launch scenes from public-domain engravings | T145 | | ✔ | done |
| [T147](./done/T147-repair-preview-e2e.md) | Repair the preview end-to-end suite that main broke | — | | | done |
| [T148](./done/T148-extend-weekly-schedule.md) | Extend the weekly schedule through June 2027 with the newer puzzle types | T064 | | | done |
| [T151](./done/T151-word-search-grid-lines.md) | Even grid lines on the word-search grid | T125 | | | done |
| [T152](./done/T152-spot-difference-desktop-size-and-ink.md) | Spot the difference: bigger scenes on desktop, and paper scenes in Ink | T146 | | | done |
| [T156](./done/T156-landing-sequence-fixes.md) | Landing: LUDWIG writes in the clear, rooms exit through the right wall, piece shadows | T140 | | ✔ | done |
| [T158](./done/T158-crossword-grid-standards.md) | Crossword grid standards: a Quick shelf of blocked grids, Mini for the open grids, word audit (high priority) | T135 | ✔ | ✔ | done |
| [T159](./done/T159-vercel-hobby-limits.md) | Vercel Hobby limits: diagnose ISR writes and CDN requests, fix the causes, keep the cache design (high priority) | T118 | | ✔ | done |
| [T167](./done/T167-landing-walk-through-wall.md) | Landing: staged rooms and a continuous pan through three walls into the finale (rework of T156; **top priority, run first**) | T156 | | | done |
| [T168](./done/T168-solve-mode-on-tablets.md) | Solve mode on tablets (iPad): our keyboard and the clue bar, no system keyboard | T115, T116 | | | done |
| [T169](./done/T169-desktop-solve-layout-audit.md) | Audit the desktop solve page for every puzzle type: what fits, what scrolls, what belongs in a side panel | T152, T168 | | | done |
| [T170](./done/T170-desktop-board-and-panel-layout.md) | Desktop solve layout: board on the left, clues and controls on the right, no page scroll (built from T169's audit; not classic gears) | T169 | | | done |
| [T171](./done/T171-landing-one-room-per-shot.md) | Landing: fit the stage under the header, one room per shot, and end on the Mirror (fourth pass; tested against every requirement) | T167 | | | done |
| [T172](./done/T172-isr-writes-per-visit.md) | ISR writes per visit: longer cache life, fewer prefetches, no site-wide purge on a settings save (high priority; T159 AC6 follow-up) | T159 | | ✔ | done |
| [T173](./done/T173-solve-cls-hanging-prefetch-and-site-health-audit.md) | Fix the solve-page layout shift and the hanging type-page prefetch, then audit the whole site for runtime faults | T170, T172 | | | done |
| [T189](./done/T189-footer-shifts-when-streamed-content-arrives.md) | Stop the footer jumping when a page's streamed content arrives (landing, Desk, this week, casebook, settings, board-only solve pages) | T173 | | | done |
| [T190](./done/T190-visit-type-post-aborted-on-navigation.md) | Find out why the type page's visitType POST is aborted when the visitor moves on | T173 | | | done |
| [T191](./done/T191-book-cipher-pad-mount-layout-shift.md) | Stop the book cipher's page controls shifting when the on-screen pad mounts after hydration | T173 | | | done |
| [T192](./done/T192-acrostic-register-scroll-focus.md) | Acrostic: make the scrolling letter reachable by keyboard | — | | | done |
| [T193](./done/T193-e2e-content-helper-path-alias.md) | E2E content helper: load content files that import through the @/ alias | — | | | done |
| [T174](./done/T174-desktop-solve-panel-audit.md) | Audit the desktop solve panel after T170: scrolling, spacing, what should fold away, and classic gears | T170 | | | done |
| [T175](./done/T175-desktop-solve-panel-remediation.md) | Desktop solve panel, second pass: sections that fold instead of scrollbars, even spacing, and classic gears in the layout (built from T174's audit) | T174 | | | done |
| [T176](./done/T176-vercel-web-analytics-and-speed-insights.md) | Vercel Web Analytics and Speed Insights on production | — | | ✔ | done |
| [T177](./done/T177-campaign-links-and-funnel-events.md) | Campaign links and funnel events: which tagged link brought a visit, and what the visitor did | T176 | | ✔ | dropped |
| [T196](./done/T196-e2e-shard-time-audit.md) | Audit E2E shard time and cut the slow shard down (landing-walls first) | — | | | done |
| [T197](./done/T197-ci-merge-gate-and-apt-hang.md) | Merge only on a finished `all-checks`, and stop the apt install hanging a shard for 30 minutes | T196 | | | done |
| [T198](./done/T198-ci-test-tiers.md) | Take slow visual and animation specs out of CI and run them locally | T197 | | | done |
| [T199](./done/T199-local-traffic-archive.md) | Archive daily traffic into a local SQLite file with a launchd job (**extremely low priority**) | — | | ✔ | done |
| [T200](./done/T200-unit-shard-time.md) | Cut the unit job's time, which now sets every CI run's wall time | T198 | | | done |
| [T201](./done/T201-slow-unit-files.md) | Speed up the slowest non-property unit test files | T200 | | | done |
| [T220](./done/T220-unwind-layout-test-flake.md) | Make the Reverse Chess unwind layout test reliable under load | — | | | done |
| [T228](./done/T228-unwind-layout-test-flake-again.md) | The Reverse Chess unwind layout test still fails under gate load after T220 | — | | | done |
| [T237](./done/T237-account-menu-settings-link.md) | A Settings item in the account menu | — | | | done |
| [T240](./done/T240-desk-layout-route-handler-leak.md) | The Desk layout spec's route handler outlives its page and fails the next test | — | | | done |
| [T256](./done/T256-unwind-layout-test-flake-third.md) | The Reverse Chess unwind layout test still times out on the check POST under gate load (third pass, after T220 and T228) | — | | | done |
| [T258](./done/T258-click-listener-and-sign-in-flake.md) | The bullet-hole click listener forces a layout on every click, and the phone sign-in spec times out under load (**low priority**) | — | | | done |
| [T280](./done/T280-tests-that-fail-without-a-bug.md) | Tests that keep failing: audit the specs that failed gates and `main` in sessions fifty and fifty-one (trail playthrough first, before 20 December), then fix the app, fix the test or delete it | — | | | done |
| [T286](./done/T286-pictogram-cipher-one-reading-only.md) | Pictogram cipher: one reading only. Chalk Marks also reads "buried" for "burned" (player report); give the n glyph, and make `puzzles:verify` check every word against the dictionary for another reading | — | | | done |
| [T292](./done/T292-rules-a-first-timer-can-follow.md) | Rules a first-timer can follow: the nonogram says what its numbers mean, the gears say what the player is meant to do, and every type explains itself, well-known games included (player report) | — |  |  | done |
| [T293](./done/T293-what-an-observer-can-see.md) | Sightlines and the CCTV maze say what "seen" means, and show it: one stated rule for when a pillar blocks a cell, and the lines drawn on the board | — |  |  | done |
| [T311](./done/T311-ci-essentials-and-a-full-ci-label.md) | CI runs typecheck and lint by default, in about two minutes: every test suite runs only on a pull request labelled `full-ci`, a draft runs nothing, and the build cache stops filling the cache limit | — |  |  | done |
| [T341](./done/T341-fewer-faster-tests-that-never-flake.md) | Fewer, faster tests that never flake: delete or replace every test that fails without a bug, and cut the full gate to seven minutes (user, 2026-12-31; run it alone) | T280, T311 |  |  | done |

## M6: Radio Times set

Not on the launch path (PLAN §3 M6).

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T084](./done/T084-sudoku-region-variants.md) | Sudoku: jigsaw and rainbow region variants | T046 | ✔ | | done |
| [T085](./done/T085-type-chess-problem.md) | Puzzle type: chess problem (forward mate in N) | T025, T028, T018, T071 | ✔ | | done |
| [T086](./done/T086-type-railroad.md) | Puzzle type: railroad | T021 | ✔ | | done |
| [T087](./done/T087-type-star-battle.md) | Puzzle type: star battle | T084 | ✔ | | done |
| [T088](./done/T088-type-troix.md) | Puzzle type: Troix | T021 | ✔ | | done |
| [T089](./done/T089-type-circle9.md) | Puzzle type: Circle9 | T046 | ✔ | | done |
| [T090](./done/T090-type-word-wheel.md) | Puzzle type: word wheel | T049 | ✔ | | done |
| [T091](./done/T091-type-detective-scene.md) | Puzzle type: detective scene (engine, hit-test and solver) | T061 | ✔ | | done |
| [T092](./done/T092-detective-scene-content.md) | Detective scene: artwork and launch content | T091 | | ✔ | done |
| [T093](./done/T093-sudoku-killer-xv.md) | Sudoku: killer and XV constraint variants | T084 | ✔ | | done |
| [T094](./done/T094-type-nonogram.md) | Puzzle type: nonogram (Ludwig picture reveals) | T021 | ✔ | | done |
| [T095](./done/T095-type-kakuro.md) | Puzzle type: kakuro | T021 | ✔ | | done |
| [T096](./done/T096-type-fillomino.md) | Puzzle type: fillomino | T021 | ✔ | | done |
| [T097](./done/T097-type-norinori.md) | Puzzle type: norinori | T084 | ✔ | | done |
| [T098](./done/T098-type-reflections.md) | Puzzle type: reflections (mirrors and beams) | T021 | ✔ | | done |
| [T099](./done/T099-research-generators-krazydad.md) | Research: puzzle generation and grading, KrazyDad's blog against our pipeline | — | | | done |
| [T100](./done/T100-deterministic-generators.md) | Deterministic generator pipeline, plus sudoku and futoshiki generators | T099, T046, T047 | | | done |
| [T101](./done/T101-troix-generator.md) | Troix generator | T100, T088 | | | done |
| [T102](./done/T102-star-battle-generator.md) | Star battle generator | T100, T087 | | | done |
| [T103](./done/T103-kakuro-generator.md) | Kakuro generator | T100, T095 | | | done |
| [T104](./done/T104-fillomino-generator.md) | Fillomino generator | T100, T096 | | | done |
| [T105](./done/T105-norinori-generator.md) | Norinori generator | T100, T097 | | | done |
| [T106](./done/T106-railroad-generator.md) | Railroad generator | T100, T086 | | | done |
| [T107](./done/T107-reflections-generator.md) | Reflections generator | T100, T098 | | | done |
| [T108](./done/T108-jigsaw-rainbow-generators.md) | Jigsaw and rainbow sudoku generators | T100, T084 | | | done |
| [T109](./done/T109-killer-xv-generators.md) | Killer and XV sudoku generators | T100, T093 | | | done |
| [T110](./done/T110-circle9-generator.md) | Circle9 generator | T100, T089 | | | done |
| [T111](./done/T111-daily-grid-puzzles.md) | Daily seeded grid puzzles | T100 | ✔ | | done |
| [T149](./done/T149-more-daily-types.md) | Generate daily puzzles for more grid types | T111 | | | done |
| [T150](./done/T150-retune-handwritten-difficulty.md) | Make hand-written puzzles agree with the difficulty grader | T100 | | | done |
| [T155](./done/T155-retire-daily-crons.md) | Retire the daily crons: top up dailies in the build, release by date | T149, T139 | | | done |
| [T321](./done/T321-region-lines-show-through-shading.md) | Norinori: the region lines stay visible when squares are shaded, so a player can see which groups are done (player report) | — |  |  | done |
| [T323](./done/T323-word-wheel-typing-on-a-phone.md) | Word wheel: a player on a phone can enter a word, by the tiles and by the phone's keyboard (user report) | — |  |  | done |
| [T327](./done/T327-word-wheel-on-one-phone-screen.md) | Word wheel on one phone screen: our own on-screen keyboard and a layout like the crossword's, so the whole wheel stays in view while typing (user, 2026-12-25) | T323 |  |  | done |

## M7: Offline PWA (native deferred)

After launch (PLAN §3 M7). Native apps are not ticketed; the open options are in [`docs/research/native-app.md`](../research/native-app.md).

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T118](./done/T118-service-worker-offline.md) | Service worker and offline fallback (Serwist) | T112, T070 | | | done |
| [T139](./done/T139-daily-gear-tooth-variety.md) | Widen the tooth sizes used by daily gear diagrams | T119, T070 | | | done |
| [T308](./done/T308-an-install-offer-people-can-find.md) | An install offer people can find: an Install button wherever the browser allows one, steps where it does not, and a place for it outside the phone menu | — |  |  | done |
| [T309](./done/T309-count-the-installed-app.md) | Count the installed app: offers, installs, launches, and what is played from the home screen rather than a browser tab, in `/admin` | T308 | ✔ | ✔ | done |
| [T310](./done/T310-play-without-a-connection.md) | Play without a connection: puzzles you have opened, and this week's set, kept on the device and solvable offline, checked when the connection returns | — |  |  | done |
| [T320](./done/T320-first-letters-lost-on-a-solve-page.md) | The first letters typed on a solve page are kept: nothing swaps the board under a player who has started (**live bug, high priority**) | T310 |  |  | done |

## M8: Post-launch (the Desk and favourites)

User feedback after launch testing (2026-11-07). The signed-in Desk was cut from v1 on 2026-10-07 (T138) and is ticketed here. Order: T153, then T154 and T160 in parallel, then T161, T157 and T162. **T158 and T159 (M5) are high priority and come first.**

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T153](./done/T153-desk-signed-in-home.md) | The Desk: a signed-in home page that picks up where you left off | T023, T067 | ✔ | | done |
| [T154](./done/T154-favourite-types-and-new-markers.md) | Favourite puzzle types, and New markers on recently added puzzles | T153 | ✔ | | done |
| [T160](./done/T160-desk-charts.md) | Desk charts: a stats dashboard in the house style, built with D3 | T153 | ✔ | | done |
| [T161](./done/T161-recommendations.md) | Recommended for you: a simple recommendation shelf on the Desk | T154, T160 | ✔ | | done |
| [T162](./done/T162-three-js-set-pieces.md) | Brand set pieces in three.js: a spike, then one piece on the Desk | T160, T156 | | | done |
| [T163](./done/T163-gate-runs-affected-e2e.md) | Run the affected end-to-end specs in the ticket gate, and archive done tickets | — | | | done |
| [T157](./done/T157-favourite-type-digest-email.md) | Email players when a favourite type gets a new puzzle, and when a streak is about to break | T154, T155 | ✔ | ✔ | done |

## M8: Narrative pass

User feedback after launch testing (2026-11-07): the Rota "is adding names to people but there's absolutely no narrative to it". Research and design in [`docs/research/narrative.md`](../research/narrative.md). Order: T164 first, then T165 and T166 in parallel.

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T164](./done/T164-rota-the-case.md) | Rota: the case. Victim, incident sheet, voiced clues, the accusation and the summing-up | T063, T141 | ✔ | | done |
| [T165](./done/T165-logic-grid-witness-voice.md) | Logic grid: witness voice. A brief, a speaker per clue, and "Name the liar" | T048, T131 | ✔ | | done |
| [T166](./done/T166-briefs-sightlines-cctv.md) | One-line briefs for sightlines and the CCTV maze, and named witnesses in sightlines | T059, T060 | ✔ | | done |

## M9: The Snowed-In Case (Christmas trail)

A seven-step trail for the Christmas special, decided on 2026-11-30 (PLAN §3 M9). **T187 comes first:** it builds the teaser and creates the air-date constant, the route and the engraving. The teaser is public on production from 5 December (a date in the config) and visible on previews at once. Critical path for the private preview, which the user wants to send from 2 December: T187, T178, T179, T180, T181. T188 (the reminder sign-up) must merge before 5 December and does not block the preview. T182 can run alongside T179, after T188 (both have migrations); T183 and T184 run in parallel once T179 is done. Step 1 releases six days before the air date (20 December).

**Air date: 26 December 2026, 9pm, BBC One** (confirmed by the user on 2026-12-02 from the listing; `AIR_DATE` in `src/config/trail.ts`, step 1 opens 20 December). Changing it is one constant; the runbook is in `docs/research/snowed-in-case.md`.

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T178](./done/T178-snowed-in-case-design.md) | The Snowed-In Case: complete the plot into the design document | T187 | | | done |
| [T179](./done/T179-trail-schedule-and-landing.md) | Trail plumbing: the air-date anchor, the volume, the `/snowed-in` landing and the soft lock | T178, T187 | | | done |
| [T180](./done/T180-trail-steps-1-2.md) | Trail content: step 1 (the guest register) and step 2 (the note under the door) | T178, T179 | | | done |
| [T181](./done/T181-trail-private-preview.md) | Private preview of the trail: landing plus steps 1 and 2 | T180 | | | done |
| [T182](./done/T182-type-accusation.md) | Puzzle type: accusation (who, how and when, settled by the facts collected) | T178 | ✔ | | done |
| [T183](./done/T183-trail-steps-3-4.md) | Trail content: step 3 (spot the difference) and step 4 (gear train) | T178, T179, T187 | | | done |
| [T184](./done/T184-trail-steps-5-6.md) | Trail content: step 5 (reverse chess) and step 6 (the staff rota) | T178, T179 | | | done |
| [T185](./done/T185-trail-accusation-and-case-file.md) | Trail finale: the accusation content, the case file and the finished trail | T179, T180, T182, T183, T184 | ✔ | | done |
| [T186](./done/T186-trail-launch.md) | Trail launch: live cards, end-to-end spec, air-date runbook and traffic baseline | T185, T188, T195 | | | done |
| [T187](./done/T187-trail-teaser.md) | Trail teaser: a public `/snowed-in` page with the premise, the suspects and the Room 12 engraving | — | | | done |
| [T188](./done/T188-trail-reminder-signup.md) | Trail reminder: leave an email address, confirm it, one email when the first clue opens | T187 | ✔ | | done |
| [T194](./done/T194-trail-theme-pass.md) | Trail theme pass: every word a trail player sees fits the snowed-in hotel and the plot (rota site wording first) | T182, T183, T184 | | | done |
| [T195](./done/T195-epilogue-on-revisit.md) | Show a solved puzzle's epilogue again on revisit (accusation summing-up first) | T185 | | | done |
| [T241](./done/T241-next-step-link-first-press.md) | The link to the next trail step does nothing on its first press | — | | | done |
| [T242](./done/T242-snowed-in-case-file-page.md) | The `/snowed-in` page becomes a Christmas case file you open and rummage through (three-viewport art review) | — | | | done |
| [T244](./done/T244-case-file-fixes.md) | Case file fixes: the cord unties like a real bow, a held card's pin is not cut off, and a step's back link returns to the case file (art review) | — | | | done |
| [T303](./done/T303-rename-the-engraved-room-12.md) | The engraved "Room 12" gets its own name, so only the 3D room is Room 12 (slug renamed in place) | — | ✔ |  | done |
| [T304](./done/T304-trail-landing-starts-the-case.md) | The trail's landing starts the case: on a phone the first screen says what this is and offers the first clue, and the cookie notice covers neither (**urgent: merge by 24 December**) | — |  |  | done |
| [T312](./done/T312-trail-button-plays-the-next-clue.md) | The trail's button plays the next clue: "Play the third clue" goes straight to the puzzle, and nothing on `/snowed-in` repeats "Go to the steps" | — |  |  | done |
| [T313](./done/T313-the-trail-opens-at-midnight.md) | The trail opens at midnight: `/snowed-in` shows a new clue from 00:00 London on its day, not up to an hour or more later (**merge before midnight on 23 December**) | T312 |  |  | done |

## M10: Quick play

User request (2026-12-02): choosing from the library is too much thinking for a visitor who only wants to start; give them one button for any puzzle and shortcuts for the popular kinds. Research and design in [`docs/research/quick-play.md`](../research/quick-play.md) (PLAN §3 M10). Order: T202 first, then T203 and T204 in parallel.

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T202](./done/T202-quick-play-picker-and-route.md) | Quick play: the picker, the `pickPuzzle` action and the `/play` route | — | | | done |
| [T203](./done/T203-quick-play-entry-points.md) | Quick play entry points: a Play button in the header, kinds on the Collection, type pages, the Desk and home-screen shortcuts | T202 | | | done |
| [T204](./done/T204-solved-footer-play-another.md) | Solved footer: "Another crossword", one press from a solve to the next puzzle of the kind | T202 | | | done |
| [T223](./done/T223-back-to-launch-and-midnight-dailies.md) | The solve page's back link returns to where the puzzle was opened, and new dailies reach their shelf at midnight | — | | | done |
| [T279](./done/T279-play-again-hangs-on-the-second-press.md) | Play again hangs on the walker: the second visit to `/play/<kind>` in one sitting never picks a puzzle, and an installed app cannot refresh out of it (**high priority**; reproduced) | — | | | done |

## M11: Dailies for the popular types

User request (2026-12-02): a daily for the popular types, with a year of puzzles ready and hidden until their dates. Background in [`docs/research/quick-play.md`](../research/quick-play.md) §8 (PLAN §3 M11). Order: T205 first (migration). T210, T211 and T212 need nothing and can start at once. T206, T208 and T209 follow T205. T207 may start: the user approved T206's 30 crosswords on 2026-12-03.

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T205](./done/T205-authored-dailies-plumbing.md) | Authored dailies: a content file can be the daily of a date, hidden until that day | — | ✔ | | done |
| [T206](./done/T206-mini-crossword-pipeline.md) | Daily Mini crossword: the authoring pipeline and the first 30, for the user to judge | T205 | | ✔ | done |
| [T207](./done/T207-mini-crossword-year.md) | Daily Mini crossword: the rest of the year (335 more), in reviewed batches | T206 | | ✔ | done |
| [T208](./done/T208-daily-anagrams.md) | Daily anagram: a year of dated anagrams | T205 | | ✔ | done |
| [T209](./done/T209-daily-chess-problems.md) | Daily chess problem: a year of mates from the Lichess puzzle database | T205 | | | done |
| [T210](./done/T210-word-ladder-generator-daily.md) | Word ladder generator, and a generated daily word ladder | — | | | done |
| [T211](./done/T211-gear-train-generator-daily.md) | Classic gear train generator, and a generated daily gear train | — | | | done |
| [T212](./done/T212-reverse-chess-generation-spike.md) | Spike: can Reverse Chess positions be generated in volume? | — | | | done |
| [T216](./done/T216-reverse-chess-curated-from-games.md) | Reverse Chess: a curated Mode A set from filtered Lichess games (about 40, no daily) | T212 | | | done |
| [T221](./done/T221-seed-skip-unchanged-content.md) | Seed skips content files that have not changed since the last seed | — | | | done |
| [T224](./done/T224-seed-skip-all-types.md) | Seed skips unchanged files for every puzzle type | T221 | | | done |
| [T300](./done/T300-daily-ciphers.md) | A daily cipher: a short coded line every day for a year, on a weekly rotation of Caesar, keyword and pictogram | — |  |  | done |
| [T319](./done/T319-new-dailies-listed-from-midnight.md) | New dailies are listed from midnight: `/puzzles`, the type pages and `/gears` show the day's list to the first visitor after 00:00 London | T313 |  |  | done |

## M12: Desk restyle

User request (2026-12-02): the blue puzzle cards and the three.js Desk hero both let the page down. Cards become paper with the puzzle's preview; the hero becomes a working desk whose piles of paper are the puzzle cards, picked up and sifted (PLAN §3 M12). After T214 the user asked (2026-12-02) for a real mid-century desk seen head-on, a drawing board on phones, and drawers with hidden and locked puzzles. Order: T213 and T217 in parallel, then T215, then T218 and T219. **Three.js tickets (T215, T217, T218, T219) are built by an Opus implementer and get a brutal art-director review.** User notes on the Desk (2026-12-03) gave T229 to T235: T229 (a bug), T230 and T234 are independent and can start at once; T233 is time-critical (step 1 of the trail is out on 20 December); T231 follows T230, then T232; T235 follows T234. T231 to T233, T235, T236 and T245 are three.js tickets under the same rule. T236 comes last of all, then T245 and T246 (the type, the room, and the swap into step 3). Ids T247 (T232's build ticket) and T248 to T250 (T235's) are reserved, so the two spikes cannot pick the same one.

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T213](./done/T213-paper-cards-with-previews.md) | Puzzle cards: paper with the puzzle's preview, and the blue book cover retired | — | | | done |
| [T214](./done/T214-working-desk-spike.md) | Spike: a working Desk scene (previews on sheets, picking up and sifting a pile, props modelled properly) | — | | | done |
| [T215](./done/T215-working-desk-build.md) | The working Desk: the hero becomes the way into your puzzles | T213, T214, T217 | | | done |
| [T217](./done/T217-desk-and-camera-spike.md) | Spike: the mid-century desk, the frontal camera, wood textures and the phone drawing board | T214 | | | done |
| [T218](./done/T218-phone-drawing-board.md) | The Desk on phones: a drawing board of puzzle slide cards | T215, T217 | | | done |
| [T219](./done/T219-desk-drawers-and-unlocks.md) | Desk drawers: case files, hidden puzzles and locked drawers that open with progress | T215 | ✔ | | done |
| [T222](./done/T222-desk-firefox-cards-and-visual-specs.md) | Desk fixes: Firefox, smaller held sheets, walnut on Ink, scene specs out of CI, and "Another <type> puzzle" | T215 | | | done |
| [T225](./done/T225-sheet-preview-fonts.md) | Puzzle previews drawn on the Desk's sheets embed their fonts | — | | | done |
| [T226](./done/T226-desk-webgl-context-loss.md) | The 3D Desk survives a lost WebGL context, and stops losing it in the user's Firefox | T222 | | ✔ | done |
| [T227](./done/T227-desk-nameplate-key-and-fit.md) | Desk polish: the name on a nameplate, a real key in the lock, no Locked tag, and the scene fits under the header | T226 | | | done |
| [T229](./done/T229-desk-case-file-open-until-solved.md) | A case file stays open until its puzzles are solved: the report unfolds as you crack it, and CLOSED comes last | — | ✔ | | done |
| [T230](./done/T230-desk-heading-selectable-text.md) | The Desk's heading is real text over the scene: selectable and copyable | — | | | done |
| [T231](./done/T231-easel-in-portrait-and-fit.md) | The easel shows wherever the screen is taller than wide, with no banner, a nameplate under the board, and the whole scene on one screen | T230 | | | done |
| [T232](./done/T232-easel-drawers-spike.md) | Spike: the drawers, hidden puzzles, case files and props on the easel | T231 | | | done |
| [T247](./done/T247-easel-plan-chest.md) | The easel's plan chest: the desk's six drawers, the note under the pad and the case files on portrait screens (plan chest confirmed by the user 2026-12-04; three.js) | T232 | | | done |
| [T233](./done/T233-christmas-desk-spike.md) | Spike: the Snowed-In Case on the Desk, and a Christmas dressing in season (**report fast: dressing up before 20 December**) | — | | | done |
| [T234](./done/T234-desk-stats-to-casebook.md) | Move the stats and charts from the Desk to the Casebook | — | | | done |
| [T235](./done/T235-casebook-3d-spike.md) | Spike: the Casebook in three.js, picked up off the Desk and opened, its pages the Casebook's sections | T234 | | | done |
| [T248](./done/T248-casebook-3d-sign-off.md) | Sign-off: the user confirms the Casebook's hand-off and page method on T235's preview | T235 | | ✔ | done |
| [T249](./done/T249-casebook-as-a-book.md) | The Casebook as a book: `/casebook` is the Desk's own scene with the book open in hand (one layout, one canvas), its pages the Casebook's sections, turned by pointer, touch and keyboard, and the Firefox blank-page bug fixed (three.js, art review) | T248 | | | done |
| [T250](./done/T250-casebook-pick-up-hand-off.md) | Picking up the Casebook: the book on the Desk and beside the easel's plan chest lifts and opens in the same canvas as the URL becomes `/casebook`, and back sets it down (three.js, art review) | T249, T247 | | | done |
| [T236](./done/T236-spot-difference-3d-room-12.md) | A new type, spot the difference in 3D: the type, its checker, its proof and its solver, on a plain test room (**last: only once everything else here is done; never holds up the trail**; three.js; stack with T245) | T229–T235 | ✔ | | done |
| [T245](./done/T245-room-12-in-3d.md) | Room 12 in 3D: a whole modelled room, the seven differences of step 3 and a note of evidence on each (three.js, art review in five gates) | T236 | | | done |
| [T246](./done/T246-room-12-3d-as-step-3.md) | The 3D Room 12 takes the engraving's place as step 3, if merged before 22 December (**dropped if it misses that**) | T245 | | ✔ | done |
| [T257](./done/T257-room-12-window-reads-from-the-opening.md) | Room 12 in 3D: the window reads from the opening view, its frost and snow plain, and faces the player after the fly (three.js, art review) | T245 | | | done |
| [T259](./done/T259-scene-difference-controls-hint.md) | 3D spot the difference shows how its controls work, with on-screen buttons and keys for every camera move, and the teaser's Exhibit A becomes the 3D room (aim before 22 December; art review) | — | | | done |
| [T329](./done/T329-generated-3d-rooms-spike.md) | Spike: generated 3D rooms for spot the difference, from a kit of furniture lifted from Room 12, three room types and a seeded generator that the unchanged proof judges; three rooms through the art review, then a recommendation (user, 2026-12-28; three.js, art review) | — | | | done |
| [T332](./done/T332-the-desks-this-week-pile.md) | The Desk's This week pile holds the week's releases (the pair, new puzzles, unsolved dailies from earlier in the week), not only the pair; Today stays its own pile (user, 2026-12-31) | — | | | done |
| [T334](./done/T334-a-shelf-of-generated-rooms.md) | A shelf of generated 3D rooms: eight curated rooms for spot the difference from the T329 generator, a dining room among them, released a week apart, with the plan in the payload | T329 | | | done |
| [T238](./done/T238-desk-christmas-dressing.md) | Christmas on the Desk: holly by the nameplate and crossword-wrapped parcels, 1 December to 6 January (**merge by 10 December**; three.js) | T233 | | | done |
| [T239](./done/T239-desk-snowed-in-case-file.md) | The Snowed-In Case on the Desk: the case's own file, tied with red cord, its boxes ticked as steps are solved (**merge by 15 December**; three.js) | T233, T242 | | | done |
| [T260](./done/T260-room-12-one-screen-layout.md) | 3D spot the difference fits on one screen: one feedback line, Check and Reset by the title, pads under the left pane, folded notes, two-finger orbit on touch (**merge before 22 December**; art review) | — | | ✔ | done |
| [T263](./done/T263-room-12-door-under-the-rail.md) | Room 12 in 3D: the door and its frame sit just under the wall's walnut band (**merge before 22 December**; three.js, art review) | — | | | done |
| [T271](./done/T271-casebook-overflow-and-flat-view.md) | Casebook pages that never spill, and a flat view of the Desk and the Casebook for players who'd rather not have the 3D scene, without turning motion off (three.js, art review) | — | ✔ | | done |
| [T282](./done/T282-plain-casebook-is-a-normal-page.md) | The plain Casebook is a normal page: tiles, charts, categories and recent solves in one considered layout, not the book's pages in a grid (art review) | — | | | done |
| [T283](./done/T283-plain-desk-drawers-worth-opening.md) | The plain Desk's drawers look like drawers: a drawn chest you can see, open and find things in, not a list of text links (art review) | — | | | done |
| [T284](./done/T284-no-list-before-the-3d-scene.md) | No list before the scene: the Desk and the Casebook never show their 2D fallback for seconds while the 3D loads, and the 3D arrives sooner (three.js, art review) | — | | | done |
| [T287](./done/T287-pictogram-cards-blank-in-3d.md) | Pictogram cipher cards are blank in 3D: Chalk Marks shows only its title on the Desk, and a test proves every type's preview reaches the 3D card (three.js) | — | | | done |
| [T288](./done/T288-easel-arrows-jump-on-press.md) | The easel's Previous and Next board arrows jump towards the middle of the screen on press: reproduce frame by frame, then fix (second report; three.js) | — | | | done |
| [T289](./done/T289-view-switch-beside-the-title.md) | The view switch sits on the title's line, in the same place in both views, and titles are left-aligned in both (art review) | — | | | done |
| [T290](./done/T290-plain-view-on-weak-devices.md) | Plain view by default on devices that can't draw the 3D scene well, and a warning before choosing 3D on one (art review for the warning) | T289 | ✔ | | done |
| [T291](./done/T291-ruthless-3d-optimisation.md) | A ruthless optimisation of the 3D Desk and Casebook: much faster to first frame and every frame, no loss of detail (three.js, **perf review** and art review) | T287–T290 | | | done |
| [T296](./done/T296-collection-cards-fit-a-phone.md) | Collection cards fit a phone: the New, Complete and count badges never push `/puzzles` wider than the screen | — |  |  | done |
| [T298](./done/T298-picture-previews-reach-every-card.md) | Picture previews reach every card: spot the difference is still blank on the 3D Desk's sheets, and has no art on its share card (T287 did not fix it; three.js) | — |  |  | done |
| [T299](./done/T299-cards-for-the-3d-room-and-the-detective-scene.md) | Cards worth opening for the 3D room and the detective scene: the room's own render in black and white with its red kept, and a detective card drawn from the real scene (art review) | T298 |  |  | done |
| [T301](./done/T301-new-year-case-file-design.md) | Design: a new-year case file in a jammed drawer. The plot, its puzzles, and how the drawer comes free (design and plan; three.js to follow) | — |  | ✔ | done |
| [T314](./done/T314-jammed-drawer-mechanism.md) | A jammed drawer: the fastening column, the jam and release rules, and the words for it (**stacked behind T309 and T306**) | T301 | ✔ |  | done |
| [T315](./done/T315-the-missing-moon-content.md) | The Missing Moon: five puzzles and the case file, held until a date is set | T314 |  |  | done |
| [T316](./done/T316-jammed-drawer-plain-view.md) | The jammed drawer in the plain view and the link lists (art review) | T315 |  |  | done |
| [T317](./done/T317-jammed-drawer-in-3d.md) | The jammed drawer in 3D, on the desk and the plan chest (three.js, Opus implementer, art review) | T315 |  |  | done |
| [T318](./T318-the-missing-moon-ending-and-date.md) | The Missing Moon: the closing paragraphs and the date (**the user runs this, the evening before release**) | T316, T317 |  | ✔ | todo |
| [T302](./done/T302-board-count-off-the-easel.md) | The "Board 1 of 2" label never covers the easel: try the positions on real phone sizes and keep the one that fits | — |  |  | done |

## M13: Visibility

User request (2026-12-09): help more people find the site, and count what each effort brings on the free plan (PLAN §3 M13). Web Analytics on Hobby counts paths, not UTM tags, flags or custom events, so tagged links are distinct `/go/<tag>` paths (T252). T251 and T252 need nothing and can start at once. **T253 is time-critical:** merged and dry-run before 19 December, since step 1 of the trail opens on 20 December. T254 follows T251 and T252.

| ID | Title | Depends on | Mig | Human | Status |
|---|---|---|---|---|---|
| [T251](./done/T251-search-basics.md) | Search basics: every public puzzle in the sitemap, a robots file, descriptions that say what the page is, link previews everywhere, and Search Console | — | | ✔ | done |
| [T252](./done/T252-share-result-and-tagged-links.md) | Share your result: a spoiler-free share on every solve, and tagged `/go/<tag>` links that Web Analytics can count on the free plan | — | | | done |
| [T253](./done/T253-trail-launch-posts.md) | Trail launch posts: the site's Bluesky account posts each clue as it opens and on the night of the special (**merge by 19 December**) | T251, T252 | | ✔ | done |
| [T254](./done/T254-how-its-made.md) | How it's made: a public write-up of how every puzzle is proved to have one solution | T251, T252 | | ✔ | done |
| [T255](./done/T255-own-analytics-with-consent.md) | Our own analytics in Postgres: anonymous play events for everyone, and with consent from a cookie banner, a visitor cookie that ties a visit's tag to what that visitor played | — | ✔ | ✔ | done |
| [T261](./done/T261-previews-never-email-real-people.md) | Previews and local runs never email real people: a send guard outside production, a Production-only Resend key, crons off on previews (**high priority**) | — | | ✔ | done |
| [T262](./done/T262-admin-analytics-dashboard.md) | Admin dashboard: a private `/admin` page that charts T255's analytics, open only to accounts in an `admins` table | T255 | ✔ | ✔ | done |
| [T264](./done/T264-analytics-archive-and-full-dashboard.md) | Owner dashboard, second pass: Web Analytics history kept in Neon, longer ranges, and per-account and per-puzzle views | — | ✔ | ✔ | done |
| [T265](./done/T265-share-cards-everywhere.md) | Share cards that actually appear: let link-preview crawlers through, a homepage card, and a deterministic card for every puzzle (art review) | — | | ✔ | done |
| [T266](./done/T266-account-deletion-and-data-rights.md) | Your data, your call: delete your account, download your data, and a privacy notice that covers UK GDPR in full | — | ✔ | ✔ | done |
| [T267](./done/T267-search-console-in-the-dashboard.md) | Search Console in the owner dashboard: daily search performance, sitemap status and index coverage kept in Neon | — | ✔ | ✔ | done |
| [T268](./done/T268-daily-digest-from-play-history.md) | The daily digest: today's dailies and picks from your play history, every morning to everyone who opts in | — | ✔ | | done |
| [T269](./done/T269-cron-run-history-and-error-tracking.md) | Know what the jobs did: a history of every cron run in Neon, shown in /admin, and Sentry for errors | — | ✔ | ✔ | done |
| [T270](./done/T270-player-feedback.md) | Player feedback, only when they want to give it: report a problem with a puzzle, rate one once solved, or tell us about a type or the site | — | ✔ | | done |
| [T272](./done/T272-search-snippets-that-say-play.md) | Search snippets that say what the page is: puzzle titles and descriptions that read as something to play, Christmas in the trail's title, and auth pages out of the index | — | | | done |
| [T273](./done/T273-print-a-puzzle.md) | Print a puzzle: a Print action on every type that can be solved on paper, one clean A4 page with the site's address on it | — | | | done |
| [T274](./done/T274-the-weekly-print-pack.md) | The weekly print pack: a `/print` page that prints this week's puzzles in one go, one per page | T273 | | | done |
| [T275](./done/T275-share-the-closed-case.md) | Share the closed case: a spoiler-free Share on the finished Snowed-In case file, with its own tagged link (**merge before the last step opens**) | — | | | done |
| [T276](./done/T276-a-share-people-use.md) | A share people use: the solved footer shows the result that will be shared, Share is the main action there, and the dashboard shows shares per solve | — | | | done |
| [T277](./done/T277-admin-page-funnel.md) | One funnel per page in the owner dashboard: search impressions and clicks, page views, starts and solves side by side for every path | — | | | done |
| [T278](./done/T278-consented-visitor-journeys.md) | Journeys for visitors who accepted the cookie: where they came from, the pages they moved through and what they played, in one write per visit | — | ✔ | ✔ | done |
| [T281](./done/T281-sentry-first-reports.md) | Sentry's first reports: find out what "Connection closed." on `/admin` was, and keep navigation noise out of the owner's inbox | — | | | done |
| [T285](./done/T285-what-the-numbers-say-next.md) | What the numbers say to do next: a review of search, traffic, play and feedback data after the trail, ending in a ranked plan and its tickets (spike; findings stay in `.private/`) | T325 | | ✔ | done |
| [T294](./done/T294-traffic-chart-ends-at-the-last-stored-day.md) | The traffic chart ends at the last stored day: no false drop to zero for today | — |  |  | done |
| [T295](./done/T295-shared-links-show-the-puzzles-card.md) | A shared link shows the puzzle's own card: `/go/<tag>` links carry the card of the page they lead to (art review) | — |  |  | done |
| [T297](./done/T297-this-week-shows-the-weeks-releases.md) | This Week shows everything that came out this week: the pair, the dailies, new puzzles in the Collection, the trail and the print pack | — |  |  | done |
| [T305](./done/T305-search-answers-what-people-ask.md) | Search answers what people ask: a page for "what is a Ludwig puzzle", a trail snippet that gets the click, and puzzle pages that say they are puzzles | — |  |  | done |
| [T306](./done/T306-a-reason-to-come-back.md) | A reason to come back: tomorrow's daily for players without an account, the email opt-in on the sign-up form, and a few well-placed prompts to sign up before progress is lost | — | ✔ | ✔ | done |
| [T307](./done/T307-sentrys-second-week.md) | Sentry's second week: a dropped database connection that crashes the server, a card with no sheet on the landing's board, and a removeChild on a gears daily | — |  |  | done |
| [T322](./done/T322-ask-consent-again-for-installs.md) | Ask for cookie consent again, so that installs can be compared by visitor: a new banner sentence, the visitor ID on install events, and the comparison in `/admin` (user, 2026-12-23) | T309 |  |  | done |
| [T324](./done/T324-link-the-bluesky-account.md) | Link the site's Bluesky account: a footer and About link, and the account named in the site's metadata | — |  |  | done |
| [T325](./done/T325-check-every-figure-in-admin.md) | Check every figure in `/admin` against the raw rows: find why a puzzle can show more solves than starts, fix what is wrong, and say on the page what each figure counts (user, 2026-12-25; findings stay in `.private/`) | — |  |  | done |
| [T326](./done/T326-sentrys-third-week.md) | Sentry's third week: a Search Console import that fails the whole job when Google answers a few URL inspections with 500, and the removeChild report to close | — |  |  | done |
| [T330](./done/T330-when-the-database-is-down.md) | When the database is down: pages that need no data keep working, the rest apologise and say we will be back, no progress is lost, and Sentry reports one issue (user, 2026-12-30; **high priority**) | — |  |  | done |
| [T331](./T331-let-the-database-sleep.md) | Let the database sleep: find what keeps Neon's compute awake, and cut it until a month fits the Free allowance (user, 2026-12-30; measure a January week first, it may already fit) | — |  |  | in-progress |
| [T338](./done/T338-another-puzzle-after-a-clue.md) | After a trail clue, offer another puzzle when no next clue is open, and check that The Missing Moon's puzzles lead on (from T285; user, 2026-12-31; low priority) | T204 | | | done |
| [T339](./done/T339-figures-about-players.md) | Figures about players: a switch that leaves the owner's browser out of the counts, and `/admin/traffic` without a country that looks automated (from T285; user, 2026-12-31) | T325 | | | done |
| [T340](./T340-ask-google-to-index-the-main-pages.md) | Search Console: ask Google to index the main pages, a batch a day, then check two weeks later (**the user does this by hand; remind them of the next step each session**) | T285 | | ✔ | in-progress |
