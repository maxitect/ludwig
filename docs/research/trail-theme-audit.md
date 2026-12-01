# Trail theme audit (T194)

Every string a player meets on the six clue steps and `/snowed-in`, read on desktop (1280px) and phone (390px), in Paper and Ink, signed out, at the start, after a wrong Check and after solving. The review walked each step again (failed, then solved) and read the page text, the aria labels and the live announcements at each point. Source is **solver** (shared code, same wording on the library) or **content** (`content/<type>/<slug>.ts`) or **config** (`src/config/trail.ts`). Verdicts: **fits**, or **fixed** (changed in this ticket). Screenshots are in `.verification/T194/` (not committed).

Mechanism: `isTrailStep(slug)` (config) sets a `trail` prop on `SolverProps`, passed by the solve page through `SolveChrome`. A solver that has setting-bound copy reads it; only the rota does. The check data function passes the same flag to the type's checker, so the rota's solved timeline is worded for the hotel too. The rota's two wordings are in `src/puzzles/rota/wording.ts`. No column, no content field.

Accusation: its solver copy is audited here; its content is T185's.

## Landing `/snowed-in`

| String | Source | Verdict |
| --- | --- | --- |
| Title, premise, introduction, "The steps", "Mrs Quill's ledger", cast lines, "A clue a day", fan-piece disclaimer | config / landing | fits (design doc copy) |
| Lead-ins beside steps 1 to 5 | config `LEAD_INS` | fits; step 4's now names which wheel is the driver and which the target (the solver has no label for a cog) |
| Lead-in beside step 6 | config `LEAD_INS` | fixed: added (the brief says what happened; the lead-in says what the staff say and what to do) |
| "Solve step N first.", "Opens ...", signed-in/solved states | landing | fits |

## Step 1, The Guest Register (acrostic)

