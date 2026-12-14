import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { bookLayoutWithoutScene, seedCasebook, threeRequests } from "./helpers/casebook";
import { databaseAvailable, flatDeskFor } from "./helpers/db";
import { withoutWebGL } from "./helpers/webgl";

/**
 * The plain view (T271): the account's `flat_desk` shows the Desk's shelves and the 2D Casebook, as reduced motion does,
 * with motion left on everywhere else. These need no WebGL; turning the scene's own "Plain view" on is in
 * `casebook-book.spec.ts` (`@visual`).
 */

const SETTING = "Plain pages instead of the 3D Desk and Casebook";

async function chooseInSettings(page: Page, on: boolean) {
  await page.goto("/settings");
  const choice = page.getByRole("radiogroup", { name: SETTING }).getByRole("radio", { name: on ? "On" : "Off" });
  await choice.click();
  await expect(choice).toBeChecked();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  if (on) await expect(page.locator("html")).toHaveAttribute("data-flat-desk", "");
  else await expect(page.locator("html")).not.toHaveAttribute("data-flat-desk");
}

/** Records whether any chart mark was set to grow from nothing, which the charts' intro does only with motion on. */
function watchIntro(page: Page) {
  return page.addInitScript(() => {
    const flag = window as unknown as { __grew?: boolean };
    new MutationObserver((records) => {
      for (const { target, attributeName } of records) {
        const node = target as Element;
        if ((node.hasAttribute("data-grow-w") || node.hasAttribute("data-grow-h")) && node.getAttribute(attributeName!) === "0") flag.__grew = true;
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["width", "height"] });
  });
}

const pages = (page: Page) => page.locator("[data-book-page]");

async function expectFlatCasebook(page: Page) {
  await expect(page.getByRole("heading", { level: 1, name: /Casebook/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Streaks and totals/ })).toBeVisible();
  for (const node of await pages(page).all()) await expect(node).toHaveCSS("transform", "none");
  await expect(pages(page).first()).not.toHaveCSS("height", "585px");
  await expect(page.locator("canvas")).toHaveCount(0);
}

async function expectFlatDesk(page: Page) {
  await expect(page.getByRole("heading", { level: 1, name: "Your Desk" })).toBeVisible();
  await expect(page.locator("section[aria-labelledby=desk-hero-title], section[aria-labelledby=board-hero-title]").first()).toBeHidden();
  await expect(page.getByRole("heading", { level: 2, name: "Today", exact: true })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
}

test.describe("the plain view of the Desk and the Casebook", () => {
  test.skip(!databaseAvailable, "seeds solves");

  test("the setting shows the shelves and the 2D Casebook, loads no three.js, and keeps motion elsewhere", async ({ page }) => {
    const email = uniqueEmail("flat-setting");
    await watchIntro(page);
    await signUp(page, email);
    await seedCasebook(email);
    await chooseInSettings(page, true);
    expect(await flatDeskFor(email)).toBe(true);
    const cookies = await page.context().cookies();
    expect(cookies.find(({ name }) => name === "flat-desk")?.value).toBe("1");

    const three = threeRequests(page);
    await page.goto("/desk");
    await expect(page.locator("html")).toHaveAttribute("data-flat-desk", "");
    await expect(page.locator("html")).not.toHaveAttribute("data-reduce-motion");
    await expectFlatDesk(page);
    await page.goto("/casebook");
    await expectFlatCasebook(page);
    await page.goto("/");
    await expectFlatDesk(page);
    await page.waitForTimeout(1000);
    expect(three).toEqual([]);

    await page.goto("/casebook");
    await expect(pages(page).locator("[data-grow-h], [data-grow-w]").first()).toBeAttached({ timeout: 30_000 });
    await expect.poll(() => page.evaluate(() => (window as unknown as { __grew?: boolean }).__grew ?? false)).toBe(true);

    await chooseInSettings(page, false);
    expect(await flatDeskFor(email)).toBe(false);
    expect((await page.context().cookies()).find(({ name }) => name === "flat-desk")).toBeUndefined();
  });

  test("the 3D view switch brings the book's layout back in place and saves it, and is gone where no scene could show", async ({ page, browser }) => {
    const email = uniqueEmail("flat-switch");
    await bookLayoutWithoutScene(page);
    await signUp(page, email);
    await seedCasebook(email);
    await chooseInSettings(page, true);

    await page.goto("/casebook", { waitUntil: "domcontentloaded" });
    await expectFlatCasebook(page);
    const toScene = page.getByRole("button", { name: "3D view" });
    await toScene.click();
    await expect(page.locator("html")).not.toHaveAttribute("data-flat-desk");
    await expect(pages(page).first()).toHaveCSS("height", "585px");
    await expect.poll(() => flatDeskFor(email)).toBe(false);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(pages(page).first()).toHaveCSS("height", "585px");
    await expect(page.getByRole("button", { name: "3D view" })).toHaveCount(0);

    await chooseInSettings(page, true);
    await page.goto("/desk", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "3D view" })).toBeVisible();

    const state = await page.context().storageState();
    for (const setup of ["reduced motion", "no WebGL"] as const) {
      const context = await browser.newContext({
        storageState: state,
        reducedMotion: setup === "reduced motion" ? "reduce" : "no-preference",
      });
      const other = await context.newPage();
      if (setup === "no WebGL") await withoutWebGL(other);
      for (const path of ["/casebook", "/desk"]) {
        await other.goto(path, { waitUntil: "domcontentloaded" });
        await expect(other.locator("html")).toHaveAttribute("data-flat-desk", "");
        await expect(other.getByRole("heading", { level: 1 })).toBeVisible();
        await other.waitForTimeout(500);
        await expect(other.getByRole("button", { name: "3D view" }), `${setup} on ${path}`).toHaveCount(0);
      }
      await context.close();
    }
  });
});
