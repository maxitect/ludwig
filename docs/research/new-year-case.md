# The Missing Moon: design for a second case file (T301)

Status: design, 2026-12-23. The user delegated approval to the orchestrator and wants the build to start on it; anything here can still be changed.

Ludwig is an unofficial fan site, and this is an original story. Nothing in it comes from the programme. John "Ludwig" Taylor is the only character from the show.

The ending is not in this file, or anywhere in the repository. The solution, the exact answers and the closing paragraphs are in `.private/new-year-case-ending.md` in the main checkout (git-ignored), so read that alongside this.

## Questions for you

1. **Is the story right?** A museum's silver moon goes missing, four people could have taken it, and four puzzles settle it. Recommendation: yes, build it as written. The ending is the part to check, in the private file.
2. **Is Tuesday 19 January 2027 the day?** Recommendation: yes. It is ten days after the Snowed-In file leaves the Desk.
3. **When will you run the last ticket (T318)?** It puts in the closing paragraph and sets the date. Recommendation: Monday 18 January, in the evening. If it is not run, nothing is released; the case waits.

## The case

**Title:** The Missing Moon.

**Premise.** The Lanyon Room is a one-room museum of clockwork in Cambridge. Its prize is an orrery, a model of the solar system that turns on wheels, with a silver moon the size of a marble. On Monday evening there was a members' evening. On Tuesday morning the glass case is shut, nothing is broken, and the Moon is gone from its wire.

**Register.** Small, dry and exact, like The Pawnbroker's Window. No violence, no jokes in the report, and one police voice.

**Four people to answer for it:**

| Name | Who they are |
|---|---|
| Miss Honor Vesey | Curator. Sets her notes to colleagues in cipher |
| Mr Gilbert Ashdown | Volunteer who looks after the orrery |
| Dr Anil Sethi | Chairman of the trustees |
| Mrs Lorna Pike | Cleaner |

**What the player is asked:** who was still there, who could reach the case, and where the Moon is now.

### The opening report

Shown as soon as the folder opens. Drafts for T316, which may tighten them:

1. "Cambridge City Police. Report of theft, the Lanyon Room, Tuesday 12 January. Reporting officer: Sgt. D. Okafor."
2. "At 9.00 on Monday evening a photograph for the members' newsletter showed the Moon on its wire. At 9.30 the street door was locked and the alarm set. At 7.00 this morning the alarm was as it had been left, and the Moon was not."
3. "Four people had the run of the building that evening: Miss Vesey, curator; Mr Ashdown, who looks after the orrery; Dr Sethi, chairman of the trustees; and Mrs Pike, who cleans. When each of them left is not agreed."
4. "The camera in the case room recorded nobody between 9.00 and 9.30. The workshop behind it has its own door, always locked, with two keys: Miss Vesey holds one and Mr Ashdown the other."
5. "A search of the building and of every bag found no Moon. The orrery could not be turned: its one winding key is enclosed with this file, for Mr J. Taylor, a puzzle setter assisting the inquiry."

Paragraph 5 is the joke of the drawer: the enclosure has slipped out of the file and is what jams it.

### The puzzles, and how the report unfolds

One puzzle outside the folder frees the drawer. Four inside it close the case. None of them is Caesar, knights and knaves or napkin maths, and none was used in the Snowed-In trail except the anagram of the pad note, which is a Desk habit rather than a case step.

| | Puzzle | Type | What the player learns | Why this type |
|---|---|---|---|---|
| Scrap | **Exhibit 1** | anagram | What is caught behind the drawer: an object whose name is the answer | Two minutes, and the answer is a thing you can then lift out. Same shape as the note under the pad |
| 1 | **The Curator's Desk** | keyword cipher | What a note left on Monday evening says, and so where one person was at nine | Ciphers get finished. A note is what a curator would leave, and a keyword alphabet is a step up from the first case's shift |
| 2 | **The Door Slips** | logic grid, small | Who left when, and carrying what | Four muddled facts per person is what a grid sorts. It is the show's own method from its first episode |
| 3 | **After Hours** | CCTV maze | Whether the case can be reached unseen, and from which door | The answer is a route on a floor plan, so the player walks the thief's path |
| 4 | **The Orrery** | gears (flagship) | Which wheel does not belong, and the setting at which the train lines up | The crime is inside a machine, so the last step is to work the machine. The type already asks for the wheel that does not belong |

After each solve one more paragraph appears, and it states the finding only. The player draws the conclusion.

1. "The note on the curator's desk can now be read, and the station bears it out."
2. "The door slips are back in order, each with its hour."
3. "There is a way to the case that no camera sees, and it begins at the workshop door."
4. "The wheels come to a line at one setting, and one of them is not the maker's."