| String | Source | Verdict |
| --- | --- | --- |
| Lead-in | config | fits |
| 24 register lines (including the Colonel's sling line) | content | fits: dated, in the hotel's voice, none about Bell or Room 11 |
| "The letter" aria labels, "The hidden message", "Read the first letter of each line. Spaces, capitals and punctuation do not matter. Press Enter to check." | solver | fits: neutral instruction |
| Check, Reset, "Not quite. Keep going.", "Elapsed time", Solved stamp | chrome | fits: neutral |

## Step 2, The Note Under the Door (caesar)

| String | Source | Verdict |
| --- | --- | --- |
| Lead-in | config | fits |
| Ciphertext and plaintext ("come at eleven when the carols are done. not by the corridor. bring what you owe.") | content | fits |
| "Every letter has moved the same number of places...", slot instructions, "Decoded so far" | solver | fits: neutral |

## Step 3, Room 12 (spot the difference)

| String | Source | Verdict |
| --- | --- | --- |
| Lead-in | config | fits |
| Scene credit (Marot, 1703) | content | fits |
| "Found N of 7 differences.", "Nothing there.", "Already circled.", keyboard instruction, "The two scenes" aria label | solver | fits: neutral, no mention of a place or a trade |
| "BACK TO SPOT THE DIFFERENCE" | chrome | fits (navigation) |

## Step 4, The Hall Clock (gear train)

| String | Source | Verdict |
| --- | --- | --- |
| Lead-in | config | fixed: states the clock's wheel is the driver and the lift's drum the target, because the solver only says "the driver" and "the target" |
| "The driver turns clockwise (red handle). The target must turn clockwise (red arrow)." | solver | fits: with the lead-in it reads as the clock and the lift |
| "Pegboard", "Cog tray", "N-tooth cog", "Choose a cog size in the tray first.", "The driver doesn't reach the target yet.", "The target turns clockwise. Every cog is needed. Press Check.", "Returned the N-tooth cog at E3 to the tray." | solver | fits: a train of wheels in a wall is pegs and cogs |
| Announcement "Placed a 8-tooth cog at E3." | solver | fixed: "Placed the 8-tooth cog at E3." (the article was wrong for 8, 11 and 18 teeth; the library reads the same) |

## Step 5, The Lounge Game (reverse chess)

| String | Source | Verdict |
| --- | --- | --- |
| Lead-in | config | fits |
| "What was the last move?", "White to move", "Piece the move captured", None / Unpromote / En passant, Undo, board instructions, square labels ("f3, black pawn") | solver | fits: the question is the Colonel's and Thorne's claim |
| "That would leave the side to move in check before the last move, which cannot happen." | solver | fits: chess reasoning, no setting |
| Screen-reader announcement "Draggable item f3 was dropped over droppable area e4" | the shared chess board's drag library default | no setting in it, so it is not a theme fault; it is poor wording on every chess board on the site and is reported as a follow-up |

## Step 6, The Night Rota (rota)

| String | Source | Verdict |
| --- | --- | --- |
| Lead-in | config | fixed: added |
| Panel title and heading "Incident sheet" | solver | fixed: "The manager's note" on the trail |
| Board label "Work zones" | solver | fixed: "Staff posts" on the trail |
| Token aria label "<name>, zone D7" | solver | fixed: "<name>, post D7" on the trail |
| "worker" in How to play ("until every worker is back on the intended rota") and in the announcement "<name> selected. Choose a second worker." | solver | fixed in review: "member of staff" on the trail |
| Clue labels "Site rule", "Site log", "Supervisor" | solver | fixed: "House rule", "Night book" |
| Broken-clue messages "The site rule / site log does not hold", "The supervisor's count does not hold" | solver | fixed: "The house rule does not hold", "The night book does not hold", "The night book's count does not hold" |
| "<speaker>'s statement does not hold" | solver | fits |
| Brief (the manager's note), D7 and C6 | content | fits |
| Clue 2 "The night book records no more than 4 changes." | content | fixed: now "No more than 4 changes were made that night." so the "Night book" label does not say it twice |
| Other four clues (neighbouring posts, Dora, C7 the boot room, Enid's dining room), the four excuses | content | fits: staff talk about posts, Mrs Quill's wish, the boiler |
| "The rota as pinned up", "How to play", "Unswaps so far", "Nothing unswapped yet.", "Who insisted on the first swap?", "Everyone is back on the intended rota. Name the one who insisted, then press Check." | solver | fits: a pinned-up rota is a hotel notice |
| Announcements "Unswapped A and B. Step N is on the stack.", "Undid step N: A and B are swapped back. N on the stack.", "Selection cleared.", "You accuse <name> of insisting on the first swap.", square label "D7, where Tobias Crane was found" | solver | fits: no setting in them |
| Solved timeline "Step N: A and B swap. <excuse> Tobias Crane is still 2 zones from D7." | checker (`check.ts`, server) | fixed in review: "2 posts from D7", "one post from D7" on the trail, the word the board's labels use |
| Timeline's last line "<Pym> insisted on the first swap. From there, every favour fell the way <Pym> needed it." | checker | fixed in review: "every change fell the way" on the trail; the excuses are orders given in Mrs Quill's name, not favours, and "change" is the clues' word |

Library rotas keep "Incident sheet", "Work zones", "Site rule", "Site log", "Supervisor", "worker", "zones from" and "every favour", unchanged (checked on `/puzzles/rota/the-building-site` and in `check.test.ts`).

## Shared chrome on every step (failed and solved)

| String | Source | Verdict |
| --- | --- | --- |
| "Elapsed time", "Difficulty N of 5", "Puzzle menu", Check, Reset, Clear | chrome | fits: neutral |
| "Not quite. Keep going.", "Finish the puzzle before checking it." | chrome | fits: neutral |
| "Solved." stamp, "Solved in 00:06" | chrome | fits: neutral |
| "Solved" beside a finished step on the landing | landing | fits |
| "Next in volume" under the stamp | chrome | neutral, not changed: "volume" is the Casebook's word and a trail player thinks in steps. T185 rebuilds this footer for trail steps (the fact line and a link back to `/snowed-in`), so the wording is left as a decision for that ticket |
| "Back to <type name>" and, on phone, the type's category above the title ("Flagship", "Spatial") | chrome | neutral, not changed: navigation into the library, outside this ticket's copy pass; reported as a follow-up |

## Step 7, The Accusation (solver copy only)

| String | Source | Verdict |
| --- | --- | --- |
| "Who", "How", "When" legends, "Accuse" button | solver | fits: they are the three questions of the design |
| Brief sheet, options, facts, summing-up | content (T185) | not audited here |
