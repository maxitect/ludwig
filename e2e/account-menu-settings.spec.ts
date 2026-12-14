import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";

async function accountTrigger(page: Page) {
  await signUp(page, uniqueEmail("settings-link"), "Mina Van Tester");
  await page.goto("/puzzles");
  const trigger = page
    .locator('button[aria-haspopup="menu"]')
    .filter({ hasText: "Mina" })
    .first();
  await expect(trigger).toBeVisible();
  return trigger;
}

test("the account menu opens Settings with a click", async ({ page }) => {
  await (await accountTrigger(page)).click();
  await page.getByRole("menuitem", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Settings/ }),
  ).toBeVisible();
});

test("the account menu opens Settings from the keyboard", async ({ page }) => {
  const trigger = await accountTrigger(page);
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { name: "Paper" })).toBeFocused();
  const settings = page.getByRole("menuitem", { name: "Settings" });
  await expect(async () => {
    if (!(await settings.evaluate((el) => el === document.activeElement)))
      await page.keyboard.press("ArrowDown");
    await expect(settings).toBeFocused({ timeout: 250 });
  }).toPass();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("the account menu shows the first name and no Admin item for a player", async ({
  page,
}) => {
  const trigger = await accountTrigger(page);
  await expect(trigger).toHaveText("Mina");
  await trigger.click();
  await expect(page.getByRole("menuitem", { name: "Settings" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Admin" })).toHaveCount(0);
});

test("the account menu opens under the header when the page is scrolled", async ({
  page,
}) => {
  const trigger = await accountTrigger(page);
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await trigger.click();
  const header = page.locator("[data-site-header]");
  await expect.poll(async () => (await header.boundingBox())?.y).toBe(0);
  const settings = page.getByRole("menuitem", { name: "Settings" });
  await expect(settings).toBeInViewport();
});