The closing paragraphs are private until release. Until T318 the case carries the stand-in "The rest of this report has not been written up."

**Order.** Any order works. The list runs easiest first: difficulty 1 for the scrap, then 2, 2, 3 and 3.

### The solution follows from the clues

Three puzzles each strike off one person and the report's opening paragraphs give the rest. No two strike off the same person, so each is needed. The fourth strikes off nobody: it is needed because the Moon has not been found. The table that shows this is in the private file.

Two things make the deduction checkable rather than asserted, and T316 must build both:

- **The times are bounded in the opening report** (photograph at 9.00, locked at 9.30), so "left before nine" is decisive without any further assumption.
- **The maze claim is tested.** `puzzles:verify` already proves one shortest unseen path from the start to the exit (`src/puzzles/cctv-maze/verify.ts`). A content test adds that no unseen path reaches the case from the front hall square.

## The jammed drawer

**Which:** the bottom right drawer (`right-bottom`; `content/desk.ts` uses `left-top` and `right-top`, and `content/odd-one-out/odds-and-ends.ts` uses `left-middle`). It is empty today, it is as far as a drawer can be from the first case file, and it is visibly not one of the two with keyholes.

### How it comes free

| Way | For | Against |
|---|---|---|
| A. Something elsewhere on the Desk frees it | Reuses the key mechanism | A second "look under something" hunt, and nothing about it feels stuck |
| B. It frees when the first case is closed | Makes the two cases a sequence | A new player is shut out behind an older case, and it is only a lock with another name |
| C. It gives a little on each pull and opens on the third | Tactile, and unlike anything on the Desk | Opens without solving anything. The server cannot count pulls without storing them, so contents could not honestly be withheld |
| **D. Three pulls free a scrap; solving it frees the drawer** | C's feel, A's honesty: the server opens it from the solve, as for a key | Two steps before the case starts |

**Recommendation: D.**

1. The drawer sits crooked, with a corner of paper in the gap at the top. No keyhole.
2. First pull: it moves a finger's width and sticks. "Stuck. Something is caught behind it."
3. Second pull: further, and the paper shows. "It gave a little."
4. Third pull: the paper comes away. It is a torn exhibit label with its words scrambled: the anagram.
5. Solving it names the object. "Reach behind and lift out the winding key." The drawer now sits true and opens, and the case file is inside.

The pull count lives only in the browser and resets on reload. Nothing is stored, and unlock state stays derived from solves (SPEC §6.3).

**Jammed against locked.** The site has no sound, so the difference is in the look, the movement and the words.

| | Locked | Jammed |
|---|---|---|
| Sits | True | Crooked, one corner proud |
| Fitting | Keyhole, key once opened | None; a corner of paper in the gap |
| On press | A quick rattle, then still | Slides a little, catches, springs part of the way back; further each time |
| Says | "Locked." and what opens it | "Stuck." and what just gave |

With reduced motion nothing slides: the words and the paper change.

## The three views

| View | Draws for a jammed drawer | Files |
|---|---|---|
| 3D desk | The bottom right front turned about 1.5 degrees and about 12 mm proud; a paper corner in the top gap; a short catching slide per pull; the label as a card in the gap after the third | `src/components/three/desk-model.tsx` (`DrawerDressing`, `drawerAt`), `src/components/desk/desk-scene/desk-canvas.tsx` |
| Easel's plan chest | The same on drawer 6, with its label holder crooked with it | `src/components/three/plan-chest.tsx` (`ChestDrawer`), `src/components/desk/desk-scene/chest.tsx` |
| Plain view's drawn chest | The front drawn askew over a sliver of dark, the paper corner above it, no keyhole, "Stuck" on the card holder; after the third pull the label lies in the tray below | `src/components/desk/desk-scene/drawer-chest.tsx` |

The link lists (`src/components/desk/desk-scene/drawer-list.tsx`) read "Bottom right, stuck", announce each pull in the status line, and after the third carry a link to the label. A keyboard or screen reader user gets the same three steps.

The loading stills (`scene-poster.tsx`) show straight drawers. T317 checks whether the crooked one visibly pops in, and re-cuts the stills if so.

## What the mechanism needs

### Schema (`src/db/schema/desk.ts`)

- A new enum `desk_fastening` (`lock`, `jam`) and a column `desk_locks.fastening`, not null, default `lock`.
- `desk_locks_place_check` widens from the two top drawers to: `place <> 'under-pad' and (fastening = 'jam' or place in ('left-top', 'right-top'))`.
- No table stores pulls or unlocks. The jam's key puzzle is a row in the existing `desk_lock_keys`.

