---
id: T260
title: 3D spot the difference fits on one screen, with one feedback line, Check and Reset by the title, and a two-finger orbit on touch
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: true
preview: true
spec: ["SPEC §4", "SPEC §6.3"]
skills: []
---

# T260: 3D spot the difference fits on one screen, with one feedback line, Check and Reset by the title, and a two-finger orbit on touch

**Art review: yes** (docs/tickets/ART-REVIEW.md). Merge before 22 December, when Room 12 in 3D opens as step 3 of the trail. This is a game screen, not an article: the reviewer judges the page as a whole at every width, not only the scene.

## Context

User feedback on the trail preview after T259 (2026-12-11). On `/puzzles/scene-difference/room-12-3d`, the solved page at 1440 is about 2,300 px tall:

- trail lead-in;
- back link;
- title;
- controls hint;
- two panes;
- a status line under the left pane;
- the camera pads under the right pane;
- seven evidence notes stacked one under another;
- Check and Reset at the very bottom;
- the solved footer.

Check and Reset are hard to find once the notes pile up. Two places print feedback. On phones the page scrolls, and scrolling fights the scene, because a touch on a pane moves the camera. The camera buttons are off screen while you play, so there is no way to orbit on touch.

## Scope

**In**

- **One screen, no page scroll while playing,** at 1440×900, 1280×800, 1024×768, 390×844 and 360×780, from arrival to the last difference found. The solved footer may sit below the fold once solved, but it must be reachable without scrolling past a long list.
- **Check and Reset beside the title,** in line with it on desktop, and in the same top bar on phones, above the panes. They are never pushed down by the notes.
- **One feedback line.** The status line under the left pane and the message under Check become one place. That place keeps the "Found n of 7" count, a found difference's note, and what a failed check says is missing. Pick the position that stays in view and say why in the report.
- **"Back to the whole room" prints nothing.** It is a camera reset, not a move or a find. It must not write "Back to the whole room." into the feedback line or the live region. Its accessible name stays.
- **The camera pads move into the left column under the left pane,** where the status text sits now, so they sit under the pane they drive and the right column stops growing.
- **The evidence notes stop stacking down the page.** Fold them into a compact list that fits the screen, for example a numbered strip that shows the latest note and opens the rest on demand, or a short scroller of its own. Every note stays readable and reachable by keyboard and screen reader.
- **The trail lead-in above the back link** ("Room 12 as the night porter last saw it at ten, and as it was found on Christmas morning. Find what changed.") goes. Either fold it into the brief or the hint, or drop it on this step. It must not sit above the back link as a stray line. This is `TrailLeadIn` (T179 and T194); change it only for this page or for every scene-difference step, not for the other trail steps.
- **Phones:**
  - Everything fits in one screen: panes, the feedback line, Check and Reset.
  - The hint folds to one line once the player has touched a pane. T259 kept it open so the panes don't move under a finger, so fold it without shifting the panes: reserve its height, or fold it only between touches.
  - **Two-finger swipe orbits** the camera on touch: two fingers moving together turn it, while pinch still zooms and one finger still pans. Tell the two apart by whether the distance between the fingers changes. Honour reduced motion as the other moves do.
  - The on-screen pads stay for players who want them, but no move needs them.
- **The controls hint** names the two-finger turn on touch.
- **SPEC §6.3** ("The 3D board") describes the one-screen layout, the single feedback line and the two-finger orbit. Edit §4 only if the shared solve chrome changes.

**Out**

- New differences, room art or camera limits (T245, T257).
- The engraving version of spot the difference (`room-12`, 2D), unless the shared chrome change touches it. Then check it still fits.
- The solved footer's own design (T122, T204, T252), beyond letting it sit below the fold.

## Notes

- Files: `src/puzzles/scene-difference/solver.tsx`, `camera-controls.tsx`, `derive.ts` (`cameraSteps`), and the shared `SolveChrome` if Check and Reset move there. The trail lead-in is in `src/components/trail/`.
- **Keep taking screenshots as you work,** at every width above, in Paper and Ink, at arrival, mid-game with four notes found, and solved. Put them in `.verification/T260/` with the page height in the file name. The user asked for the page to be tight; a screenshot of every change is the evidence.
- T246's first-tap bug: a lead-in that folds after the first tap moved the panes under a finger. Nothing may move the panes during a gesture.
- Scene-interaction e2e specs are `@visual` (never in CI). Pure gesture classification (two fingers: pinch or swipe) gets a unit test.
- Budget stays within T257's: 79,310 tris / 185 draws, fly median 16.7 ms.

## Acceptance criteria

- [ ] **AC1**: The page does not scroll while playing, at 1440×900, 1280×800, 1024×768, 390×844 and 360×780, in both themes, from arrival to seven of seven found.
  - _Verify (browser):_ a `@visual` spec asserts `document.scrollingElement.scrollHeight <= innerHeight` at arrival, with four found and with seven found (before the solved footer appears), at each size. Screenshots in `.verification/T260/`.
- [ ] **AC2**: Check and Reset sit beside the title on desktop and in the top bar on phones, above the panes, at every size and with any number of notes.
  - _Verify (browser):_ the spec asserts the buttons' boxes are above the panes' top edge and inside the viewport, with zero and seven notes.
- [ ] **AC3**: All feedback appears in one place. Pressing "Back to the whole room" writes nothing to it or to the live region.
  - _Verify (browser):_ the spec finds one feedback element, checks the found-difference note and a failed check both land there, and checks its text and the live region are unchanged after pressing the button.
- [ ] **AC4**: The camera pads are in the left column under the left pane. The evidence notes take a fixed, compact height and are all reachable by keyboard.
  - _Verify (browser):_ box assertions in the spec, plus Tab through the notes with seven found.
- [ ] **AC5**: The trail lead-in no longer appears above the back link on this page, and other trail steps keep their lead-ins.
  - _Verify (browser):_ step 3 shows no lead-in line above the back link; step 1 still shows its lead-in.
- [ ] **AC6**: On touch, two fingers moving together orbit the camera, a pinch zooms and one finger pans. The hint says so.
  - _Verify (unit + browser):_ a unit test classifies two-pointer traces (parallel swipe goes to orbit, spread or squeeze goes to zoom). The `@visual` mobile spec sends CDP two-finger touches and asserts the camera's azimuth changed and its distance didn't.
- [ ] **AC7** (art review): The page reads as a game screen at every size, tight and aligned, with nothing stray.
  - _Verify (browser):_ the reviewer judges the screenshots from AC1 at 2× in both themes.
- [ ] **AC8**: The behaviour holds on the PR's preview with Room 12 released.
  - _Verify (deploy):_ run the specs against the preview (branch-scoped release as in T259), then set the release date back.
- [ ] **AC9** (human): The user signs off the room on a preview with Room 12 released, from a fresh share link the orchestrator sends before merge.
  - _Verify (deploy):_ the user's OK on the preview link, recorded in the report.
- [ ] **AC10**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
