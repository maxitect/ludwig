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

## Acceptance criteria

- [ ] **AC1**: The user's decision on the hand-off and the page method is written in this ticket and in the research note's "The Casebook (T235)" section.
  - _Verify (code):_ Read both.
- [ ] **AC2**: T249 and T250 reflect the decision.
  - _Verify (code):_ Read their Scope.
