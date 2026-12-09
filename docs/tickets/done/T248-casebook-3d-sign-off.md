---
id: T248
title: "Sign-off: the user confirms the Casebook's hand-off and page method on T235's preview"
milestone: M12
epic: E16
depends_on: [T235]
migrations: false
requires_human: true
preview: false
spec: ["docs/research/three-js-set-pieces.md"]
skills: []
---

# T248: Sign-off on the 3D Casebook

## Context

T235 (spike, "The Casebook (T235)" in `docs/research/three-js-set-pieces.md`) recommends handing the open book from the Desk's canvas to `/casebook`'s own canvas by its last frame (not one persistent canvas), and pages that are real DOM laid over the spread, drawn into textures only while a leaf turns. Nothing is built until the user has seen it.

## Scope

**In**

- The user opens T235's preview, `/dev/kitchen-sink` → "Three.js set pieces" → `casebook-book`, at a desktop size and on a phone, presses the book, turns the pages by pointer, touch and keyboard, selects some text on a page, and uses "Direct visit" and "Scrub".
- The user's answers, recorded in this ticket and the research note: the hand-off (A, the recommendation, or B), the page method, the book's look (cover, label, red, the step at the gutter), the portrait slide, and whether the book comes to the easel at all (T247, T232's build ticket, keeps it off under T218's "no extras on phones"; ask once T247's direction is confirmed) and, if it does, where it stands beside the plan chest.
- Any change the user asks for is folded into T249 or T250 before they start.

**Out**

- Building anything (T249, T250).

## Notes

- The orchestrator asks; an agent never answers for the user.

## The user's answers (2026-12-04)

The user reviewed T235's preview on 2026-12-04 and answered:

1. **Hand-off: B, one continuous canvas**, overturning the spike's recommendation A. In the user's words: "one continuous canvas would be best (so the casebook tab simply opens the desk with casebook open basically)". `/casebook` is the Desk's scene with the Casebook already picked up and open; going from the Desk to the Casebook is the same canvas animating, with no last-frame hand-off. A direct visit to `/casebook` shows the desk with the book already open, no animation.
2. **Pages: real DOM text laid over the spread** (the recommendation), kept, with a bug to fix. In Firefox (fine in Chrome), once a page turn finishes and the spread settles, the pages' text and graphics disappear: only the rule lines, a red underline and a few fragments of glyphs stay visible, on both pages, although a browser screenshot of the page shows everything present. The user: "keep as real text overlaid is the preferred option but it needs to ensure that it is on top and visible to avoid the bug".
3. **The book's look** (cover, label, red, the step at the gutter): approved as it is.
4. **The portrait slide**, one page at a time: approved as it is.
5. **The Casebook at the easel: yes**, standing on the floor beside the plan chest (T247's direction, which the user confirmed the same day). The Christmas parcels' place at the easel is still the user's call (likely the other side of the chest), so the book takes the side the parcels do not; see T247.

Folded in: T249 builds the shared stage (one layout, one canvas for the Desk and `/casebook`), the book open in it, the pages and the Firefox fix; T250 puts the closed book on the Desk and beside the chest and animates between the two URLs in that canvas. The research note's "The Casebook (T235)" section has the same answers under "User sign-off (T248)".

## Acceptance criteria

- [x] **AC1**: The user's decision on the hand-off and the page method is written in this ticket and in the research note's "The Casebook (T235)" section.
  - _Verify (code):_ Read both.
- [x] **AC2**: T249 and T250 reflect the decision.
  - _Verify (code):_ Read their Scope.
