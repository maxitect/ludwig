import { expect, test, type Page } from "@playwright/test";
import { content as fourSteps } from "../content/reverse-chess/four-steps";
import { uniqueEmail, signUpThroughForm } from "./helpers/auth";
import { uncapturePuzzle } from "./helpers/content";
import { attemptsFor, databaseAvailable } from "./helpers/db";
import { dragBackwards } from "./helpers/chess";
import { openPuzzle, clickCheck } from "./helpers/solve";

type UncapturePuzzle = Awaited<ReturnType<typeof uncapturePuzzle>>;

async function solveUncapture(page: Page, puzzle: UncapturePuzzle) {
  await openPuzzle(page, puzzle);
  await expect(page.getByTestId("side-to-move")).toBeVisible();

  await expect(async () => {
    await dragBackwards(page, puzzle.to, puzzle.from);
    await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled({
      timeout: 1000,
    });
  }).toPass({ timeout: 15_000 });
  const uncaptured = page.getByRole("radio", {
    name: `${puzzle.sideToMove} ${puzzle.uncapture}`,
  });
  await expect(async () => {
    await uncaptured.click();
    await expect(uncaptured).toBeChecked({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });

  await clickCheck(page);
  await expect(page.getByText(/Solved in/)).toBeVisible();
}

test(
  "signed out, solve a Reverse Chess uncapture",
  { tag: "@smoke" },
  async ({ page }) => {
    await solveUncapture(page, await uncapturePuzzle());
  },
);

test("Check stays disabled until the page hydrates, so an early press is not lost", async ({
  page,
}) => {
  await page.route(/\/_next\/static\/chunks\/.*\.js/, (route) => route.abort());
  await page.goto("/puzzles/reverse-chess/four-steps");
  const check = page.getByRole("button", { name: "Check", exact: true });
  await expect(check).toBeVisible();
  await expect(check).toBeDisabled();
  await page.unroute(/\/_next\/static\/chunks\/.*\.js/);
  await openPuzzle(page, { typeKey: "reverse-chess", slug: "four-steps" });
  await expect(check).toBeEnabled();
});

test("sign up, solve a Reverse Chess uncapture and see it in the Casebook", async ({
  page,
}) => {
  const email = uniqueEmail("flow3");
  const puzzle = await uncapturePuzzle();

  await signUpThroughForm(page, email);
  await expect(page.getByRole("heading", { level: 1, name: "Your Desk" })).toBeVisible();
  await solveUncapture(page, puzzle);

  await page.goto("/casebook");
  await expect(
    page.getByRole("link", { name: new RegExp(puzzle.title) }),
  ).toBeVisible();

  if (databaseAvailable) {
    expect(await attemptsFor(email)).toEqual([
      { typeKey: "reverse-chess", slug: puzzle.slug, completed: true },
    ]);
  }
});

/** The only solve of the unwind mode, whose chain of plies, drags and check its component test does not play. */
test("signed out, unwind four moves to the starting position", async ({ page }) => {
  await openPuzzle(page, { typeKey: "reverse-chess", slug: "four-steps" });
  const plies = page.getByTestId("retro-step");
  for (const [index, ply] of fourSteps.solutionPlies.entries()) {
    await expect(async () => {
      if ((await plies.count()) <= index) {
        await dragBackwards(page, `${ply.toFile}${ply.toRank}`, `${ply.fromFile}${ply.fromRank}`);
      }
      await expect(plies).toHaveCount(index + 1, { timeout: 1000 });
    }).toPass({ timeout: 15_000 });
  }
  // The board swallows a click that follows a drag within 50 ms, so Check is pressed until it answers.
  await expect(async () => {
    await clickCheck(page);
    await expect(page.getByText(/Solved in/).filter({ visible: true })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
});
