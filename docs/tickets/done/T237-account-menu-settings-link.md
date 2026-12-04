---
id: T237
title: "A Settings item in the account menu"
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §4"]
skills: []
---

# T237: A Settings item in the account menu

## Context

User request (2026-12-03): there is no way to reach `/settings` from the site's chrome. The only link to it is on `/unsubscribed`. A signed-in player who opens their name in the header (the account menu, `src/components/shell/account-dropdown.tsx`) sees the Paper/Ink theme choice and Sign out, and nothing else. The menu should take them to Settings.

## Scope

**In**

- A "Settings" item in `AccountDropdown`, between the theme radio group and Sign out, that navigates to `/settings`. Use `DropdownMenuItem asChild` wrapping a Next `Link` with `prefetch={false}` (T172: no prefetch from chrome links). Keyboard: reachable with the arrow keys, Enter opens it, and the menu closes on navigation.
- The item marks itself current (`aria-current="page"`) while on `/settings`, if that is simple to do from the client; otherwise leave it out and say so in the report.
- Works wherever the account menu shows: desktop header, phones and tablets (the account menu sits in the bar at every width; check it is not hidden behind the mobile nav sheet).
- Update SPEC's navigation paragraph (§3, "the account menu on the right") to say what the account menu holds: theme, Settings, Sign out.

**Out**

- Changes to the Settings page itself (T065).
- A Settings link for signed-out visitors: `/settings` is signed-in only, and the guest menu (`guest-menu.tsx`) stays as it is.
- A link in the footer or the mobile nav sheet.

## Notes

- The dropdown is loaded after hydration through `Deferred` (`account-menu.tsx`); the fallback is only the button, so no server markup changes.
- Restyled shadcn components only; tokens only (`.claude/rules/design-system.md`).
- If the shell has an e2e spec covering the account menu (search `e2e/` for `Sign out` or the account button), extend it rather than adding a new file.

## Acceptance criteria

- [ ] **AC1**: Signed in, opening the account menu shows Settings between the theme choice and Sign out, and choosing it lands on `/settings`.
  - _Verify (browser):_ Playwright: sign in, open the menu, click Settings, expect the URL `/settings` and its heading. Screenshots of the open menu in both themes at 1280px and 390px.
- [ ] **AC2**: Keyboard only: open the menu, arrow to Settings, press Enter, land on `/settings`; the menu is closed.
  - _Verify (browser):_ Playwright keyboard run.
- [ ] **AC3**: An e2e test covers AC1 and runs in CI.
  - _Verify (cli):_ The spec name and a passing run.
- [ ] **AC4**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ AC1 on the preview with an `@e2e.test` account.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
