import { execFileSync } from "node:child_process";

/**
 * Runs the real `upsertPuzzle` path (it is `server-only`, so it cannot load inside Playwright):
 * a day offset from today in London seeds the fixture as that day's crossword daily, `remove` deletes it.
 */
export function setAuthoredDaily(slug: string, offsetDays: number | "remove") {
  execFileSync(
    "pnpm",
    [
      "exec",
      "tsx",
      "--conditions",
      "react-server",
      "e2e/helpers/seed-authored-daily.ts",
      slug,
      String(offsetDays),
    ],
    { stdio: "inherit", env: process.env },
  );
}
