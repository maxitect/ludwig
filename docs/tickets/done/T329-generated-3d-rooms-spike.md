---
id: T329
title: "Spike: generated 3D rooms for spot the difference, from a kit of furniture, a few room types and a generator that proves every puzzle"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §2.3", "SPEC §6.3", "docs/research/three-js-set-pieces.md", "docs/tickets/ART-REVIEW.md"]
skills: []
---

# T329: Spike: generated 3D rooms for spot the difference

## Context

The 3D spot the difference (`scene-difference`, T236) has one room a player can open: Room 12 (T245, T257). The type itself is finished. Its tables, checker, solver, static fallback and proof take any scene. What it lacks is rooms, and a room is expensive: Room 12 is 1,666 lines of hand-placed geometry in `scenes/room-12/`, took five art gates and failed its first art review as "a well-proportioned greybox with walnut on it".

The user asked (2026-12-28) for more 3D spot-the-difference puzzles, and whether a generator could make them: a library of 3D parts, a set of room combinations, and scenes and their differences generated from those.

This spike finds out whether that works, by building it small: a kit lifted from Room 12, three room types, a seeded generator, and three generated rooms put in front of the art director and the user. It ends in a research note and, if the answer is yes, the build ticket.

## Assessment (2026-12-28)

What is already there, and stays as it is:

- **The proof.** `verifyData` checks that the regions lie in the room, apart, in frame and apart from the opening view, a tap wide on a 358 px pane in some viewpoint, and that each change lies in exactly one region. `verifyRenders` checks, on the committed renders, that every cluster of changed pixels lies inside one region's projection and that every region shows one from the opening view. A generator does not need a proof of its own. It needs to produce scenes these two accept, and throw away the ones they reject.
- **The pieces.** `scenes/room-12/build.ts` is already a small library of parts (`block`, `cushion`, `cylinder`, `slab`, `pane`, `facing`, `thread`, `tongue`, `mound`, `arcBand`, `cone`, `place`, and the merge into one mesh per finish). `model.ts` holds about thirty pieces of furniture and set dressing built from them, at fixed positions.
- **The scene data.** `sceneSchema` already describes a room as data: bounds, viewpoints, limits, the free-air box, fixtures and changes as boxes.

What stands in the way:

1. **A room's drawing is code written for that room.** `rooms.ts` imports every room's component statically, so each new room adds its code to the live chunk. Generated rooms need one shared drawing that reads a plan.
2. **The art bar.** Procedural rooms tend to look procedural: furniture pushed against walls with nothing between, nothing a person left behind. `ART-REVIEW.md` fails anything that reads as a game placeholder. This is the main risk and the reason this is a spike.
3. **Shadows and light.** A moved or removed thing changes its shadow too. If the shadow falls outside the region, `verifyRenders` fails the scene. Any change to a lamp or the fire changes the light on half the room and can never pass.
4. **Renders are committed files.** Each scene needs a WebP for every viewpoint, theme and version (Room 12: twenty files). The Vercel build cannot render them. So generated rooms cannot be dailies topped up in the build, as the grid types are. The generator is a developer tool and its output is curated content.

Prior art looked at:

