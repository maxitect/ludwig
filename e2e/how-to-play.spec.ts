import { expect, test } from "@playwright/test";
import { openPuzzle } from "./helpers/solve";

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
  await expect(rules).not.toHaveAttribute("open");
  await rules.locator("summary").click();
  await expect(rules).toContainText("0 means no shaded cells");
});

test("a gears puzzle says what to do before the first move", async ({ page }) => {
  await openPuzzle(page, { typeKey: "gears", slug: "first-rehearsal" });
  const rules = page.locator("details[data-how-to-play]");
  await expect(rules).toContainText("Find the killer");
  await expect(rules).toContainText("reads exactly 1");
  await expect(page.getByRole("button", { name: "Check", exact: true })).toBeInViewport();
});
