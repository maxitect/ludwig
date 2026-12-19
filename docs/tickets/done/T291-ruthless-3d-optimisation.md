---
id: T291
title: "A ruthless optimisation of the 3D Desk and Casebook: much faster to first frame and every frame, with no loss of detail (perf review and art review)"
milestone: M12
epic: E16
depends_on: [T287, T288, T289, T290]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "SPEC §7.1"]
skills: []
---

# T291: A ruthless optimisation of the 3D scenes

## Context

User request (2026-12-18): the 3D Desk and Casebook are still too slow, after T284 made the scene arrive sooner. They must be much faster, both to the first frame and in every interaction, without giving up quality or detail. Newer libraries, browser features or techniques are welcome where they help. Every place milliseconds are wasted is to be found and removed.

This is the first ticket with a **performance review** (`docs/tickets/PERF-REVIEW.md`): a pedantic reviewer who reads traces frame by frame, alongside the art director, who checks nothing got poorer. It is a three.js ticket: Opus implementer.

## Scope

**In**

- **Baseline.** Extend T284's `scripts/dev/scene-load.mts` so it also records: frame times (p50, p95, max) and long tasks during a scripted session (load, pick up a card, browse three cards, put it down, open and close a drawer, turn the easel's board, open the Casebook and turn three pages), `renderer.info` (draw calls, triangles, programs, textures, geometries) at rest and at peak, JS heap at rest after the session, and the scene chunk's size (raw and gzip). Run it on `main` on desktop, the throttled `mobile-perf` phone, and a 6x CPU-throttle profile, cold and warm. That is the before table.
- **Traces.** A Chrome performance trace of the first load and of the scripted session, on desktop and the throttled phone, saved under `.verification/T291/`.
- **Find the waste.** Go through every question in PERF-REVIEW.md §How step 3 for `src/components/desk/desk-scene/`, `src/components/casebook/` and `src/components/three/` (or wherever the scenes live), and list each finding with its cost in ms or MB before fixing anything. Then fix, biggest first.
- **Look beyond the code we have.** Check current practice and say in the report, for each, whether it was adopted and why: on-demand rendering and `invalidate`; `renderer.compileAsync` / shader warm-up; KTX2 textures and `initTexture` ahead of use; instancing or merging repeated meshes (cards, sheets, drawer parts); `OffscreenCanvas` or a worker for canvas textures (`sheet-art.ts`); drei's `PerformanceMonitor` and adaptive DPR; BVH raycasting (`three-mesh-bvh`) for picking; three.js's `WebGPURenderer` with WebGL 2 fallback; trimming what the scene chunk imports (tree-shaking `three/examples`, splitting the Casebook from the Desk); preloading the chunk and textures earlier, and caching them across visits.
- **Targets**, all against the before table on the same machine and project:
  - time to the scene's first frame at least 40% lower on the throttled phone, cold and warm;
  - p95 frame time during the scripted session at or under 16.7 ms on desktop and at or under 33 ms on the throttled phone;
  - no frames rendered while the scene is idle;
  - no shader program compiled after the first frame;
  - no number in the table worse on any project or cache state.
  If a target cannot be met without losing detail, stop at the best that keeps the detail and say in the report what it would cost to go further.
- **Keep it measured.** A `@perf` spec (on `mobile-perf`, local only like the gears one) that fails if time to first frame or p95 frame time regresses past the new numbers plus 15%.
- Re-run T290's device measurement with the faster scene and lower its bar if the numbers allow; record it.

**Out**

- Changing what the scenes show or how they behave (no removing props, detail, shadows or motion to buy speed unless the art review agrees the player cannot see the difference).
- The 2D plain views.

## Notes

- **Perf review: yes. Art review: yes.** Both must be CLEAR. The art director compares screenshots before and after at every size and state; any visible loss is NOT CLEAR.
- Read T215, T222, T249, T250 and T284's reports and SPEC §7.1.1 (three.js stays out of the precache; if caching the chunk is the right call, change the SPEC in this PR with the reason).
- Use Context7 for the current three.js, R3F and drei APIs before writing against them; the installed versions are in `package.json`.
- Big enough to split: if the findings list is long, the implementer may propose splitting it into stacked PRs (load, frames, memory) with the orchestrator, each with its own before and after.

## Acceptance criteria

- [ ] **AC1**: The before table, the traces and the ranked findings list (each with its measured cost) are in the report before any fix.
  - _Verify (cli):_ The report's Baseline section and `.verification/T291/` traces.
- [ ] **AC2**: The targets in Scope are met, or the report shows the best reached with detail kept and what the rest would cost.
  - _Verify (cli):_ The after table beside the before table, same machine, same script.
- [ ] **AC3**: The scene renders no frames while idle and compiles no shader after its first frame.
  - _Verify (browser):_ A check reading `renderer.info.render.frame` across 2 s idle, and `renderer.info.programs.length` after the first frame and after the session.
- [ ] **AC4**: Nothing looks poorer.
  - _Verify (browser):_ Before-and-after screenshots at 1440x900, 1024x768 and 390x844, Paper and Ink, in every state of the scripted session; the art review is CLEAR.
- [ ] **AC5**: The perf review is CLEAR.
  - _Verify (cli):_ The report's Review section.
- [ ] **AC6**: The `@perf` regression spec passes locally.
  - _Verify (cli):_ `pnpm test:e2e:visual` against `pnpm start`, its line in the report.
- [ ] **AC7**: The speed holds on the PR's preview.
  - _Verify (deploy):_ The load script run against the preview URL on the throttled phone profile.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass, with the desk and Casebook visual specs in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
