---
id: T308
title: "An install offer people can find: an Install button wherever the browser allows one, steps where it does not, and a place for it outside the phone menu"
milestone: M7
epic: E12
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.2", "SPEC §7.1", "SPEC §4.5"]
skills: []
---

# T308: An install offer people can find

## Context

The site is an installable app (T112, T118), and almost nobody is told. A probe of production on 2026-12-22, with headless browsers:

| Browser | Installable | What the site says about it |
|---|---|---|
| Chrome, desktop | yes: manifest valid, no installability errors | nothing, on any page |
| Chrome, Android (Pixel 7) | yes, the same | nothing, on any page or in the menu |
| Safari, iPhone | yes, through Share | one line inside the menu sheet, on no page |

The only offer is `InstallHint` (`src/components/shell/install-hint.tsx`): iOS Safari only, shown inside the mobile nav sheet, so a player sees it only if they open the menu. On Android and desktop the site relies on the browser's own install icon, which few people notice. Chromium browsers fire `beforeinstallprompt`, which lets a page show its own Install button; the site does not listen for it.

T306 listed "the installed app, offered at a better moment" as one hook to weigh. That part moves here; T306 keeps the rest.

## Scope

**In**

- **Design note first**, at the top of the report: each place the offer appears, on which browsers, how often, and what stops it nagging. Then build.
- **One component that knows what this browser can do**, replacing `InstallHint`'s iOS-only check. Four cases:
  - **A prompt is available** (Chrome, Edge, Samsung Internet and other Chromium browsers, on Android and desktop): keep the `beforeinstallprompt` event and show an **Install** button that calls its `prompt()`. Hide the offer once `appinstalled` fires or the prompt is accepted.
  - **iPhone and iPad:** the steps in words, with the Share glyph drawn inline: Share, then Add to Home Screen. Safari today; check whether Chrome, Edge and Firefox on iOS 16.4 and later offer Add to Home Screen from their own share menus and, where they do, show their steps too.
  - **Safari on a Mac:** File, then Add to Dock.
  - **Anything else** (Firefox on desktop, in-app browsers): no offer.
  - **Already installed** (standalone display mode): no offer anywhere.
- **Where it appears:**
  - **The solved footer, once.** After a player's first solve on this device, one quiet line: what installing gives them (the puzzles on the home screen, full screen, and offline once T310 lands) and the Install button or the steps. It follows T306's limits if T306 has merged (one prompt a page, one new prompt a day, dismissed for good); if not, apply the same three rules to this one line and note it for T306.
  - **The menu and the footer, always.** "Install the app" as an ordinary item in the mobile nav sheet (where the iOS hint is now) and in the site footer, on every browser that has an offer. It is a link or a button, not a banner, and is not dismissible: it is navigation.
  - **The About page:** a short "Install" section with the steps for each browser, shown to everyone, so it can be linked to.
- **A richer install dialog.** Add `id`, and `screenshots` (at least one `form_factor: "narrow"` and one `"wide"`) to `src/app/manifest.ts`: with them Chrome shows its full install sheet with pictures and the description, not the small bar. The screenshots are real captures of the Collection and a solve page in Ink, made by a script in `scripts/dev/` beside `make-splash.ts`, kept in `public/screenshots/`.
- **Nothing before a solve.** No banner, modal or toast on arrival, and nothing over a puzzle. The cookie notice is the only thing allowed on a first screen.
- Kitchen sink (`/dev/kitchen-sink`) shows the component in each of its states.
- SPEC §6.2 "Install hint" rewritten for the above; §7.1 gains the manifest fields.

**Out**

- Counting offers, installs and app use: T309, which builds on this ticket's events.
- Offline play: T310.
- Web push, and a native app (SPEC §10, decision 7).
- Calling `prompt()` without a press. The browser requires a user gesture, and the offer must be the player's choice.

## Notes

- `beforeinstallprompt` fires once per page load, early, and only on Chromium. Catch it at the root (a small client component in the root layout, or a module-level listener) and keep it in a store the offer reads: a listener inside the solved footer mounts too late. Call `preventDefault()` on it, or Android Chrome shows its own bar as well.
- The event is not in TypeScript's DOM types. Do not use `any`; ask before adding a type for it, as CLAUDE.md requires (`InstallHint` already narrows `navigator.standalone` inline, which is the pattern to follow).
- Headless Chromium never fires `beforeinstallprompt`. Tests dispatch a synthetic event with a stubbed `prompt()`; the real thing is checked by hand on the preview on an Android phone and a desktop Chrome, and through CDP's `Page.getInstallabilityErrors`, which must stay empty.
- The dismissal key for the footer line goes through the browser-storage test (`src/config/browser-storage.ts`).
- The solved footer must not grow or shift (SPEC §4.5): the line takes a reserved place or replaces one.
- No offer on a trail step's footer, which already carries the case-file line.
- Design tokens only, no rounded corners. The Share glyph is drawn to match `lucide`'s weight, or is `lucide`'s own `Share` icon if it reads as iOS's.

## Acceptance criteria

- [ ] **AC1**: The design note lists each placement, the browsers it shows on, its trigger and its limit.
  - _Verify (cli):_ first section of `docs/tickets/reports/T308.md`.
- [ ] **AC2**: With a prompt available, the Install button appears in the menu, the footer and (after a first solve) the solved footer; pressing it calls the browser's prompt; after `appinstalled` every offer is gone.
  - _Verify (browser):_ a spec dispatches a synthetic `beforeinstallprompt` with a spied `prompt()`, checks each placement, presses, expects one call, dispatches `appinstalled` and expects no offer.
- [ ] **AC3**: iPhone Safari shows the steps in the same three places; Safari on a Mac shows its own; Firefox on desktop shows none; standalone mode shows none anywhere.
  - _Verify (browser):_ a spec per case with the user agent and `display-mode` emulated, on the `iphone` and `desktop` projects.
  - _Verify (unit):_ the function that classifies the browser, over real user-agent strings for each case, including Chrome, Edge and Firefox on iOS.
- [ ] **AC4**: Nothing about installing appears before a first solve except the menu item, the footer link and the About section; the solved-footer line appears once, obeys the limits, and stays dismissed.
  - _Verify (browser):_ fresh context: landing, Collection and a solve page before solving show no line; solve, see it; dismiss, solve another, reload: it stays gone. CLS on the solved footer under 0.01.
- [ ] **AC5**: The manifest is valid, carries `id` and both kinds of screenshot, and the site is still installable.
  - _Verify (deploy):_ on the preview, CDP `Page.getAppManifest` reports no errors and `Page.getInstallabilityErrors` is empty; the screenshot URLs answer 200 with the stated sizes.
- [ ] **AC6**: The offer looks right in every state.
  - _Verify (browser):_ screenshots of each placement in both themes at 1280px and 390px, and of the kitchen sink states.
- [ ] **AC7** (owner, on the preview): Chrome on an Android phone and Chrome on a desktop show the full install sheet with screenshots from the Install button, and an iPhone shows the steps.
  - _Verify (deploy):_ the implementer checks desktop Chrome through a share link and records it; the phone checks are the owner's review of the preview, not a gate.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
