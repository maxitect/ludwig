---
id: T288
title: "The easel's Previous and Next board arrows jump on press: they drop towards the middle of the screen for a frame and spring back"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3"]
skills: []
---

# T288: The easel's board arrows jump on press

## Context

User report (2026-12-18, second report): on the easel (portrait screens), the round Previous board and Next board buttons either side of the board drop towards the middle of the page when pressed, then settle back to the middle of the board's edge. It lasts an instant but is very noticeable. The user believes an earlier ticket tried to fix this and it did not work, so **reproduce it first, prove the cause with frames, and prove the fix the same way.** A fix that only looks right in a still screenshot is not a fix.

The buttons are in `board-hero.tsx` (`aria-label="Previous board"` / `"Next board"`): absolutely placed with `-translate-y-1/2`, `top` and `left`/`right` from `boardSides(anchors)`. Two suspects, neither confirmed:

1. **The press style overrides the centring.** The `secondary` button has `active:translate-x-[3px] active:translate-y-[3px]` and transitions `translate`. In Tailwind 4 both `-translate-y-1/2` and `active:translate-y-[3px]` set the same `translate` property, so on press the button loses its −50% and moves down by half its height, then animates back.
2. **The anchors fall back while the board turns.** `boardSides` returns the hero's side middles (`[0, 50]`, `[100, 50]`) until the scene publishes `board-left` / `board-right` anchors. If the turn clears or rewrites `anchors` for a frame, the buttons jump to 50% of the hero and back.

It may be both. Find out which by recording it.

This is a three.js-adjacent ticket (the anchors come from the scene): Opus implementer.

## Scope

**In**

- **Reproduce with frames.** On 390x844 and 768x1024 touch emulation, and on a desktop pointer at a portrait window, press each arrow (pointer down, hold, release) and record the buttons' bounding boxes every animation frame from pointerdown to 500 ms after the turn settles (a `requestAnimationFrame` sampler in the page, or a Playwright video at full frame rate). Put the before numbers or frames in the report.
- Fix the cause(s) so the arrows do not move on press, release or turn, other than the house's 3px press offset, which must still happen if the other buttons have it.
- Check the same pattern anywhere else a `Button` is centred with a translate (grep for `translate-` on `Button` and on elements using `buttonVariants`) and fix those that jump the same way.
- A spec (tagged `@visual` and guarded like `desk-board`, since it waits on the scene) that samples the arrows' boxes per frame through a press and a turn and fails if either moves more than 4px from its rest position.

**Out**

- Moving or restyling the arrows.

## Notes

- Art review: no.
- Search the done tickets and git history (`git log -S"Previous board"`, T218, T231, T247 reports) for the earlier attempt and say in the report what it changed and why it did not hold.

## Acceptance criteria

- [ ] **AC1**: The cause is shown, not guessed: the report has the per-frame positions (or frames) of the arrows before the fix and names which suspect, or what else, moved them.
  - _Verify (browser):_ The sampler's output on `main` shows the jump.
- [ ] **AC2**: Pressing and releasing either arrow, and the board turning, moves neither arrow more than 4px at any frame, at 390x844, 412x915 and 768x1024, by touch and by mouse.
  - _Verify (browser):_ The same sampler on the branch; the new spec passes.
- [ ] **AC3**: Any other translated button found by the grep no longer jumps on press, or the report says none was found.
  - _Verify (cli):_ The grep and its result are in the report.
- [ ] **AC4**: The fix holds on the PR's preview on a phone-sized viewport.
  - _Verify (deploy):_ The sampler run against the preview URL.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass, with `desk-board` in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
