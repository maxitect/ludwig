import { expect, type Page } from "@playwright/test";
import { gearPuzzleBySlug, gearTrainBySlug, type gearPuzzle } from "./content";
import { clickCheck, openSection } from "./solve";

/** A restored route stays in the document while hidden, so test ids repeat; only the one on screen counts. */
const shown = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:visible`);

export type GearPuzzle = Awaited<ReturnType<typeof gearPuzzle>>;

/** Keys pressed before hydration are ignored, so the whole sequence is retried until the crank reads right. */
export async function crankTo(page: Page, crank: number) {
  const driver = page.getByRole("slider", { name: /^Driver gear/ });
  await expect(async () => {
    await driver.focus();
    await page.keyboard.press("Home");
    for (let turn = 0; turn < crank; turn += 1) {
      await page.keyboard.press("ArrowRight");
    }
    await expect(shown(page, "crank")).toHaveText(String(crank), {
      timeout: 1000,
    });
  }).toPass({ timeout: 15_000 });
}

export async function scrubToConvergence(page: Page, convergence: number) {
  const scrubber = page.getByRole("slider", { name: "Dance scrubber" });
  await scrubber.focus();
  await page.keyboard.press("Home");
  for (let step = 1; step < convergence; step += 1) {
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
  }
  await expect(scrubber).toHaveAttribute(
    "aria-valuetext",
    `Convergence ${convergence}`,
  );
  await expect(shown(page, "convergence-status")).toContainText(
    `Convergence ${convergence}:`,
  );
}

export async function accuse(page: Page, puzzle: GearPuzzle) {
  await page.getByRole("button", { name: "Accuse", exact: true }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("radio", { name: puzzle.killer }).check();
  await dialog.getByRole("button", { name: "Accuse", exact: true }).click();
  await expect(page.getByText(/Solved in/).filter({ visible: true }).first()).toBeVisible();
}

/** Swaps the starting slots when the diagram allows adjustments, then cranks, scrubs and accuses until the solved stamp shows. */
export async function solveGears(page: Page, puzzle: GearPuzzle) {
  if (puzzle.swaps.length > 0) {
    await openSection(page, "Adjust the diagram");
    const panel = shown(page, "swap-panel");
    await expect(async () => {
      for (const { a, b } of puzzle.swaps) {
        await panel.locator(`[data-gear-button="${a}"]`).click();
        await panel.locator(`[data-gear-button="${b}"]`).click();
      }
      await expect(shown(page, "adjustments")).toHaveText(
        `Adjustments: ${puzzle.swaps.length}/${puzzle.swaps.length}`,
        { timeout: 1000 },
      );
    }).toPass({ timeout: 15_000 });
  }
  await crankTo(page, puzzle.crank);
  await scrubToConvergence(page, puzzle.convergence);
  await expect(shown(page, "seeing-count")).toHaveText("1");
  await accuse(page, puzzle);
}

/** Places each cog of a gear train's solution by tapping the tray and then the peg, and checks. */
async function solveGearTrain(page: Page, slug: string) {
  const { rows, cols, solution } = await gearTrainBySlug(slug);
  const board = page.getByRole("group", { name: "Pegboard" });
  for (const { row, col, teeth } of solution) {
    await page.getByRole("button", { name: new RegExp(`^${teeth}-tooth cog`) }).click();
    const box = (await board.boundingBox())!;
    await page.mouse.click(
      box.x + ((col + 0.5) / cols) * box.width,
      box.y + ((row + 0.5) / rows) * box.height,
    );
  }
  await expect(shown(page, "train-status")).toContainText("Every cog is needed");
  await clickCheck(page);
  await expect(page.getByText(/Solved in/).filter({ visible: true }).first()).toBeVisible();
}

/** Solves whichever gears-kind puzzle the page is on, a gear diagram or a gear train. */
export async function solveOpenGearsPuzzle(page: Page) {
  const [, , typeKey, slug] = new URL(page.url()).pathname.split("/");
  if (typeKey === "gear-train") return solveGearTrain(page, slug);
  return solveGears(page, await gearPuzzleBySlug(slug));
}
