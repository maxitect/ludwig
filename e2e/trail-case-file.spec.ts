import { expect, test, type Page } from "@playwright/test";
import { pageReady } from "./helpers/solve";

const cover = (page: Page) => page.getByRole("button", { name: "Open the case file" });
const isOpen = (page: Page) =>
  page.evaluate(() => document.documentElement.hasAttribute("data-case-open"));

async function expectOpenAndStill(page: Page) {
  await expect(cover(page)).toBeHidden();
  const inside = page.locator(".cf-inside");
  await expect(inside).toHaveCSS("opacity", "1");
  expect(await page.locator(".cf-cover").evaluate((element) => element.getAnimations().length)).toBe(0);
}

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows the file open with nothing to untie", async ({ page }) => {
    await page.goto("/snowed-in");
    await expectOpenAndStill(page);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows the file open with nothing to untie", async ({ page }) => {
    await page.goto("/snowed-in");
    await expect(cover(page)).toBeHidden();
    await expect(page.locator(".cf-inside")).toHaveCSS("opacity", "1");
  });
});

test("pressing the cover unties the cord before the file opens, then opens it", async ({ page }) => {
  await page.goto("/snowed-in");
  await pageReady(page);
  await expect(cover(page)).toBeVisible();
  await cover(page).click();
  expect(await isOpen(page)).toBe(false);
  await expect.poll(() => isOpen(page), { timeout: 3000 }).toBe(true);
  await expect(cover(page)).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("a second press mid-untie neither restarts nor breaks it: the file ends open", async ({ page }) => {
  await page.goto("/snowed-in");
  await pageReady(page);
  await cover(page).click();
  // Time is what is tested: the second press lands mid-untie.
  await page.waitForTimeout(250);
  await cover(page).click({ force: true });
  await expect.poll(() => isOpen(page), { timeout: 3000 }).toBe(true);
  await expect(cover(page)).toBeHidden();
  await expect(page.locator(".cf-inside")).toHaveCSS("opacity", "1");
});

test("focus landing in the contents opens the file at once, with no untie", async ({ page }) => {
  await page.goto("/snowed-in");
  await pageReady(page);
  await page.getByRole("button", { name: /^Pick up Exhibit A/ }).focus();
  expect(await isOpen(page)).toBe(true);
});

test("a return in the same sitting finds the file open, with nothing moving", async ({ page }) => {
  await page.goto("/snowed-in");
  await pageReady(page);
  await cover(page).click();
  await expect.poll(() => isOpen(page), { timeout: 3000 }).toBe(true);
  await page.goto("/puzzles");
  await page.goto("/snowed-in");
  expect(await isOpen(page)).toBe(true);
  await expectOpenAndStill(page);
});