### Server rules (`src/lib/data/desk-drawers.ts`, `src/lib/desk-locks.ts`, `scripts/seed-desk.ts`)

- A shut jammed drawer sends its message and one thing: the key puzzle's card. Everything else stays on the server.
- The label lies at the jammed drawer itself (`hidden.place`). `verifyDesk` rejects a key inside its own drawer today; it must require exactly that for a jam, and allow no other condition on one.
- `getPuzzleLock` must not lock the label's own solve page.
- `src/lib/data/account-export.ts` lists keyed drawers as keys held. A freed jam is not one.
- A jam whose key puzzle is unpublished is ignored: an ordinary empty drawer.
- A case file with no published puzzle is not sent. Today a folder shows as soon as it is seeded.

### Copy

"Locked" is written into five components, each needing a word per fastening:

- `src/components/desk/desk-scene/drawer-list.tsx` (", locked")
- `src/components/desk/desk-scene/drawer-chest.tsx` ("Locked", ", locked")
- `src/components/desk/desk-scene/desk-hero.tsx` ("is locked.", "Locked.")
- `src/components/desk/desk-scene/board-hero.tsx` ("Locked.")
- `src/app/(marketing)/_components/desk.tsx` ("Some are locked": add "and one is stuck" only while one is)

The solve page's "A locked drawer" (`src/app/(app)/puzzles/[type]/[slug]/page.tsx`) stays: a puzzle inside a shut jam uses it, and "locked" reads well enough there. Change it to "A shut drawer" so it is true of both.

## Release and holding

**Date: Tuesday 19 January 2027, at London midnight.** The Snowed-In file leaves the Desk on 9 January. Ten quiet days keeps this off its heels.

**Means: a dated release, read from the puzzles.** A case file is released when its puzzles are published, so it needs no date column of its own (a second date could disagree with the first, and the database keeps no derived values).

- `src/config/second-case.ts`, a new file, holds the opening date, `null` until T318. `SECOND_CASE_DATE` overrides it for tests and reviews, as `TRAIL_AIR_DATE` does for the trail.
- Every file of the case, the label included, takes its `publishedAt` from there. `null` means unpublished, so the work can merge at once and nothing shows.

| Trace | What holds it |
|---|---|
| Jammed drawer | Ignored while its key puzzle is unpublished |
| Case file | Not sent while it has no published puzzle |
| Solve pages and share cards | Unpublished puzzles have neither |
| Sitemap, Collection, search, quick play, recommendations | Hidden puzzles are never listed (T219) |
| The morning itself | The Desk's cached read must end at London midnight (`untilLondonMidnight`, as T313 does for the trail), or the drawer can lag by hours |

### What is held back from the repository

The repository is public. Puzzle answers in content files are accepted, as for every other puzzle. These are not committed before release:

| Held back | Lives meanwhile | What the build uses instead |
|---|---|---|
| The closing paragraphs | `.private/new-year-case-ending.md` | One closing paragraph: "The rest of this report has not been written up." |
| Who did it, why, and where the Moon is | The same file | Nothing. No content note, title, brief, test name, commit or pull request mentions them |
| The release date in code | This document | `null` in `src/config/second-case.ts` |

T318 is the last ticket and is left for the user: it pastes the closing paragraphs over the stand-in and sets the date, in one commit, the evening before. A unit test fails if the committed date is set while the stand-in is still there, so the case cannot open unfinished by accident. Once that commit is pushed the ending is public, a few hours early.

## Room for a third and fourth case

Two bottom or middle drawers remain empty: `left-bottom` and `right-middle`. A case a quarter fills them by summer: this one in January, one in April, one in July, each with its own date in the same config and its own folder. The fastening column is the only new idea this case adds, and a later case can reuse it or add a value (a drawer painted shut, a lost handle) without new tables. When the drawers are full, the oldest closed case moves to a box file beside the desk; that is a decision for the fourth case, not this one.

## Build tickets

| Ticket | What | Depends on | Notes |
|---|---|---|---|
| [T314](../tickets/T314-jammed-drawer-mechanism.md) | Fastening column, jam and release rules, pull state, copy | T301 | Migration. Stacked behind T309 and T306 |
| [T315](../tickets/T315-the-missing-moon-content.md) | Five puzzles and the case file, held by a null date | T314 | Stand-in closing |
| [T316](../tickets/T316-jammed-drawer-plain-view.md) | Plain view and link lists | T315 | Art review |
| [T317](../tickets/T317-jammed-drawer-in-3d.md) | 3D desk and plan chest | T315 | Opus implementer, art review |
| [T318](../tickets/T318-the-missing-moon-ending-and-date.md) | Closing paragraphs and the date | T316, T317 | The user's |
