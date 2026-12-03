---
id: T217
title: "Spike: the mid-century desk, the frontal camera, wood textures and the phone drawing board"
milestone: M12
epic: E16
depends_on: [T214]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T217: Spike: the desk, the camera and the drawing board

## Context

T214 proved the sheets, the held hand, the previews and the props (pencil, book, pawn, bishop). Its desk was an empty grey slab seen from the side, and its reviewer named "the desk at rest" as T215's biggest risk. User review (2026-12-02): the props are good, but the desk itself must be a real mid-century modern desk, seen head-on like an architectural drawing. On phones there is no desk: a drawing board on an easel, holding puzzle slide cards, like the board Ludwig draws his crosswords on in episode 1. This spike settles the desk, the camera, the wood and the drawing board before T215 and T218 build them.

## Scope

**In**

- **The desk, modelled properly.** A Danish mid-century teak-style writing desk after the user's reference (in the main checkout at `.private/desk-reference.png`, not committed; ask the orchestrator for it if the worktree lacks it):
  - A thick, floating top that overhangs the carcass on all sides, with a visible shadow gap under it.
  - Two pedestals of three drawers each, slightly proud of the centre. Each drawer front has a recessed, routed oval finger pull. The top drawer of each pedestal has a small brass escutcheon (keyhole).
  - A recessed centre modesty panel between the pedestals.
  - Four square-section legs, tapered towards the floor and splayed outwards, with a stretcher between each pair.
  - Real parts and proportions: drawer gaps, front edges with a small radius or chamfer, no bare boxes. Drawers are separate meshes that can slide out (prove one drawer sliding, empty inside, with a visible interior and depth).
  - The T214 props (sheets, piles, pencil, book, pawn, bishop) sit on the top at the right scale.
- **The camera.** Frontal and symmetrical, like a Wes Anderson set or an architectural elevation:
  - The camera sits on the desk's centre line. No yaw and no roll, ever. The only free angle is the vertical one (pitch).
  - It is raised and looks down, so the desktop and the objects on it are what the eye reads. Lines across the desk stay horizontal; lines running into depth meet at one centre point; uprights converge slightly downwards (three-point perspective from pitch alone).
  - Studies: at least three pitches (for example 25, 40 and 55 degrees) and three focal lengths (a long, flattening lens to a moderate one), each rendered at 1280 x 800 and 1024 x 768, in Paper and Ink. Recommend one pitch and lens for the desktop view, and say whether lowering the pitch to show the drawer fronts reads well as the one allowed camera move (for T219's drawers).
  - The room behind the desk: a plain wall and floor in the house palette, framed symmetrically. No clutter.
- **Wood as a texture, not a colour.** Walnut on Paper; birch or pine on Ink (test walnut on Ink too and show why it was kept or dropped). Believable grain at the rendered size: straight-grain on the drawer fronts and top, end grain where it shows, grain direction right per part.
  - Source CC0 textures (for example Poly Haven or ambientCG) or generate them; record the source and licence in the research note. No unlicensed images.
  - Decide how wood sits with the house style: the 2 px ink silhouette and hairline creases stay (`.claude/rules/design-system.md`), and the toon look must not turn into a photoreal render. Show at least two treatments (for example texture under toon light bands, and texture with soft lighting plus the ink line) and recommend one.
  - Budget: state texture sizes, formats (KTX2 if it pays), download size and GPU memory. Aim for under 1.5 MB of wood over the wire.
- **The phone drawing board (stills and one interaction).** For widths under `sm`: a drawing board on an easel, frontal like the desk, with puzzle slide cards clipped or pinned to it (T214's sheets with their previews). Prove picking one card off the board and browsing to the next at 390 x 844, in Paper and Ink. Recommend a composition for T218. No drawers and no extras on phones.
- **Write-up.** Extend `docs/research/three-js-set-pieces.md` with a "Desk and drawing board (T217)" section: the chosen camera numbers, the wood treatment and budget, the desk model's parts, what to reuse, and the risks left for T215 and T218. Update T215's and T218's notes with the numbers.
- **Prototype code** stays under `src/app/dev/kitchen-sink/three-spike/` (rows must wrap on phones; T214's unwrapped button row broke the kitchen sink at 412px).

**Out**

- Building the Desk page (T215) and the phone board for real (T218).
- Drawer contents, locks and unlocks (T219).
- Any database change.

## Notes

- **Implementer model: Opus** (user, 2026-12-02: three.js tickets are built by an Opus agent for quality). The orchestrator spawns the implementer with `model: "opus"`.
- **Review:** a brutal art-director review (memory `brutal-art-review-for-3d`): the reviewer renders it, screenshots every study, compares the desk with the reference photo and the camera with a Wes Anderson frontal set, and returns NOT CLEAR on anything crude, with concrete fixes.
- The house style is ink, paper and one red. The wood is the one deliberate exception (user, 2026-12-02); keep everything else on tokens.
- T214's gotchas still apply (line raycast threshold 0.01, ignore click after drag, `shadow-normalBias={0.02}`, frames only while something moves).
- Visual sign-off is the agent's own, then the user reviews the preview. No human-approval criterion.

## Acceptance criteria

- [ ] **AC1**: The desk model has every part listed in Scope and reads as the reference desk.
  - _Verify (browser):_ screenshots of the desk alone, frontal, at the chosen camera in Paper and Ink at 1280px, beside the reference photo; one drawer shown slid out.
- [ ] **AC2**: The camera studies exist and one setting is recommended.
  - _Verify (code):_ the research note has the pitch and lens grid, the chosen values, and the drawer-front view at the lowered pitch; screenshot paths are listed in the report.
- [ ] **AC3**: Wood is a licensed texture, with two treatments compared and a budget stated.
  - _Verify (code):_ the research note names the source and licence, the sizes, formats and download size, and the recommended treatment; screenshots of walnut on Paper and the chosen light wood (and walnut) on Ink.
- [ ] **AC4**: The drawing board works on a phone.
  - _Verify (browser):_ at 390 x 844 in both themes, a card is picked off the board and the next card is browsed to; screenshots and an eight-frame motion strip.
- [ ] **AC5**: T215's and T218's notes carry the spike's numbers.
  - _Verify (code):_ `git diff` shows both tickets' Notes updated.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
