---
id: T322
title: "Ask for cookie consent again, so that installs can be compared by visitor: a new banner sentence, the visitor ID on install events, and the comparison in `/admin`"
milestone: M13
epic: E17
depends_on: ["T309"]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §7.7", "SPEC §7.3"]
skills: ["zod4"]
---

# T322: Ask for cookie consent again, so installs can be compared

## Context

T309 counts the installed app but leaves the visitor ID off its events. Its review found that the banner people accepted (notice version 2) covers the link they arrived by, the pages they visit and the puzzles they play, and says nothing of installing the app or comparing people by it. **The user decided on 23 December to ask everyone again** and then make the comparison.

The user also read and approved the privacy and cookies wording of T309 and T306 on 23 December.

## Scope

**In**

- The banner's question names the new use in plain words, and `NOTICE_VERSION` goes to 3, so everyone is asked once more, those who refused included. A choice made under version 2 no longer counts from then on.
- Until a visitor accepts version 3, nothing carries their ID, and an ID cookie left from version 2 is not used. What happens to that cookie follows T278's precedent for version 1 to 2: check it and say what it is.
- With consent, `install_offered`, `install_prompted`, `installed` and `app_opened` carry the visitor ID. Without it they are sent as now. The server still drops an ID that comes without a version 3 consent.
- `/admin`'s installed app panel gets back the comparison T309 designed: of consented visitors, how many ever opened the app, and their solves a visitor against everyone else's. It counts from the day of version 3 only and says so, and it marks small numbers as such.
- `/privacy` and `/cookies` say what ships, and their "last updated" date moves.
- T309's and T306's reports: AC7 becomes "read and approved by the owner, 23 December".
- SPEC §7.7 and `docs/analytics.md`.

**Out**

- Tying the prompt and morning-email events (T306) to the visitor. The user was asked about installs only.
- Any change to what is recorded without consent.

## Notes

- Read T255, T278 and T309 (with its Review section) first. The commits T309's review took the comparison out in are 1113e206, c298a004, 50d2794c and 512ea8e8: the squash is 57bcf0fe, and the implementer's design note is still in the report.
- The trail is in its busiest days. The banner must not cover the trail's button or a puzzle's controls (T304 set the first screen at 360x640), and refusing stays as easy as accepting.
- Saved offline pages (T310) carry the old page: a guest copy must not bring the old question back or read an old consent as valid.

## Acceptance criteria

- [ ] **AC1**: A visitor who accepted or refused version 2 is asked once more, and not again after answering.
  - _Verify (browser):_ a spec for each, plus a new visitor and a saved offline page.
- [ ] **AC2**: No event carries an ID before version 3 is accepted, whatever cookies are left; after it, the four install kinds do.
  - _Verify (browser):_ requests to `/api/events` read in each state.
  - _Verify (api):_ a forged body with an ID and no version 3 consent is stored without it.
- [ ] **AC3**: The panel's comparison is right against seeded events, counts from version 3 only, and marks small numbers.
  - _Verify (unit):_ the data-access test.
  - _Verify (browser):_ the panel in both themes at 1280px and 390px.
- [ ] **AC4**: The banner fits at 360x640 without covering the trail's button, and Accept and Refuse are equal in size and weight.
  - _Verify (browser):_ screenshots of `/`, `/snowed-in` and a solve page in both themes.
- [ ] **AC5**: The privacy and cookies pages match what ships.
  - _Verify (code):_ each statement checked against the code, listed in the report.
- [ ] **AC6** (deploy): On the preview the banner shows for a version 2 cookie, and a consented install event stores its ID.
  - _Verify (deploy):_ Neon `run_sql` on the preview branch, by T309's method.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
