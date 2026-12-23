---
id: T301
title: "Design: a new-year case file in a jammed drawer. The plot, its puzzles, and how the drawer comes free (design and plan; three.js to follow)"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: true
preview: false
spec: ["SPEC §6.3"]
skills: []
---

# T301: A new-year case file in a jammed drawer

## Context

The Desk has one case file, The Pawnbroker's Window, in the locked top-left drawer, and the Snowed-In Case, which leaves the Desk fourteen days after the special airs. After that the Desk has nothing new to find. Three of its six drawers are empty (`left-bottom`, `right-middle`, `right-bottom`; `content/desk.ts`). The user wants a second case file for the new year, in a lower drawer that is not locked with a key, since the two locks are at the top, but stuck: jammed, and freed by something the player does.

This ticket is the design and the plan. It writes no puzzle content and no scene code; it ends in a design document the user approves and the build tickets that follow from it.

## Scope

**In**

- **The case.** A plot in the register of the show and of the first case file: a small crime, three to five puzzles, a report that unfolds as each is solved and closes at the end (the `caseFiles` shape in `content/desk.ts`, T229). Give the title, the premise, each puzzle's type and what it yields, and the closing paragraph. Use types the first case did not (it used Caesar, knights and knaves, and napkin maths), favouring types players finish, and at least one flagship type.
- **The jammed drawer.** Which drawer, and how it comes free. Weigh at least these, and recommend one:
  - something found elsewhere on the Desk frees it (as the note under the pad opens the top drawer), for example a puzzle whose answer says what is wedged behind it;
  - it frees after the first case file is closed, so the two cases are a sequence;
  - it gives a little each time it is tried and opens on the third pull, with a puzzle on the scrap that was jamming it.
  State what the player sees and reads before it opens: a jammed drawer must look and sound different from a locked one (sitting crooked, a corner of paper caught in it), on the desk, on the easel's plan chest and in the plain view's drawn chest.
- **What the mechanism needs.** A drawer is open or locked today, and `desk_locks_place_check` allows locks on the two top drawers only. Say what the schema needs (a widened check, a kind of fastening), what copy changes ("Locked" and "is locked" are hard-coded in five components), and what the three views each need drawn. Contents must stay on the server until the drawer opens, as for locks.
- **When it appears.** Well after the Christmas trail, not on its heels: no earlier than mid-January (the Snowed-In file leaves the Desk on 9 January), and later if the build needs it. Nothing of it shows before then, on the Desk, in the sitemap or in a card. Case files have no release date today: a folder shows as soon as it is seeded. Say how it is held: a dated release on case files (preferred, so the work can merge early), or a timed merge.
- **A place to keep going.** Say in a paragraph how a third and fourth case would fit (the two other empty drawers, a rhythm of one a quarter), so this one does not paint the Desk into a corner.
- The design document, `docs/research/new-year-case.md`, and a ticket list with ids, order and dependencies: the mechanism and migration, the content, the three.js drawing (Opus implementer, art review), the plain view.

**Out**

- Building any of it.
- The puzzles' content, beyond type, premise and what each yields.

## Notes

- The document is public, like the Snowed-In design was; it will hold the plot. That was accepted for the trail. If the user wants the solution kept out of the repository until release, say so in the first review and keep the ending in `.private/`.
- Read `docs/research/snowed-in-case.md` and `docs/research/narrative.md` for the voice and for what worked.

## Acceptance criteria

- [ ] **AC1**: The design document gives the case (title, premise, puzzles by type, the unfolding report), the drawer and how it frees, with the alternatives weighed and one recommended.
  - _Verify (cli):_ `docs/research/new-year-case.md` exists with those sections.
- [ ] **AC2**: It states what each of the three views draws for a jammed drawer, the schema change and the copy changes, with file references.
  - _Verify (code):_ Each named file and constraint exists on `main`.
- [ ] **AC3**: It proposes a release date no earlier than mid-January and the means of holding the file, and every trace of it, until then.
  - _Verify (cli):_ The section names the date and the mechanism.
- [ ] **AC4** (human): The user has read the design and approved it, or changed it.
  - _Verify (cli):_ The report records the decision.
- [ ] **AC5**: The build tickets are filed and indexed, three.js ones marked for an Opus implementer and art review.
  - _Verify (cli):_ The ticket files exist and the README lists them with dependencies.
