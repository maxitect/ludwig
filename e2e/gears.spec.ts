import { expect, test } from "@playwright/test";
import { gearPuzzle } from "./helpers/content";
import { accuse, crankTo, scrubToConvergence } from "./helpers/gears";
import { openPuzzle, openSection } from "./helpers/solve";

test(
  "crank to the solution, scrub to the convergence, accuse and see the stamp",
  { tag: "@smoke" },
  async ({ page }) => {
    const puzzle = await gearPuzzle(false);
    await openPuzzle(page, puzzle);

    await crankTo(page, puzzle.crank);
    await scrubToConvergence(page, puzzle.convergence);
    await expect(page.getByTestId("seeing-count")).toHaveText("1");
    await accuse(page, puzzle);
    await expect(
      page.getByTestId("solved-footer").getByRole("link", { name: "Another gears puzzle" }),
    ).toHaveAttribute("href", "/play/gears");
  },
);

test("fix the diagram: swap the starting slots, then crank, scrub and accuse", async ({
  page,
}) => {
  const puzzle = await gearPuzzle(true);
  await openPuzzle(page, puzzle);

  await openSection(page, "Adjust the diagram");
  const panel = page.getByTestId("swap-panel");
  await expect(async () => {
    for (const { a, b } of puzzle.swaps) {
      await panel.locator(`[data-gear-button="${a}"]`).click();
      await panel.locator(`[data-gear-button="${b}"]`).click();
    }
    await expect(page.getByTestId("adjustments")).toHaveText(
      `Adjustments: ${puzzle.swaps.length}/${puzzle.swaps.length}`,
      { timeout: 1000 },
    );
  }).toPass({ timeout: 15_000 });

  await crankTo(page, puzzle.crank);
  await scrubToConvergence(page, puzzle.convergence);
  await expect(page.getByTestId("seeing-count")).toHaveText("1");
  await accuse(page, puzzle);
});