- **Tiny Lands** (Hyper Three Studio, 2021) is the nearest game: spot the difference on 3D dioramas with a free camera. Reviews praise differences that a change of angle reveals, and call changes of scale ("slightly different sized leaves") cheap. No scale operator here.
- **Furniture layout research** (Merrell et al. and Yu et al., both SIGGRAPH 2011) scores a layout on clearance, alignment, grouping round a focal point and access, and optimises that score. An optimiser is more than three room types need. The guidelines are still the right tests: use them as reject rules on a layout drawn from slots.
- **CC0 model kits** (Kenney's Furniture Kit, Quaternius, KayKit) are low-poly toy furniture. They would not take the house's ink line, wood ramp and tokens, they need a glTF loader in the chunk, and the design rules allow CC0 colour maps, not models. Not used.

## Decisions

Taken for this ticket. If one proves impossible, stop and report `BLOCKED` with the reason.

1. **The kit is our own, lifted from Room 12.** Move `build.ts` to `src/puzzles/scene-difference/kit/` and turn Room 12's furniture into functions of a few parameters (a bed of a given width, a cabinet of n doors, a shelf of a given run) that return the pieces and the box they fill. Room 12 is then rebuilt on the kit and must look the same. No model files, no loader.
2. **A generated room is a plan, and one component draws every plan.** A plan is data: the room type, the shell's size, and a list of placed kit pieces (`piece`, `at`, `yaw`, parameters), with the changed ones carrying their before and after. The `Scene` (`fixtures`, `changes`, `freeAir`, `viewpoints`, `limits`) is derived from the plan by a pure function and never written by hand or stored beside it. The plan's schema sits in `schema.ts` beside `sceneSchema`.
   - **An idea to test, not a decision: the plan shaped for the database (user, 2026-12-28).** The kit's pieces are components in code, and the build may store a room as rows that reference them by key. The spike is free to challenge and reshape this, and the `BLOCKED` rule above does not apply to it. Start from a flat plan: one entry per placed piece with a `piece` key, integer millimetres for `at`, whole degrees for `yaw`, and a `variant` key chosen from a fixed list the piece declares (a bed is `single` or `double`, a cabinet has `two-door` or `three-door`). No free parameters, no nesting and no lists inside an entry. A changed piece is two placements, before and after, either of which may be absent. No geometry, vertex data or three.js object is ever stored: the component rebuilds it from the row.
   - In this spike the plan stays a content file and there is no migration.
   - The note must say how the idea held up: whether fixed variants gave enough variety (a shelf that must fit a wall gap is the test case), what a piece needed that a row could not hold, whether the plan in the payload beats loading it by scene key, and the table shape the spike recommends, or why the plan should stay in code.
3. **Room types are slot grammars, with reject rules.** A type names its anchors (a hearth on the back wall's axis, a bed with its head on a side wall, a desk under the window), its wall slots and floor zones, and what may fill each. The generator fills slots from a seeded stream (`seedRng` in `_shared/generate/pipeline.ts`) and rejects a layout that breaks a rule: a walkway of at least 700 mm to the door and the bed, nothing across the window or the firebox, every seat facing the hearth or a table. Three types for the spike: a hotel bedroom, a study and a parlour.
4. **Set dressing is a slot too.** Every surface that takes things (a table top, a shelf, a night table, the mantel, the floor by a chair) is a slot for small pieces: books, a candle, a tea tray, a telephone, a key, cards, a suitcase, a clock. A room without them fails the art review, and they are also where the best differences live.
5. **Differences come from a fixed list of operators.** Each takes a placed piece and returns its before and after:
   - remove, add;
   - slide along the surface it stands on, turn about its vertical axis;
   - tilt (a picture hung crooked);
   - a change of state the piece defines (a candle burnt down, a drawer open, a book laid flat, a coverlet turned back, a rug corner turned over);
   - a count (five books become four).
   - Not allowed: scale, any change to a lamp, the fire or a window's light, and a recolour to anything but the palette's tokens.
6. **The region is computed, and holds the shadow.** A region is the union of the before and after boxes, padded, and grown along the key light's direction to take in where the shadow falls on the floor or wall. A candidate whose region then overlaps another, or fails `verifyData`, is thrown away and another operator or piece is tried.
7. **The render proof is the judge, unchanged.** The generator's loop is: plan, derive the scene, `verifyData`, render (`pnpm scenes:render`), `verifyRenders`. Only a scene that passes both is written out. Neither function is loosened for generated rooms.
8. **Viewpoints are chosen, three at most.** The opening view, then up to two close ones placed with `frameRegion`'s maths to cover the regions that are under a tap wide from the opening view. Three viewpoints is twelve renders a scene, against Room 12's twenty.
9. **Notes are written from templates.** Each operator and piece has a plain sentence for the found list ("The candle on the mantel has burnt down by half."). The generator fills it in; the curator may rewrite it in the content file.
10. **Difficulty is measured.** From the renders: the changed area from the opening view on a 358 px pane, the contrast of the change, and the operator (a removed chair is easy, a crooked picture is not). The spike proposes the formula and tries it on its rooms; it does not have to be final.
11. **A developer tool, with curated output.** `scripts/dev/gen-scene.mts <type> --seed <text> --differences <n>` writes the plan, the content file as a draft (no `publishedAt`) and the renders. Nothing runs in the build or CI. The same seed and generator version write the same files.

## Scope

**In**

- The kit (decision 1), with Room 12 rebuilt on it and re-rendered.
- The plan schema, the pure `sceneOf(plan)` derivation with unit tests, and the one shared room component, registered so a generated scene adds no component of its own to `rooms.ts`.
- Three room types and the layout reject rules (decisions 3 and 4), as pure functions with unit tests.
- The difference operators and the region computation (decisions 5 and 6), as pure functions with unit tests.
- `scripts/dev/gen-scene.mts` (decisions 7 to 11).
- **Three generated rooms**, one of each type, five to seven differences each, committed as drafts with their plans and renders, and put through the art review.
- **Yield numbers** over at least 200 seeds per room type: how many layouts the reject rules keep, how many scenes pass `verifyData`, how many pass `verifyRenders`, and which rule or check rejects the rest.
- **A research section**, "Generated rooms (T329)", added to `docs/research/three-js-set-pieces.md`: the kit's inventory, the three grammars, the yield table, the budget table (triangles, draw calls, texture memory, bytes of renders per scene, the growth of the live chunk per added scene), stills of the three rooms in both themes, the art director's verdict on each, the difficulty formula against a hand ranking of the fifteen to twenty-one differences, and a recommendation.
- **The follow-up ticket**, drafted in the same PR if the recommendation is to build. See "What the build would need".

**Out**

- Publishing any generated room, a shelf, a hub or a volume for them. The three rooms stay drafts.
- Any change to the type's tables, checker, actions, solver or proof.
- Dailies. The build cannot render (assessment 4).
- Differences that cannot be seen from the opening view. `verifyRenders` requires each region to show from there. If the spike finds that a hidden difference would make a better puzzle, say so in the note and leave it for a later ticket.
- Rooms that are not rooms: exteriors, corridors, more than one room in a scene.
- New tokens, new textures beyond Room 12's five maps, and any model file.

## Notes

- **Art review: yes**, on the three generated rooms and on rebuilt Room 12, at the three sizes and in both themes (`ART-REVIEW.md`). The comparison is Room 12 as it is on production. A generated room that reads as a showroom or a game level is NOT CLEAR. Record the verdict per room; one CLEAR room out of three is a useful result, and so is none. **The art director's verdict is enough to merge (user, 2026-12-31):** the user looks on production afterwards. Rebuilt Room 12 must be CLEAR, as it is live; a generated room that is NOT CLEAR stays an unpublished draft.
- **Five days at most.** "Generated rooms do not pass the art review, because…" is a complete result, and the kit and rebuilt Room 12 are still worth merging on their own if they pass their own checks.
- **Rebuilding Room 12 changes its hash**, so its renders must be made again in the same PR. Compare the new renders with the old by `changedBlocks` before committing them: no changed block is the aim, and any that change are listed in the report with the reason.
- **The Room 12 budget ceilings hold for every generated room** (`three-js-set-pieces.md`, "Budget"): 60,000 triangles and 150 draw calls a room at rest, 24 MB of texture a page, 150 KB a render, and the `@perf` fly's median of 16.7 ms. The generated rooms share Room 12's maps, so they add none.
- **Plans must not bloat the live chunk.** Measure the chunk with three plans in it. If a plan costs more than about 3 KB gzipped, load each plan by its scene key and not from a static map.
- **Free air.** Room 12's free-air box was drawn by hand above the furniture. Derive it from the plan (the largest box clear of every piece from the opening camera inwards), and run the seeded 2,000-move camera test of `derive.test.ts` on every generated scene.
- **Shadows are where most scenes will fail the render proof.** Measure before working round it. If the yield is poor, the choices are a larger region (decision 6), keeping changes to pieces that stand on a surface near them, or turning off the cast shadow of small dressing in both rooms. Report which was needed.
- The three rooms can be seen on the preview at `/dev/scene-difference?scene=<key>&viewpoint=<key>&version=<original|altered>` (the route is 404 only on production). If a draft cannot be opened on a solve page outside production, say so in the report and do not publish one to work round it.
- Read before writing: `scenes/room-12/model.ts` and `build.ts`, `verify.ts`, `derive.ts`, the "Spot the difference in 3D", "Room 12 in 3D" and "Round 2" sections of `three-js-set-pieces.md`, and `.claude/rules/design-system.md` ("3D rooms").

## What the build would need (for the follow-up ticket, not this one)

- **The plan in the database, referencing the kit's components (user, 2026-12-28), if the spike's note supports it; reshape it to what the note found.** As first sketched: lookup tables for the kit's piece keys and each piece's variants, seeded from the kit in code as the other lookups are (`content/lookups.ts`), so a row cannot name a piece or variant the code does not have. Child tables of `scene_difference_puzzles` for the room's shell and type, the placed pieces (`piece_index`, piece and variant FKs, `x`, `y`, `z`, `yaw` as integers) and each changed piece's before and after placement. The payload then carries the plan, the one shared component draws it, and a new room adds no code to the live chunk. Strict 3NF: no `jsonb`, no arrays, and nothing derived (boxes, regions' projections, the free-air box) is stored. The plan is not **(S)**, as both rooms already reach the client; regions and notes stay **(S)**. `puzzles:verify` keeps reading the content file, and a test proves the seeded rows give back the same plan.
- Considered and not taken: storing geometry as a voxel octree (hundreds of thousands of rows a room, and re-meshed voxels lose the crease lines, grain and curves the house style needs), and an octree for tap or collision lookup (at most 15 regions and about 100 pieces, where a plain loop is faster to write and to run).
- More room types and kit pieces, chosen from what the art review said was missing.
- A first set of published rooms (eight to twelve), each curated: the seed chosen, the notes read, the difficulty set.
- A place for them: a shelf under the 3D type, and a card still for each (`cardCrops`, `scripts/dev/make-og.ts`).
- A regeneration test, as the grid generators have (`verify-regeneration.test.ts`): a committed plan is what its seed and version produce.
- A count of the repository's growth per room, and a ceiling on it.
- End-to-end selection: a generated room's files should select `scene-difference-live.spec.ts` in `scripts/ci-changes.mts`.

## Acceptance criteria

- [ ] **AC1**: Room 12 is drawn from the kit and is unchanged to the eye.
  - _Verify (cli):_ A script compares each of Room 12's twenty new renders with the one on `main` by `changedBlocks` and prints the count of changed blocks per file. The report lists them; any that are not zero are explained.
  - _Verify (browser):_ Screenshots of Room 12 on the solve page at 1440x900 and 390x844 in both themes, beside production's.
- [ ] **AC2**: A scene is derived from a plan, and nothing in it is written by hand.
  - _Verify (cli):_ `pnpm test --project unit src/puzzles/scene-difference` passes, with tests that `sceneOf(plan)` gives the fixtures' and changes' boxes for a known plan, and that it passes `sceneSchema`.
- [ ] **AC3**: The generator is repeatable.
  - _Verify (cli):_ Run `gen-scene.mts` twice with the same type, seed and count into two folders; `diff -r` of the plans and content files prints nothing.
- [ ] **AC4**: Three generated rooms, one of each type, pass the unchanged proof.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0 with the three drafts present, and `git diff main -- src/puzzles/scene-difference/verify.ts` shows no loosened check.
- [ ] **AC5**: Every generated scene keeps the camera in free air.
  - _Verify (cli):_ The seeded 2,000-move test runs on each of the three scenes and passes.
- [ ] **AC6**: The yield is measured.
  - _Verify (cli):_ The yield run over at least 200 seeds per type prints the table; the note carries it, with the top reason for rejection at each stage.
- [ ] **AC7**: The generated rooms keep the budget.
  - _Verify (browser):_ `data-triangles` and `data-calls` on the live canvas for each room, and the `@perf` fly on `mobile-perf` against a production build, are in the note and under the ceilings.
  - _Verify (cli):_ `ls -l public/scene-difference/<key>/` shows no render over 150 KB; the note gives the bytes per scene and the live chunk's size with and without the three plans.
- [ ] **AC8**: The art director has judged each room.
  - _Verify (browser):_ The report holds, for each of the three rooms, the opening view and one close view, original and altered, at 1440x900, 1024x768 and 390x844 in Paper and Ink, each round's findings and a verdict of CLEAR or NOT CLEAR.
- [ ] **AC9**: The rooms can be seen on the PR's preview.
  - _Verify (deploy):_ Open `/dev/scene-difference?scene=<key>&viewpoint=opening&version=altered` on the preview for each of the three keys through a share link; each draws.
- [ ] **AC10**: The note ends in a recommendation, and the follow-up ticket is drafted if it is to build.
  - _Verify (cli):_ `grep -n "Generated rooms (T329)" docs/research/three-js-set-pieces.md` finds the section; the ticket index has the follow-up row or the note says why there is none.
- [ ] **AC11**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
