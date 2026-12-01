---
id: T194
title: Trail theme pass: every word a trail player sees fits the snowed-in hotel and the plot
milestone: M9
epic: E13
depends_on: [T182, T183, T184]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.6", "SPEC §5.1", "SPEC §5.3", "PLAN §5.4"]
skills: []
---

# T194: Trail theme pass: every word a trail player sees fits the snowed-in hotel and the plot

## Context

The user's standard for the Snowed-In Case (2026-11-30): every puzzle must be completely on point with the theme and the plot, and mediocre is not accepted. T184's review found that the rota solver's fixed labels come from the show's building-site rota ("Site rule", "Site log", "Supervisor", "The supervisor's count does not hold", "Work zones"), which reads wrong on a hotel's night rota (`content/rota/the-night-rota.ts`). Other solvers in the trail probably carry fixed copy written for their library setting. The design is in `docs/research/snowed-in-case.md`.

## Scope

**In**

- An audit of every string a player sees on the six trail steps and the `/snowed-in` landing, signed in and signed out, before and after solving, on desktop and phone: section titles, clue labels, check and failure messages, status lines, aria labels and announcements, stamps and summing-ups. Covers acrostic, caesar, spot-difference, gear-train, reverse-chess, rota, and accusation once T185's content exists (audit its solver copy now). Record each string, where it comes from (solver code or content), and whether it fits, in `docs/research/trail-theme-audit.md`.
- Fix every string that doesn't fit. Rota first: its clue-kind labels and broken messages (`src/puzzles/rota/solver.tsx`), the "Work zones" label (`board.tsx`), and any other site wording, so the night rota reads as a hotel's staff rota. Library puzzles keep their current wording.
- Brief, clue and excuse text in the six trail content files where the audit finds it flat or off-plot.
- A lead-in for step 6 (the night rota) in `LEAD_INS`, shown beside the step on `/snowed-in` and on its solve page like steps 1 to 5 (user decision, 2026-11-30). It must add to the rota's brief, not repeat it.

**Out**

- Landing layout changes (T179's design).
- Accusation content (T185).

## Notes

- Choose the setting-aware mechanism with the least weight. Possible approaches are a per-puzzle wording field in content, or wording keyed off the trail volume. If it needs a new column, this becomes a migration ticket; say so in the report and serialise it.
- Keep the voice of the existing trail copy (T180's lead-ins, T187's teaser): period, dry and specific to the hotel. Read the design doc's cast and setting first.
- Solutions never reach the client: changing copy must not move any (S) column into the payload.
- Release the trail locally by passing `TRAIL_AIR_DATE` in the shell to `db:seed` (it doesn't read `.env.local`), and reseed without it afterwards.

## Acceptance criteria

- [ ] **AC1**: `docs/research/trail-theme-audit.md` lists every player-visible string on the six trail steps and the landing, with its source and a fits / fixed verdict.
  - _Verify (code):_ The file exists, and each step section covers solver chrome and content strings.
- [ ] **AC2**: The night rota shows no building-site wording anywhere: labels, broken-clue messages, aria labels or announcements. Library rotas are unchanged.
  - _Verify (browser):_ Release the trail locally, open `/puzzles/rota/the-night-rota`, break each clue kind, and solve it. Open a library rota and confirm its site wording is as before. Take screenshots in both themes at 1280px and 390px.
  - _Verify (cli):_ grep the rendered night-rota HTML for `site|supervisor|work zone` (case-insensitive); it returns nothing.
- [ ] **AC3**: Every string the audit marks as not fitting is fixed. Each step was read start to finish, solved and failed in the browser, as a player would meet it.
  - _Verify (browser):_ Walk all six steps on desktop and phone, with screenshots per step in `.verification/T194/`.
- [ ] **AC4**: Step 6 has a lead-in on the landing and on its solve page, in the same voice as steps 1 to 5, and it doesn't repeat the brief.
  - _Verify (browser):_ With the trail released, `/snowed-in` shows a lead-in beside all six steps, and `/puzzles/rota/the-night-rota` shows it above the board, at 1280px and 390px.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes, and `pnpm puzzles:verify` exits 0.
