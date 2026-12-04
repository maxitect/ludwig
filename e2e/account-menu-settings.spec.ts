import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { hydrated } from "./helpers/solve";

async function openMenu(page: Page) {
  await signUp(page, uniqueEmail("settings-link"), "Menu Tester");
  await page.goto("/puzzles");
  const account = page.getByRole("button", { name: /Menu Tester/ }).first();
  await hydrated(account);
  await account.click();
  await expect(page.getByRole("menuitem", { name: "Settings" })).toBeVisible();
}

test("the account menu opens Settings with a click", async ({ page }) => {
  await openMenu(page);
  await page.getByRole("menuitem", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Settings/ }),
  ).toBeVisible();
});

test("the account menu opens Settings from the keyboard", async ({ page }) => {
  await openMenu(page);
  const settings = page.getByRole("menuitem", { name: "Settings" });
  for (let i = 0; i < 6; i++) {
    if (await settings.evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press("ArrowDown");
  }
  await expect(settings).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole("menu")).toHaveCount(0);
});
