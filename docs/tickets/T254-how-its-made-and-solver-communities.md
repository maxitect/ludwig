---
id: T254
title: "How it's made: a public write-up of how every puzzle is proved to have one solution, and a launch kit for puzzle-solver and developer communities"
milestone: M13
epic: E17
depends_on: [T251, T252]
migrations: false
requires_human: true
preview: true
spec: ["SPEC §2", "SPEC §4.6"]
skills: ["anti-ai-writing:anti-ai-writing"]
---

# T254: How it's made: a public write-up of how every puzzle is proved to have one solution, and a launch kit for puzzle-solver and developer communities

## Context

Two audiences the TV crowd doesn't reach:

- **Solvers** of the Guardian crosswords set as "Ludwig" (discussed on fifteensquared) and of logic and chess puzzles.
- **Developers** (a Show HN post).

Both care how the puzzles are made: retrograde analysis, the gear engine, uniqueness proofs for every puzzle. A link needs a page worth landing on, and the posts themselves are made by the user, by hand.

## Scope

**In**

- **A page, `/about/how-its-made`,** linked from the About page and listed in the sitemap (T251):
  - What "exactly one solution" means and how `puzzles:verify` proves it per family: the retro enumerator for Reverse Chess, the gear search, the constraint solvers for the grid types, and the word ladder exception.
  - The two show puzzles as built and where they differ from the show.
  - The stack in one paragraph, with a link to the public repo.
  - Written for a curious solver first, in the site's voice and in the design system. No figures about traffic or users.
  - A few small diagrams or puzzle previews (T129) where they explain better than words.
- **The launch kit,** in the main checkout's `.private/launch-kit.md` (not the repo). For each target, the user's ready-to-post text, the community's self-promotion rule in one line, and a `/go/<tag>` link (tags added to T252's list):
  - a Show HN title and first comment;
  - a fifteensquared comment for the next write-up of a Guardian "Ludwig" puzzle, disclosed as the maker's own site, one comment only;
  - r/puzzles, r/crossword and r/chess (for Reverse Chess: retrograde analysis), each fitted to its audience.

  Plus suggested days and times per community, with the reason.
- **The report** names each tag and the `aggregate_pageviews` call that counts it.

**Out**

- Posting anything (the user posts; HN and fifteensquared are never automated).
- Any trail or Christmas post (T253).
- Changing puzzle content or the verifier.
- Naming any individual or organisation other than the communities posted to.

## Notes

- Read `docs/SPEC.md` §2 and §4.6 and the verifier sources (`scripts/verify-puzzles.ts`, each type's `derive`/verify) so the write-up is accurate. Every technical claim must match the code; quote function or file names only where a solver would care.
- Use the `anti-ai-writing` skill on the page and the kit: plain, specific, first person singular for the maker's voice.
- The page is static content: no session reads, cached like the About page.

## Acceptance criteria

- [ ] **AC1**: `/about/how-its-made` renders in both themes and is linked from `/about`.
  - _Verify (browser):_ screenshots at 1280px and 390px in Paper and Ink; the About page's link reaches it.
- [ ] **AC2**: Every technical claim on the page matches the code.
  - _Verify (code):_ the report lists each claim beside the file and function that backs it.
- [ ] **AC3**: The page is in the sitemap and has its own description and preview image.
  - _Verify (deploy):_ on the preview, `/sitemap.xml` lists it, and its `og:image` and `meta description` are present.
- [ ] **AC4**: The launch kit exists outside the repo with a tag per target.
  - _Verify (cli):_ `ls` of the main checkout's `.private/launch-kit.md`, and `git status` shows it untracked and ignored. Every `/go/` tag in it is in the T252 tag list.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
