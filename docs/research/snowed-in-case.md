# The Snowed-In Case: design

Ludwig is an unofficial fan site, and The Snowed-In Case is an unofficial fan piece with an original story. It is not made by, or affiliated with, the programme's makers or the BBC. Nothing in it comes from the Christmas special, which has not aired. John "Ludwig" Taylor is the only character from the show and speaks few words. This document is the design every M9 ticket builds from (T179 to T186). It holds the answers, as content files do.

The hotel and the characters' names were checked by T187 (the hotel was changed from a name that matches a real hotel) and are public on the teaser. Do not change them.

## Premise

Three lines, as on the teaser (`PREMISE` in `src/config/trail.ts`):

1. Christmas Eve at the Hollin Moor Hotel, where John "Ludwig" Taylor is a guest, and the roads are shut by snow, so nobody can leave and no police can arrive.
2. Mrs Verity Quill, a moneylender, takes Room 12 every Christmas, because Christmas is when she collects. On Christmas morning she does not come down, and when the door is forced she is dead.
3. The key is on the dresser, inside the locked room.

## Tone

It is a murder and it should feel like one: a cold hotel, a woman nobody will mourn, and a house full of people who owed her. Grit comes from motive and from what people hid, not from the body. The death is stated once, plainly, and never described further or drawn. No jokes about it, and no festive whimsy around it; the carols and the snow are the contrast. Every brief, fact and line of copy below is held to this, and to the narrative rules in `docs/research/narrative.md`: nothing on a solve page that is neither needed for the solution nor a deliberate misdirection, and no prose before the solve longer than three lines.

## Cast

Seven original people, one victim and one culprit, plus John. The ledger lines are Mrs Quill's own entries and are public on the teaser, verbatim, except for the one change recorded under "Thorne's ledger line" below.

| Name | Role | One line | Ledger entry |
|---|---|---|---|
| Mrs Verity Quill | Moneylender; the victim | Collects at Christmas, tips nobody, keeps the lounge fire banked because she pays for the coal. | |
| Ines Bell | Chambermaid | Young, quick, and owed a month's wages. | A month's wages stopped over a brooch that was never missing |
| Tobias Crane | Night porter; believed to be the last to see her alive | Careful, patient, in debt to a woman who bought his debt cheap. | A card debt she bought for half its value and charged in full |
| Colonel Aubrey Finch | Guest, arm in a sling | Retired, proud, and fond of a chessboard. | Borrowed against his pension. She was calling it in on Christmas Day |
| Dr Nell Maddox | Mrs Quill's physician and travelling companion; the culprit | Carries the bags, keeps her counsel, and never sits down while Mrs Quill stands. | No sum. One line: "Marrable. Certificate." |
| Hester Pym | Housekeeper; holds the pass key | Runs the hotel for an owner who is behind on the mortgage. | The hotel's mortgage. Mrs Quill meant to foreclose at New Year |
| Jasper Thorne | Guest; Marrable's son | Cut out of his father's firm and not quiet about it. | Cut out of his father's firm. They quarrelled at dinner |

