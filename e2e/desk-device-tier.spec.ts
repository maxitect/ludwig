import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { bookLayoutWithoutScene, seedCasebook, threeRequests } from "./helpers/casebook";
import { databaseAvailable, flatDeskFor } from "./helpers/db";

/**
 * Plain view by default on a device that can't draw the scene well (T290). The verdict is forced with the `device-tier`
 * cookie (or `?device-tier=` on the first visit), as automation is capable unless told otherwise. The scene itself is
 * only drawn in the `@visual` case.
 */

const SETTING = "Plain pages instead of the 3D Desk and Casebook";
const html = (page: Page) => page.locator("html");

function setTier(page: Page, tier: "weak" | "capable") {
  return page.context().addCookies([{ name: "device-tier", value: tier, url: page.url() }]);
}

async function choose(page: Page, view: "On" | "Off" | "Automatic") {
  await page.goto("/settings");
  await page.getByRole("radiogroup", { name: SETTING }).getByRole("radio", { name: view }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
}

async function expectShelves(page: Page) {
  await expect(page.getByRole("heading", { level: 2, name: "Today", exact: true })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
}

test.describe("the device's verdict sets the default view", () => {
  test.skip(!databaseAvailable, "seeds solves");

  test("a weak device with no saved choice gets the plain view, and the scene's chunk is never fetched", async ({ page, baseURL }) => {
    const email = uniqueEmail("tier-weak");
    await page.context().addCookies([{ name: "device-tier", value: "weak", url: baseURL }]);
    const three = threeRequests(page);
    await signUp(page, email);
    await expect(html(page)).toHaveAttribute("data-flat-desk", "");
    await seedCasebook(email);
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-flat-desk", "");
    await expectShelves(page);
    await page.goto("/casebook");
    await expect(html(page)).toHaveAttribute("data-flat-desk", "");
    await expect(page.getByRole("heading", { level: 2, name: "Recent solves" })).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    await page.waitForTimeout(1000);
    expect(three).toEqual([]);
    expect(await flatDeskFor(email)).toBeNull();
  });

  test("a first visit with no verdict yet is swapped to plain before the chunk is fetched", async ({ page }) => {
    await signUp(page, uniqueEmail("tier-first"));
    await page.waitForLoadState("networkidle");
    const three = threeRequests(page);
    await page.goto("/?device-tier=weak");
    await expect(html(page)).toHaveAttribute("data-flat-desk", "");
    await expectShelves(page);
    await page.waitForTimeout(1000);
    expect(three).toEqual([]);
    expect((await page.context().cookies()).find(({ name }) => name === "device-tier")?.value).toBe("weak");
  });

  test("a saved choice wins over the verdict, either way", async ({ page }) => {
    const email = uniqueEmail("tier-choice");
    await signUp(page, email);
    await setTier(page, "weak");
    await choose(page, "Off");
    expect(await flatDeskFor(email)).toBe(false);
    await page.goto("/");
    await expect(html(page)).not.toHaveAttribute("data-flat-desk");
    await choose(page, "Automatic");
    expect(await flatDeskFor(email)).toBeNull();
    await expect(html(page)).toHaveAttribute("data-flat-desk", "");

    await setTier(page, "capable");
    await choose(page, "On");
    expect(await flatDeskFor(email)).toBe(true);
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-flat-desk", "");
    await choose(page, "Automatic");
    await page.goto("/");
    await expect(html(page)).not.toHaveAttribute("data-flat-desk");
  });

  test("choosing 3D on a weak device asks first, once", async ({ page }) => {
    const email = uniqueEmail("tier-warning");
    await bookLayoutWithoutScene(page);
    await signUp(page, email);
    await seedCasebook(email);
    await setTier(page, "weak");
    await page.goto("/casebook", { waitUntil: "domcontentloaded" });
    await expect(html(page)).toHaveAttribute("data-flat-desk", "");
    const toScene = page.getByRole("button", { name: "3D view" });
    const warning = page.getByRole("alertdialog", { name: "This desk may run slow." });

    await expect(async () => {
      await toScene.click();
      await expect(warning).toBeVisible({ timeout: 1500 });
    }).toPass();
    await warning.getByRole("button", { name: "Stay in plain view" }).click();
    await expect(warning).toBeHidden();
    await expect(html(page)).toHaveAttribute("data-flat-desk", "");
    expect(await flatDeskFor(email)).toBeNull();

    await toScene.click();
    await warning.getByRole("button", { name: "Use 3D anyway" }).click();
    await expect(warning).toBeHidden();
    await expect(html(page)).not.toHaveAttribute("data-flat-desk");
    await expect.poll(() => flatDeskFor(email)).toBe(false);

    await page.getByRole("button", { name: "Plain view" }).first().click();
    await expect(html(page)).toHaveAttribute("data-flat-desk", "");
    await toScene.click();
    await expect(html(page)).not.toHaveAttribute("data-flat-desk");
    await expect(warning).toBeHidden();
  });

  test("a capable device with no saved choice gets the 3D scene @visual", { tag: "@visual" }, async ({ page }) => {
    await signUp(page, uniqueEmail("tier-capable"));
    await setTier(page, "capable");
    await page.goto("/");
    await expect(html(page)).not.toHaveAttribute("data-flat-desk");
    await expect(page.locator('[data-desk-scene="webgl"], [data-board-scene="webgl"]').locator("visible=true")).toHaveCount(1, { timeout: 45_000 });
  });
});
