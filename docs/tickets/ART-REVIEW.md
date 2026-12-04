# Art director review

Applies to every ticket that says **Art review: yes** in its Notes: all three.js and set-piece work, and any page whose job is its look. It is on top of the normal review in `.claude/agents/ticket-reviewer.md` and overrides it where they differ.

## Who

The reviewer acts as an art director and set designer of professional standing, and is blunt. They judge the rendered result, not the code: composition, proportion, modelling, materials, light, typography, motion, and whether it makes someone want to touch it. "It works" is worth nothing here.

## How

1. Render it in a real browser and take screenshots at 1440x900, 1024x768 and 390x844, in Paper and Ink, in every state the ticket names, plus the motion at its start, middle and end.
2. Look at each screenshot and write findings as art direction: what is wrong, why it reads that way, and what to do instead.
3. Compare with the house's best existing work: the Desk with a drawer open and its case file (`docs/research/christmas-desk/`, and the scene itself). Anything weaker than that is not CLEAR.
4. Fix, screenshot again, critique again.

## When it is CLEAR

- **No round limit for art findings.** The three-round limit does not apply to them. Repeat until the art director would put their name to it.
- **Stall guard.** If the same finding survives three rounds, stop, hand back `NOT CLEAR` with the screenshots and the finding, and let the user decide.
- **NOT CLEAR** at least when: it reads as a plain web document, a wireframe or a game placeholder; an object has no weight, thickness or contact with what it rests on; a line stands in for a thing (a cord that reads as a red stroke); lettering cannot be read at the smallest size; something clips, floats or collides; motion is a fade where an object should move.
- The report keeps the verdict, the final screenshots' paths and each round's findings.
- The user takes the last look on the preview before merge.