Mentioned, never present: Josiah Marrable (Mrs Quill's partner, dead seven years) and the manager (unnamed, wants it to be her heart).

Crane's role says he is the last to see her alive. That is what the hotel believes, and it stays as a belief: he saw her at ten, and Maddox saw her at eleven.

**Thorne's ledger line.** T187's reviewer flagged the ending "the obvious suspect". Decision: drop it. A ledger entry records what she was owed, not a verdict, and the phrase tells the player on the first screen that Thorne is the red herring. The public line becomes "Cut out of his father's firm. They quarrelled at dinner." Changing the teaser text itself (`SUSPECTS` in `src/config/trail.ts`, and anything that renders it) is a follow-up for T179, not this ticket.

## The victim

Mrs Quill is the story's Scrooge, and nobody comes to redeem her.

- She ran Quill & Marrable, private loans, alone since her partner Josiah Marrable died on a Christmas Eve seven years ago.
- She buys other people's debts and collects them herself, at Christmas, when people are least able to refuse a scene.
- She holds the hotel's mortgage. She does not sing, does not tip, and has the fire in the lounge banked down because she pays for the coal.
- Everything is in the ledger: a name, a sum, and now and then a note of something that is not money.

The nods to Dickens stay light: the dead partner, the seven years, the ledger, the cold. No ghosts, no "humbug", no borrowed names.

## The accusation

The player names who killed Mrs Quill, how they got into Room 12, and when. One right option per question; all three must be right. These are the option labels for the content file (T185).

**Who** (six): Ines Bell; Tobias Crane; Colonel Aubrey Finch; Dr Nell Maddox; Hester Pym; Jasper Thorne.

**How** (five): With the pass key, through the corridor door; Through the connecting door from Room 11; By the window, from the balcony; Down the chimney; By the old service lift.

**When** (five): Between ten and eleven; Between eleven and midnight; Between midnight and two; Between two and four; Between four and dawn.

**Answer:** Dr Nell Maddox, by the old service lift, between eleven and midnight.

Step 7's brief (194 characters; the limit is 280): "Mrs Quill is dead in a room locked from the inside, and six people owed her. Name who killed her, how they got in, and when. All three must be right, and what you have learned settles every one."

## The why

Motive is not a fourth question. Every suspect has one, and the player sees all six from the start, so motive never singles anyone out; the facts do that. What the player does not know until the end is what Maddox's line in the ledger means.

Seven years ago Josiah Marrable did not die of his heart. Mrs Quill wanted the firm, and Dr Maddox, who owed her, signed the certificate that said he had. Mrs Quill has owned her since: an unpaid physician, a companion, a servant who carries the bags. This Christmas Maddox came to Room 12 with everything she had saved, to buy the letter that proves it. Mrs Quill counted the money, kept it, and named a higher price.

So the killer is not the one who owed the most money. She is the one who could never pay.

## The six facts

One fact per clue puzzle, in John's voice, one sentence each. These sentences are what the case file and the solved footer show (T185).

| Step | Fact |
|---|---|
| 1 | Ines Bell went on leave on the twenty-third, before the snow, and Room 11, which shares a door with Room 12, has been sealed for repairs ever since. |
| 2 | Mrs Quill told someone to come at eleven by any way but the corridor. |
| 3 | The window was frozen shut under unbroken snow, and the fire in Room 12 burned all night. |
| 4 | The lift runs off the hall clock, and at midnight the clock drops its catch and the lift is dead until morning. |
| 5 | Thorne and the Colonel gave the same last move for their game, it is the only move the board allows, and so they were at that table until midnight. |
| 6 | Mrs Pym reshuffled the night staff at eleven and then stood at the front desk until dawn, in full view of the hall, while Crane spent the night shut in the boiler room. |

### What each fact rules out

A cross marks an option the fact rules out.

| Option | 1 Register | 2 Note | 3 Room | 4 Hall clock | 5 Game | 6 Rota | Left |
|---|---|---|---|---|---|---|---|
| **Who:** Bell | ✗ | | | | | | |
| Crane | | | | | | ✗ | |
| Finch | | | | | ✗ | | |
| Maddox | | | | | | | ✔ |
| Pym | | | | | | ✗ | |
| Thorne | | | | | ✗ | | |
| **How:** pass key, corridor door | | ✗ | | | | | |
| connecting door from Room 11 | ✗ | | | | | | |
| window | | | ✗ | | | | |
| chimney | | | ✗ | | | | |
| old service lift | | | | | | | ✔ |
| **When:** ten to eleven | | ✗ | | | | | |
| eleven to midnight | | | | | | | ✔ |
| midnight to two | | | | ✗ | | | |
| two to four | | | | ✗ | | | |
| four to dawn | | | | ✗ | | | |

### The deduction, in the order the player makes it

1. **How.** The register seals the connecting door, the note rules out the corridor, the room rules out window and chimney. The old lift is left.
2. **When.** The note puts the visit at eleven or after. The lift is dead from midnight. So the visit was between eleven and midnight.
3. **Who.** For that hour, Thorne and Finch were at the board, Pym was at the desk, Crane was shut in the boiler room and Bell was away. Maddox is left.

Facts 5 and 6 rule suspects out for the hour that facts 2 and 4 fix, not for the whole night. The table marks them as direct rulings because that is the form the content file stores (a fact, an option it eliminates); the deduction order above is what makes them sound.

### Check against the ticket's tests

- **Exactly one option per question is left:** Who leaves Maddox; How leaves the service lift; When leaves eleven to midnight.
- **Every question is settled by at least two facts:** Who by 1, 5 and 6; How by 1, 2 and 3; When by 2 and 4.
- **No single fact settles a question alone:** the most any one fact removes is two of six (Who, facts 5 and 6), two of five (How, fact 3) and three of five (When, fact 4).
- **Every fact is needed.** Without 1, Bell and Maddox remain (Who) and the connecting door and the lift remain (How). Without 2, the corridor door and the lift remain (How), and ten to eleven stays alongside eleven to midnight (When). Without 3, window, chimney and lift remain. Without 4, four times remain. Without 5, Thorne, Finch and Maddox remain. Without 6, Crane, Pym and Maddox remain.

## The steps

Difficulty curve: 1, 2, 2, 3, 3, 4, then 3 for the accusation. Steps 1 and 2 are easy, nothing is above 4, and the reverse chess step is Mode A (`mode: "last_move"`). Every step is in the volume `the-snowed-in-case` at the position shown, with `publishedAt` from `stepReleaseDate` in `src/config/trail.ts`.

Each brief is the lead-in a player reads before the puzzle (three lines at most). For the rota it is the type's own `brief` field. See the open item under "Notes for the build" about where the others live.

### Step 1: the guest register (acrostic)

- **Type, slug, title, difficulty:** `acrostic`, `the-guest-register`, "The Guest Register", 1.
- **Brief:** The register for Christmas Eve. The manager says Mrs Pym starts every line with a letter of her own housekeeping note, so that the desk can read it at a glance. Read it.
- **What carries the fact:** the acrostic's derived message. Rule `first_letter_line`; the first letters of the lines spell BELLAWAYROOMELEVENSEALED (24 letters, so 24 lines of at most 300 characters each). `contentSchema` in `src/puzzles/acrostic/schema.ts` (`rule`, `lines`); the message is derived by `src/puzzles/acrostic/derive.ts` and is `solutionSchema` there, which is also what the player types.
- **Fact (above):** Bell on leave from the twenty-third; Room 11 sealed.
- **Build notes.** The lines are plausible register entries (guest, room, arrival, a remark), none about Bell or Room 11, so reading the register does not give the fact and only the initials do. One line is the Colonel's: right arm in a sling since a fall on the ice, which is a deliberate misdirection (see step 5). Name no one who is not in the cast; "the manager" stays unnamed.

### Step 2: the note under the door (Caesar cipher)

- **Type, slug, title, difficulty:** `caesar`, `the-note-under-the-door`, "The Note Under the Door", 2.
- **Brief:** A folded note was under John's door on Christmas morning. It is in Mrs Quill's hand and in the shift cipher she keeps her ledger in. It was not meant for him.
- **What carries the fact:** the plaintext. `contentSchema` in `src/puzzles/caesar/schema.ts` (`plaintext`, `shift`). Plaintext: `come at eleven when the carols are done. not by the corridor. bring what you owe.` (lower case, within the schema's character set, 81 characters). The shift is T180's choice within 1 to 25.
- **Fact (above):** the visitor was expected at eleven, and not by the corridor.
- **Build notes.** The note is in the victim's hand, which is what makes it bite: she set the appointment herself. It was meant for Maddox's door and went under John's. No text may name Maddox.

### Step 3: Room 12, before and after (spot the difference)

- **Type, slug, title, difficulty:** `spot-difference`, `room-12`, "Room 12", 2.
- **Brief:** Room 12 as the night porter last saw it at ten, and as it was found on Christmas morning. Find what changed.
- **Scene:** `room-12` (T187): Marot, "Interior with a Canopy Bed and a Row of Chairs" (1703). The original is the room at ten; T183 edits it into the room as found.
- **What carries the fact:** two of the differences. `contentSchema` in `src/puzzles/spot-difference/schema.ts`, `differences` (regions in scene pixels on the 1000 by 630 image, listed in difference order). Seven differences in all.
  - **The window.** In the original the sash is clear and the sill bare. In the altered copy the sash is rimed with ice across its join and the snow on the sill is deep and smooth, with no mark in it. The window in the print is on the right wall, near x 715 to 790, y 330 to 400.
  - **The fire.** In the original the fire is built up and bright. In the altered copy it is low and red, the logs burnt down and the coal scuttle empty beside it. The fireplace is on the left wall, near x 120 to 200, y 430 to 560.
  - The other five are ordinary and invented freely: a candle burnt down, a chair pulled out of the row, a bed curtain untied, a corner of the rug turned, the oval panel on the left wall hung a little crooked. None may be the fire irons, a figure, or anything that draws the eye to a weapon or a body.
- **Fact (above):** window frozen shut under unbroken snow; fire burned all night.
- **Build notes.** The scene shows the room and never the body: the chairs stay empty, no armchair is added and no figure is drawn. The two fact differences must be findable at 390px. This is the weakest carrier of the six, because a spot-the-difference puzzle shows what changed and the fact is also in what the two pictures share. Two things keep it honest: the frost and the embers are changes the player must find, and John's line states what they mean.

### Step 4: the hall clock (classic gear train)

- **Type, slug, title, difficulty:** `gear-train`, `the-hall-clock`, "The Hall Clock", 3.
- **Brief:** The hall clock is the hotel's pride. The manager says it also works the old service lift, which no one has used in years, through a train of wheels in the wall. Connect them.
- **What carries the fact:** the driver, the target, the direction and the train. `contentSchema` in `src/puzzles/gear-train/schema.ts`: `driver` is the clock's twelve-hour wheel, `target` is the lift's drum with the same number of teeth (so the train is one turn for one turn, whatever cogs sit between), `targetClockwise: true` (the drum turns the way the clock does, which needs an odd number of cogs between them), and `solution` is the placed train. `bolts` and the rest of the board are T183's choice.
- **Fact (above):** the lift is clock-driven, one turn of the drum for each turn of the twelve-hour wheel, so its catch trips once in twelve hours, at twelve.
- **Build notes.** The brief presents the lift as a curiosity, not as the way in. The player learns one thing from the solution, that the lift is driven by the clock on a one-to-one train, and draws the conclusion at the accusation. Nothing in the brief says midnight; John's line does, on the solved footer. The gear train cannot show a time, so the clock's midnight rests on the train's ratio and the step's framing, and this step is the second weakest carrier. See "What changed from the first plot".

### Step 5: the game abandoned in the lounge (reverse chess, Mode A)

- **Type, slug, title, difficulty:** `reverse-chess`, `the-lounge-game`, "The Lounge Game", 3.
- **Brief:** Thorne and the Colonel played on in the lounge after the carols and say they stopped at midnight. Thorne says Black's last move was a capture. The board has not been touched. Find the last move.
- **What carries the fact:** the position and its last move. `contentSchema` in `src/puzzles/reverse-chess/schema.ts`: `mode: "last_move"`, `fen` (White to move, since Thorne is Black and made the last move) and `solutionPlies` (the one retro move). `puzzles:verify` proves the position allows only that move. The claim in the brief is deliberately general (a piece and a capture, not the squares), so the brief does not give the answer; the player finds the move and sees it matches.
- **Fact (above):** their account matches the only move the board allows.
- **Build notes.** Thorne plays Black, the Colonel White, and each is the other's witness. The sling is a deliberate misdirection: a player who clears the Colonel because he is one-armed is clearing him for the wrong reason, since a man in a sling can still move a piece. The position must be properly authored (SPEC §1.3).

### Step 6: the night rota (rota)

- **Type, slug, title, difficulty:** `rota`, `the-night-rota`, "The Night Rota", 4.
- **Brief (the type's `brief`, 178 characters; the limit is 280):** The night staff were reshuffled at the eleven o'clock change. Crane was found at seven in the boiler room, **E8**, whose door opens only from outside. The rota had him in **C5**.
- **What carries the fact:** the final rota and the chain. `contentSchema` in `src/puzzles/rota/schema.ts`: `victimName` is Crane, so the hazard zone (the victim's final square) is the boiler room; `workers[].intended` and `.final` are the rota before and after the change, and Pym's `final` is the front desk, named in the brief or a clue; `solution.instigatorName` is Pym; `solution.swaps[].excuse` carries the reasons.
- **Workers:** Pym, Crane, and four more staff of the hotel who appear only here: Dora (cook), Wilf (boots), Ada (scullery maid), Enid (waitress). T184 may adjust these, and checks any new name against real people, as T187 did.
- **Fact (above):** Pym stood at the front desk from eleven, and Crane was shut in the boiler room.
- **Build notes.** Crane the porter is the victim of the chain, so the zone he ends in is the hazard, as in the show. The two staff who are not Pym or Crane are ordinary and are chosen for the puzzle.

### Step 7: the accusation (`accusation`)

- **Type, slug, title, difficulty:** `accusation`, `the-accusation`, "The Accusation", 3. It opens on the air date.
- **Brief, options, facts, eliminations:** as above. Each fact points at its source step (T182's `source_puzzle_id`).
- **Epilogue:** the summing-up below, after the six facts in order.

## Step 6 and the accusation

The rota has its own instigator, and she is not the culprit. The rota's answer is Pym: she insisted on the first swap, so a player who names her there is right. She is innocent of the murder. Mrs Quill told her to clear the upper floor of staff at eleven, as the price of another month on the mortgage, and Pym arranged the swaps without knowing why. She put Crane where he could not be on the landing and herself at the desk where the hall could see her.

So the two accusations do not contradict each other. The rota's summing-up (the swap excuses and the solved footer) says Pym did it because Mrs Quill told her to. It never names Maddox, and no excuse or clue in the rota may. The fact the rota yields is that Pym and Crane were not in Room 12, which leaves the culprit open.

## The summing-up

Room 12 was once the hotel's private dining room, and the old service lift still opens behind its panelling. Mrs Quill took that room every year because of it: her debtors came up from the pantry one at a time and the corridor never saw them. At eleven on Christmas Eve she wanted the upper floor empty of staff, and she asked Pym, as the price of another month on the mortgage, to see to it. Pym moved the night staff about and took the front desk herself, without knowing why.

Maddox came up in the lift at eleven, as the note told her to, and brought what she owed. When Mrs Quill kept the money and raised the price, Maddox used the fire iron, wiped it, put it back in its stand and went down the way she came, before the clock stopped the lift at midnight. She left the money: it is still in the ledger, uncounted against any name. The door was never unlocked because nobody used it. Mrs Quill arranged her killer's way in herself.

The weapon and the Marrable story are told here and nowhere else.

## Voice sheet

John speaks few words, and each one is placed. He is dry, exact and unhurried; he states what he can state and stops. He is interested in what could not have happened more than in who did it. He is polite to everyone and warm to no one in particular. He does not explain himself twice.

What the show gives him (SPEC §1.3): "We start with the end-game and we work backwards." "It didn't really catch on. Nobody could ever solve them." "Literally hundreds of computations, but only one that places each and every gear at the precise rotational angle to solve the puzzle."

Five sample lines, all original:

1. "Take the last thing that happened and ask what had to happen before it."
2. "She wrote the appointment down. People who write things down expect to keep them."
3. "I don't need to know who did it yet. I need to know who couldn't have."
4. "A locked door tells you about the door."
5. "It isn't complicated. It's only in the wrong order."

**Words and moves he would not use:** "elementary", "my dear", "the game's afoot", "little grey cells", "mon ami", any wording or manner that recalls another fictional detective; "whodunit", "dastardly", "foul play"; exclamation marks; jokes or puns about the death, the snow or the season; "humbug"; sentences that address the reader as "you" at length; a flourish at the end of a fact.

## Landing copy

Used on `/snowed-in` by T179, T185 and T186.

- **Title:** The Snowed-In Case.
- **Introduction (one paragraph):** Seven steps, one a day. Six are puzzles of a kind you may know from the show, and each gives John one fact about what happened in Room 12. The seventh asks you to put the facts together and name who killed Mrs Quill, how, and when. You don't need an account; sign in if you want your progress kept. This is an unofficial fan piece with an original story, and it is free.
- **A step not yet released:** "Opens {day}." where `{day}` is `formatDay(stepReleaseDate(n))`, for example "Opens 21 December." No title and no link.
- **A locked step:** "Solve step {n - 1} first." Title shown, no link.
- **A finished trail** (shown when step 7 is solved, over the Solved stamp): "Case closed. You named Dr Nell Maddox, the old service lift and the hour between eleven and midnight, and you were right. The facts are in the case file above, and the summing-up is on the accusation. Thank you for playing."

## Notes for the build

- **The ledger is how motive is shown.** The suspects' one-line entries appear on the landing and the teaser from the start. Maddox's is the only one with no sum; it must not look more important than the others, so it sits in alphabetical order with the same weight.
- **Thorne is the red herring:** his father's firm, a public quarrel with the victim at dinner, cleared by the chess.
- **The Colonel's sling** has to be visible before step 5: it is in the teaser's role line and in a register line.
- **A fact comes out of solving, not out of reading.** None is printed in a brief. Step 3 and step 4 are the two where the carrier is thin, and are marked so.
- **Rights.** Everything here is original (SPEC §10, decision 6). The engraving is Marot's, public domain by age and by the Met's own statement.
- **Open item: where the lead-in text lives.** The rota has a `brief` field. Acrostic, Caesar, spot the difference, gear train and reverse chess have none, and the puzzles table has no description column. No M9 ticket says where those four lead-ins are shown, and T180, T183 and T184 each need one. T179 should own it, ideally as lead-in text on a trail step's solve page taken from the trail's own data, not a schema change to five puzzle types.

## What changed from the first plot

- **Fact 4 and the Colonel.** The first plot had the lift "need both hands" (ruling out Finch) and the clock drop a catch at midnight. A gear train carries a ratio, a direction and a train of cogs, not a person's arms or a time, so the fact now says the lift is clock-driven on a one-to-one train and the clock's midnight is John's reading of it. Finch is now ruled out by the chess, as the Colonel is Thorne's opponent, and his sling becomes a deliberate misdirection. The step now removes the three late times only.
- **Fact 6 and the pantry.** The first plot had the rota show the pantry staffed until eleven and empty after. A rota's two states use the same set of zones (`rota` verify), so no zone can be empty, and it has no clock. The rota now carries only that Pym was at the desk and Crane in the boiler room from the eleven o'clock change. It no longer rules out a time, because the note and the clock already settle the hour.
- **Fact 2.** "Not by the door" is now "not by the corridor", so it does not also rule out the connecting door, which is fact 1's.
- **Fact 3.** The sill and the fire are now two differences a player finds (frost and a smooth sill; low embers and an empty scuttle), because "unbroken" cannot be a difference.
- **Fact 5.** The claim in the brief names a piece and a capture and not the squares, so it does not hand over the answer.
- **Labels.** "Ten to eleven" and the other times are now "Between ten and eleven" and so on, because "ten to eleven" reads as ten minutes to the hour.
- **Rota's pantry line** in the summing-up becomes the upper floor cleared of staff.
- **Plot, victim, culprit, motive and the options are unchanged.**
