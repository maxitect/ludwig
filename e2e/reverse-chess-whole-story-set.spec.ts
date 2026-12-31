import { execFileSync } from "node:child_process";
import { expect, test, type Locator } from "@playwright/test";
import { content } from "../content/reverse-chess/last-orders";
import { dragBackwards } from "./helpers/chess";
import { clickCheck, openPuzzle } from "./helpers/solve";

/** A copy of one puzzle of the set, published in this run's database whatever today's date is, and removed after. */
let puzzle = { typeKey: "reverse-chess", slug: "" };

function seed(action: "add" | "remove") {
  execFileSync(
    "pnpm",
    ["exec", "tsx", "--conditions", "react-server", "e2e/helpers/seed-whole-story.ts", puzzle.slug, action, "last-orders"],
    { stdio: "inherit", env: process.env },
  );
}

test.beforeAll(({}, { project, workerIndex }) => {
  puzzle = { ...puzzle, slug: `e2e-last-orders-${project.name}-${workerIndex}-${Date.now()}` };
  seed("add");
});
test.afterAll(() => seed("remove"));

test("a puzzle of The Whole Story is solved from the board, then shows its proof", async ({ page }) => {
  const takeBack = async (to: "g2" | "g3", outcome: Locator) => {
    await expect(async () => {
      await dragBackwards(page, "g4", to);
      await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled({ timeout: 1000 });
    }).toPass({ timeout: 15_000 });
    // The board swallows a click that follows a drag within 50 ms, so Check is pressed until it answers.
    await expect(async () => {
      await clickCheck(page);
      await expect(outcome).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 15_000 });
  };
  await openPuzzle(page, puzzle);
  await expect(page.getByTestId("epilogue")).toHaveCount(0);

  // The double step looks as good as the single one and is the answer the proof rules out.
  await takeBack("g2", page.getByText("Not quite. Keep going."));
  await page.getByRole("button", { name: "Undo" }).click();

  await takeBack("g3", page.getByText(/Solved in/).filter({ visible: true }));
  await expect(page.getByTestId("epilogue").filter({ visible: true }).locator("li")).toHaveText(content.proofSteps);
});
