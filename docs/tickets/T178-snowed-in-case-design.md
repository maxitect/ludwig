---
id: T178
title: "The Snowed-In Case: story, cast, the six facts and the accusation"
milestone: M9
epic: E13
depends_on: [T187]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §1.3", "SPEC §5.3", "SPEC §10 decision 6", "PLAN §5.4"]
skills: []
---

# T178: The Snowed-In Case: story, cast, the six facts and the accusation

## Context

The outreach to the show's makers offered a festive puzzle trail for the Christmas special (expected between 24 December 2026 and 1 January 2027, date not announced). The decisions taken on 2026-11-30 are recorded in PLAN §3 M9. The plot, the victim, the suspects with their motives and the elimination table are already in `docs/research/snowed-in-case.md` (agreed with the user, 2026-11-30). This ticket completes it into the design document every other M9 ticket builds from. It produces a document and no code.

## Scope

**In**

- `docs/research/snowed-in-case.md`, completed from the plot already there. Keep its plot, victim, culprit, motive and facts unless a puzzle type cannot carry one; say in the report what changed and why. The finished document has:
  - **Premise.** A hotel cut off by snow on Christmas Eve, a murder in a locked room, John "Ludwig" Taylor among the guests. Three lines at most. Keep the Tone section and hold every brief and line of copy to it.
  - **Cast.** Six to eight original hotel guests and staff: name, role, one line each. One culprit.
  - **The accusation.** Three questions (who, how, when) with their option lists: every cast member who could be accused, four to six methods, four to six times. One right option per question.
  - **The six facts.** One fact per clue puzzle. A table of fact × option showing which options each fact rules out. Together the six facts leave exactly one option per question, each question is settled by at least two facts, and no single fact settles a question alone.
  - **The six steps,** in this order: (1) crossword or acrostic, the guest register; (2) Caesar or keyword cipher, the note under the door; (3) spot the difference, the room before and after; (4) classic gear train, a hotel mechanism (the lift or the hall clock); (5) reverse chess, the game abandoned in the lounge; (6) rota, the staff rota. For each step: the type (choosing between the two where two are offered), slug, title, difficulty, a brief of three lines at most, what in the puzzle's own solution carries the fact, and the fact as one sentence in John's voice.
  - **Step 6 and the accusation.** The rota has its own instigator. State how the rota's answer relates to the final culprit, so the two accusations do not contradict each other.
  - **Voice sheet.** How John speaks (SPEC §1.3 has his lines from the show), with five sample lines and words he would not use.
  - **Landing copy.** Title, one-paragraph introduction, the text for a locked step, a step not yet released and a finished trail.
- A difficulty curve: steps 1 and 2 are easy (difficulty 1 or 2), nothing above 4, and the reverse chess step is Mode A.

**Out**

- Puzzle content files (T180, T183, T184, T185), the trail route (T179) and the accusation type (T182).
- Artwork. T183 picks the engraving; this document only says what the scene must show.

## Notes

- **The special has not aired.** Nothing from it may appear: no plot, setting detail, guest character or puzzle. David Suchet's casting is public; do not write a character for him or allude to Poirot. John is the only show character, and he is given few words.
- The site is an unofficial fan site and the document says so in its first paragraph.
- The hotel's and the characters' names were checked and fixed by T187 and are already public on the teaser. Do not change them.
- A fact must come out of solving, not out of reading. Good: the cipher's plaintext names a time. Bad: a fact printed in a brief.
- `docs/research/narrative.md` holds the rules from the narrative pass (nothing on the solve page that is neither needed nor a deliberate misdirection; no prose longer than three lines before the solve).
- Check each step's fact against what the type can express today. Read the type's `schema.ts` and one content file before committing to a fact. Do not design a fact that needs a schema change.
- The document contains the answers. That is consistent with content files, which already hold solutions in the repository.

## Acceptance criteria

- [ ] **AC1**: The design document exists with every section listed in scope.
  - _Verify (code):_ `docs/research/snowed-in-case.md` has the premise, cast, accusation options, fact table, six steps, voice sheet and landing copy.
- [ ] **AC2**: The facts determine the accusation.
  - _Verify (code):_ from the fact table, working by hand in the report: the options left after all six facts are exactly one per question; each question has at least two facts that remove options from it; removing any one fact leaves more than one option somewhere.
- [ ] **AC3**: Every fact can be carried by its type as built.
  - _Verify (code):_ for each step the report names the content field that carries the fact, with the path of the `schema.ts` that defines it.
- [ ] **AC4**: Nothing comes from the special and John is the only show character.
  - _Verify (code):_ the report lists every proper noun in the document and marks each as original or as John.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
