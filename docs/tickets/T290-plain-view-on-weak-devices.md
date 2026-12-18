---
id: T290
title: "Plain view by default on devices that can't draw the 3D scene well, and a warning before choosing 3D on one"
milestone: M12
epic: E16
depends_on: [T289]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "SPEC §7.1"]
skills: []
---

# T290: Plain view by default on weak devices

## Context

User request (2026-12-18): the 3D Desk and Casebook are slow on some phones. Detect whether the device meets a minimum for the 3D scene. If it does not, show the plain view by default. If the player then chooses "3D view", tell them it is not recommended on this device before (or as) it switches, and let them go ahead.

Today the scene is withheld only when it cannot draw at all: no WebGL 2, reduced motion, a failed chunk or texture, a lost context (`lazy-scene.tsx`, `ViewSwitch`'s `sceneOnly`). The player's own choice is `flat_desk` on their settings, mirrored in a root attribute and cookie (T271) so the server renders the right view before first paint.

## Scope

**In**

- **Measure, then set the bar.** With T284's `scripts/dev/scene-load.mts` (extend it if needed), record time to first frame and frame times during a pick-up and a board turn on: the desktop project, the throttled `mobile-perf` phone, and at least two real or emulated low-end profiles (4x and 6x CPU throttle, a software or low-tier GPU). From that, choose what "meets the minimum" means, and write the numbers and the reason in the report and in SPEC §6.3.
- **The check.** Cheap signals first, read once a visit on the client: the WebGL renderer and its limits (`WEBGL_debug_renderer_info` where allowed, `MAX_TEXTURE_SIZE`, `failIfMajorPerformanceCaveat`), `navigator.hardwareConcurrency`, `navigator.deviceMemory` where present, and the screen's pixel count against DPR. If they are not decisive, a short measured probe (a few frames of a representative draw) is allowed, if it costs the player less than 150 ms and runs only once per device, with its result kept in `localStorage`. Consider an existing library for GPU tiering (for example `detect-gpu`) and say in the report why it was taken or not.
- **The default.** A player who has never chosen a view, on a device under the bar, gets the plain view. A player who has chosen gets their choice, always. That needs the server to know "has never chosen": if `flat_desk` is a plain boolean today, find the least change that tells "unset" from "chose 3D" (a nullable column is a schema change: if needed, set `migrations: true` here and follow the database rules).
- **First paint.** The view must still be right before first paint. The device check runs in the browser, so: store its verdict in a cookie the server reads, and on the first visit before any verdict, render as today and swap to plain before the scene's chunk is fetched (never draw the scene on a device that will then lose it).
- **The warning.** Choosing "3D view" on a device under the bar shows a short note in the house's voice that the 3D view may be slow on this device, with "Use 3D anyway" and "Stay in plain view". Use the house dialog or an inline note by the switch (T289's place), whichever the art review prefers. Choosing 3D anyway saves the choice; the warning does not show again for that account on that device.
- The decision is overridable for testing with a query parameter or env flag, so specs can force either verdict.

**Out**

- Making the scene faster (T291). Once T291 lands, re-run the measurement and lower the bar if the scene got faster; say so in T291's report.

## Notes

- Art review: yes, for the warning only.
- Read T231 (no size or device check withheld the desk then: this ticket changes that rule on purpose; update the SPEC line that says so), T271, T284 and `src/utils/flat-desk.ts`.
- Never treat a device as weak because of screen size alone. A fast tablet or phone must get 3D.

## Acceptance criteria

- [ ] **AC1**: The bar is set from measurements, written in the report and SPEC §6.3.
  - _Verify (cli):_ The report's table of devices and numbers, and the SPEC diff.
- [ ] **AC2**: A device under the bar, with no saved choice, gets the plain view on first visit, and the scene's chunk is never fetched.
  - _Verify (browser):_ With the forced "weak" verdict, load `/` and `/casebook` signed in; the plain view shows and the network log has no scene chunk.
- [ ] **AC3**: A device over the bar, with no saved choice, gets the 3D view as today.
  - _Verify (browser):_ With the forced "capable" verdict, the scene draws.
- [ ] **AC4**: A saved choice always wins over the verdict, either way.
  - _Verify (browser):_ A spec covers weak + chose 3D, and capable + chose plain.
- [ ] **AC5**: Choosing 3D on a weak device shows the warning; "Use 3D anyway" switches and saves; "Stay in plain view" changes nothing; the warning does not show again after "Use 3D anyway".
  - _Verify (browser):_ A spec covers each branch; screenshots of the warning at 390x844 and 1440x900, both themes.
- [ ] **AC6**: On a real phone-sized preview the default holds.
  - _Verify (deploy):_ Load the preview with the forced weak verdict and a fresh `@e2e.test` account; screenshot.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
