---
id: T275
title: "Share the closed case: a spoiler-free Share on the finished Snowed-In case file, with its own tagged link (merge before the last step opens)"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4", "SPEC §7.7"]
skills: []
---

# T275: Share the closed case

## Context

A step of the Snowed-In Case already has Share on its solved footer (T252), leading to the trail's landing. The moment a player is most likely to post is the end, when the case file is stamped CLOSED, and nothing there can be shared. Step 1 opens on 20 December; this must be merged before the last step opens (`stepReleaseDate` of the final step in `src/config/trail.ts`).

Read `src/components/trail/case-file.tsx`, `src/app/(app)/snowed-in/page.tsx`, `src/components/puzzle/share-button.tsx`, `src/utils/share-text.ts`, `src/config/go-tags.ts` and `.claude/rules/` for the trail first.

## Scope

**In**

- **A Share button on the closed case file**, shown only once the case is closed for this player (the report has its closing text and the CLOSED stamp).
- **What it shares**, one fact per line, then a link:
  - the case's title and that it is closed;
  - how many steps the player solved;
  - nothing else. **Never the culprit, a fact from the report, the closing text or any answer.**
- **The link** is `/go/share-trail?to=/snowed-in`. Add `share-trail` to `GO_TAGS`. The landing's existing Open Graph card is the preview.
- **Behaviour** matches `ShareButton`: the share sheet where there is one, the clipboard elsewhere, with the same status line. Reuse its sharing code; extract the shared part only if both callers need it.
- **Counting.** The `shared` event takes a puzzle, and a case is not one. Do not send an event and do not change the trigger. The share is counted by views of `/go/share-trail` in Web Analytics. Add the query to `docs/analytics.md` beside the other tags.
- The same button on the Desk's Snowed-In case file once closed, if that surface shows the closed report (T239). If it only links to `/snowed-in`, leave it.
- SPEC §4 for the button, §7.7 for the tag.

**Out**

- A share image of the finished report. The report's text is the spoiler.
- Per-step share cards. A step's share leads to the landing, whose card already appears.
- Any change to what an unreleased step sends to the client.

## Notes

- **Spoilers are the whole risk.** The share text is built from the step count only. It must not be built from, or beside, any string that holds a fact or the closing text, so a later change cannot leak one into it.
- A change to the trail runs the `trail` CI runner with the trail released.
- The closing text is fetched and can fail (`closingFailed`). The button shows when the case is closed, whether or not the text arrived.

## Acceptance criteria

- [ ] **AC1**: A player who has closed the case sees Share on the case file, and a player who has not does not.
  - _Verify (browser):_ with the trail released locally, solve every step as an `@e2e.test` account, open `/snowed-in` and expect the button; with one step unsolved, expect none. Screenshots in both themes at 1280px and 390px.
- [ ] **AC2**: The shared text holds the title, "closed" and the step count, and nothing from the report.
  - _Verify (cli):_ a unit test builds the text and asserts its exact lines, and asserts it contains none of the seeded facts or the closing text.
- [ ] **AC3**: The link forwards to `/snowed-in` through `/go/share-trail`.
  - _Verify (browser):_ open the shared URL and land on `/snowed-in`; `/go/not-a-tag` still 404s.
- [ ] **AC4**: No event is sent and the `events` trigger is unchanged.
  - _Verify (browser):_ pressing Share makes no request to `/api/events`.
  - _Verify (cli):_ the diff holds no migration.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass, including the trail runner.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0; the `trail` E2E job is green on the PR.
