import { expect, test } from "@playwright/test";
import { openPuzzle, pageReady } from "./helpers/solve";

// Without the stored "rules seen" the other specs start with: a first visit.
test.use({ storageState: { cookies: [], origins: [] } });

const lamplight = { typeKey: "nonogram", slug: "lamplight" };

test("the nonogram's rules are open on a first visit and folded after a first move", async ({ page }) => {
  await openPuzzle(page, lamplight);
  const rules = page.locator("details[data-how-to-play]");
  await expect(rules).toHaveAttribute("open", "");
  await expect(rules).toContainText("Each number beside a row or above a column is itself the whole clue");
  await expect(rules.getByRole("img", { name: /3 shaded, 1 empty, 1 shaded/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Check", exact: true })).toBeInViewport();

  await page.getByRole("button", { name: "Reject", exact: true }).click();
  await page.locator("[data-index='0']").click();
  // Shading a cell is not an attempt to check the puzzle.
  await expect(page.getByText("Finish the puzzle before checking it.")).toHaveCount(0);
  // Folding mid-puzzle would move the board under the player, so it waits for the next visit.
  await expect(rules).toHaveAttribute("open", "");

  await page.reload();
  await pageReady(page);
  await expect(rules).not.toHaveAttribute("open");
  await rules.locator("summary").click();
  await expect(rules).toContainText("0 means no shaded cells");
});

test("a gears puzzle says what to do before the first move", async ({ page }) => {
  await openPuzzle(page, { typeKey: "gears", slug: "first-rehearsal" });
  const rules = page.locator("details[data-how-to-play]");
  await expect(rules).toContainText("Find the killer");
  await expect(rules).toContainText("exactly 1 dancer sees the victim");
  await expect(page.getByRole("button", { name: "Check", exact: true })).toBeInViewport();
});

test("Enter on the rules line folds it without checking, and Reset leaves it as it was", async ({ page, isMobile }) => {
  test.skip(isMobile, "a keyboard journey");
  await openPuzzle(page, { typeKey: "star-battle", slug: "first-glance" });
  const rules = page.locator("details[data-how-to-play]");
  await rules.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(rules).not.toHaveAttribute("open");
  await expect(page.getByText("Finish the puzzle before checking it.")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(rules).toHaveAttribute("open", "");

  await page.getByRole("gridcell").first().click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(rules).toHaveAttribute("open", "");
});

test.describe("open rules leave the board whole on a desktop", () => {
  test.skip(({ isMobile }) => isMobile, "the panel layout");

  for (const viewport of [{ width: 1280, height: 650 }, { width: 1024, height: 768 }]) {
    for (const puzzle of [
      { typeKey: "word-ladder", slug: "coin-toss", part: "[aria-label='End word']" },
      { typeKey: "pictogram-cipher", slug: "first-drawing", part: "[data-testid=ciphertext]" },
      { typeKey: "knights-knaves", slug: "two-at-the-gate", part: "[role=radiogroup], fieldset" },
    ]) {
      test(`${puzzle.typeKey} at ${viewport.width}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await openPuzzle(page, puzzle);
        const board = (await page.locator(puzzle.part).last().boundingBox())!;
        const check = (await page.getByRole("button", { name: "Check", exact: true }).boundingBox())!;
        const rules = (await page.locator("details[data-how-to-play]").boundingBox())!;
        expect(board.x + board.width).toBeLessThanOrEqual(check.x);
        expect(rules.x).toBeGreaterThanOrEqual(check.x - 1);
        expect(rules.y + rules.height).toBeLessThanOrEqual(check.y);
      });
    }
  }

  test("spot the difference keeps its Check where it was without the rules", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 650 });
    await openPuzzle(page, { typeKey: "spot-difference", slug: "pembroke-college" });
    const rules = page.locator("details[data-how-to-play]");
    const check = page.getByRole("button", { name: "Check", exact: true });
    await expect(rules).toHaveAttribute("open", "");
    const withRules = (await check.boundingBox())!.y;
    const box = (await rules.boundingBox())!;
    const pictures = (await page.getByRole("group", { name: "The two scenes" }).boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(pictures.y + 1);
    await rules.evaluate((element) => element.remove());
    expect((await check.boundingBox())!.y).toBe(withRules);
  });
});
