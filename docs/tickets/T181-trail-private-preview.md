---
id: T181
title: "Private preview of the trail for the producers: landing plus steps 1 and 2"
milestone: M9
epic: E13
depends_on: [T180]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §5.3", "SPEC §7.7"]
skills: []
---

# T181: Private preview of the trail for the producers: landing plus steps 1 and 2

## Context

The follow-up email to the show's producers carries a private link to the trail. The user wants to send it as early as 2 December 2026, before the teaser goes public on 5 December (T187). Production must keep showing no puzzle until 19 December, so the link points at a protected preview deployment whose air date is set in the past.

## Scope

**In**

- A long-lived branch, `trail-preview`, deployed as a Vercel preview with `TRAIL_AIR_DATE` set for that branch only, to a date that releases every step that exists. Its Neon branch is seeded by the normal build.
- A share link for that deployment that opens in a browser without a Vercel account (`get_access_to_vercel_url`), with its expiry stated.
- A check of what the recipient will see, signed out, on a phone-sized and a desktop viewport: the landing, step 1 solved, step 2 unlocked and solved, steps 3 to 7 shown as coming.
- A way to refresh the preview as later steps merge (merge `main` into the branch), written in two or three lines in `docs/research/snowed-in-case.md`.

**Out**

- Writing or sending the email. The user sends it.
- Any production setting or environment variable.

## Notes

- **Approved in advance (user, 2026-11-30):** setting `TRAIL_AIR_DATE` on the Preview environment, scoped to the `trail-preview` branch, with the Vercel CLI or MCP. That approval covers this one variable on that one branch. It does not cover Production, any other variable or any other project setting.
- On this preview, steps 3 to 7 do not exist yet, so the landing shows seven numbered places with only two filled. Decide in the ticket what an unbuilt step shows (the design document's "not released" text is the obvious choice) and make sure it does not read as broken.
- Deployment Protection redirected the service worker script on an earlier preview (T176 report). Check the console for errors a recipient would see and say in the report which, if any, remain.
- The share link is a secret of a sort: put it in the report for the user, never in a commit message, a PR title or the SPEC.

## Acceptance criteria

- [ ] **AC1**: The preview shows the landing and two playable steps to a signed-out visitor.
  - _Verify (deploy):_ open the share link in a clean browser profile; `/snowed-in` loads, step 1 and then step 2 can be solved, and no step answers 404 from a link on the page. Screenshots at 1280px and 390px in both themes.
- [ ] **AC2**: Production is unchanged.
  - _Verify (deploy):_ `curl -s -o /dev/null -w "%{http_code}" https://ludwigpuzzles.com/puzzles/<type>/<step-1-slug>` returns 404, and `vercel env ls production` does not list `TRAIL_AIR_DATE`.
- [ ] **AC3**: The preview's database holds the trail and no production data was written.
  - _Verify (db):_ Neon MCP `run_sql` on `preview/trail-preview`: the volume has two puzzles with `published_at` in the past; the same query on `main` shows `published_at` on 19 and 20 December 2026.
- [ ] **AC4**: The report gives the user the link, its expiry and the refresh steps.
  - _Verify (code):_ all three are in the report's summary.
