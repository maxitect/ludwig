---
id: T226
title: The 3D Desk survives a lost WebGL context, and stops losing it in the user's Firefox
milestone: M12
epic: E16
depends_on: [T222]
migrations: false
requires_human: true
preview: true
spec: ["SPEC §6.3"]
skills: []
---

# T226: The 3D Desk survives a lost WebGL context, and stops losing it in the user's Firefox

## Context

In the user's own Firefox (161.0.1 on macOS, Reduce motion off, account reduce-motion off), production's Desk shows only the shelves. With T222 live, `document.querySelector("[data-desk-failed]")?.dataset.deskFailed` returns `"context-lost"`, so the scene started and the WebGL context was then lost. T222 couldn't reproduce this in Firefox 161 with a fresh profile, so something in the user's setup (GPU, hardware acceleration, memory, extensions, other tabs holding contexts) makes Firefox drop the context. T222's handling treats any context loss as final: it marks the hero failed and shows the shelves for the rest of the visit.

## Scope

**In**

- **Recover from context loss.** On `webglcontextlost`, call `preventDefault()` so the browser may restore the context. On `webglcontextrestored`, rebuild what the GPU lost (textures, render targets, the rasterised sheet faces) and carry on. Fall back to the shelves only if the context isn't restored within a few seconds, or is lost again repeatedly in one visit. Apply this to both the Desk and the phone board (they share `useLazyScene` in `src/components/desk/desk-scene/lazy-scene.tsx`).
- **Find what makes the scene lose its context**, and cut the GPU load if it is the scene's own doing. Check:
  - how many WebGL contexts the page creates (the sheet-face rasteriser, previews, the scene, dev tools);
  - texture sizes and counts (wood maps, sheet faces at device pixel ratio);
  - render target and shadow map sizes;
  - whether anything calls `forceContextLoss` or disposes the renderer while it is still mounted.

  Firefox caps live contexts per page and drops the oldest. Record the numbers in the report.
- Log the loss once with a short reason to the console, and keep `data-desk-failed="context-lost"` when the fallback is final.

**Out**

- Changing the scene's art.

## Notes

- The user's Firefox profile can't be read from the agent (macOS privacy). **HUMAN step:** after the PR's preview is up, the user opens it in their Firefox (share link) and confirms the Desk draws. If it still falls back, ask them for `about:support` → Graphics (WebGL 2 driver renderer, compositing, GPU) and `about:config` `webgl.max-contexts`.
- T222's implementer drove the installed Firefox through Playwright with `channel: "moz-firefox"`; Playwright's bundled Firefox won't start on this Mac. A context loss can be forced in tests with the `WEBGL_lose_context` extension (`loseContext()` then `restoreContext()`).
- Scene specs are `@visual` (never in CI; memory `three-js-specs-not-in-ci`). A loss-and-restore check that doesn't need the scene to draw a frame may run in CI.

## Acceptance criteria

- [ ] **AC1**: After a forced loss and restore (`WEBGL_lose_context`), the Desk and the phone board draw again with the same sheets, in Chrome and Firefox.
  - _Verify (browser):_ an `@visual` spec, plus before and after screenshots.
- [ ] **AC2**: A loss that isn't restored falls back to the shelves with `data-desk-failed="context-lost"`, as now.
  - _Verify (browser):_ a spec.
- [ ] **AC3**: The report lists the page's WebGL contexts and GPU memory (textures and render targets) before and after any reduction.
  - _Verify (browser):_ numbers from a Firefox run.
- [ ] **AC4** (human): the user's Firefox draws the Desk on the PR's preview.
  - _Verify (human):_ the user confirms; recorded in the report.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints PASS.
