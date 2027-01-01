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

/** One page, in T234's order: no book furniture, one h1, one h2 per section, no canvas. */
async function expectFlatCasebook(page: Page) {
  await expect(page.getByRole("heading", { level: 1, name: /Casebook/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Streaks and totals", "Over time", "By category", "Recent solves"]);
  await expect(page.getByRole("heading", { name: /Contents|Continued/ })).toHaveCount(0);
  await expect(page.locator("[data-book-page]:visible")).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
}

/** The boxes of the page's cards, by the grid they sit in. */
function cardBoxes(page: Page) {
  return page.evaluate(() => {
    const boxes = (selector: string) =>
      [...document.querySelectorAll(selector)].map((node) => {
        const { top, bottom, left, right } = node.getBoundingClientRect();
        return { top, bottom, left, right };
      });
    return {
      tiles: boxes("[data-section=tiles] dl > div"),
      charts: boxes("[data-section=charts] section[aria-labelledby^=chart-]"),
      recent: boxes("[data-section=recent] li > a"),
    };
  });
}

type Box = { top: number; bottom: number; left: number; right: number };

/** Groups boxes into rows by their top edge, then checks each row is level top and bottom and each gap is `gap`. */
function expectWholeRows(boxes: Box[], gap: number, what: string) {
  const rows: Box[][] = [];
  for (const box of [...boxes].sort((a, b) => a.top - b.top || a.left - b.left)) {
    const row = rows.find(([first]) => Math.abs(first.top - box.top) <= 1);
    if (row) row.push(box);
    else rows.push([box]);
  }
  for (const [index, row] of rows.entries()) {
    for (const box of row) {
      expect(Math.abs(box.bottom - row[0].bottom), `${what} row ${index} is ragged`).toBeLessThanOrEqual(1);
    }
    const next = rows[index + 1];
    if (next) {
      const lowest = Math.max(...row.map(({ bottom }) => bottom));
      expect(Math.abs(next[0].top - lowest - gap), `${what}: gap under row ${index}`).toBeLessThanOrEqual(1);
    }
  }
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
    // Time is what is tested: the scene's chunk must not be asked for, and the charts draw in.
    await page.waitForTimeout(1000);
    expect(three).toEqual([]);

    await page.goto("/casebook");
    await expect(page.locator("[data-section=charts] [data-grow-h], [data-section=charts] [data-grow-w]").first()).toBeAttached({ timeout: 30_000 });
    await expect.poll(() => page.evaluate(() => (window as unknown as { __grew?: boolean }).__grew ?? false)).toBe(true);

    await chooseInSettings(page, false);
    expect(await flatDeskFor(email)).toBe(false);
    expect((await page.context().cookies()).find(({ name }) => name === "flat-desk")?.value).toBe("0");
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
        if (path === "/casebook") await expectFlatCasebook(other);
        // Time is what is tested: the scene's chunk must not be asked for, and the charts draw in.
        await other.waitForTimeout(500);
        await expect(other.getByRole("button", { name: "3D view" }), `${setup} on ${path}`).toHaveCount(0);
      }
      await context.close();
    }
  });

  test("the plain Casebook's rows are whole at 1440, 1280 and 1024, and one column at 390", async ({ page, isMobile }) => {
    test.skip(isMobile, "sets its own viewports");
    const email = uniqueEmail("flat-layout");
    await signUp(page, email);
    await seedCasebook(email);
    await chooseInSettings(page, true);
    for (const width of [1440, 1280, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/casebook");
      await expectFlatCasebook(page);
      await expect(page.locator("[data-section=charts] section[aria-labelledby^=chart-speed]")).toBeVisible({ timeout: 30_000 });
      // Time is what is tested: the scene's chunk must not be asked for, and the charts draw in.
      await page.waitForTimeout(800);
      const { tiles, charts, recent } = await cardBoxes(page);
      expect(tiles.length).toBe(5);
      expect(charts.length).toBe(5);
      expect(recent.length).toBeGreaterThan(1);
      const [streak, ...rest] = tiles;
      expect(Math.abs(streak.top - Math.min(...rest.map(({ top }) => top))), `streak top at ${width}`).toBeLessThanOrEqual(1);
      expect(Math.abs(streak.bottom - Math.max(...rest.map(({ bottom }) => bottom))), `streak bottom at ${width}`).toBeLessThanOrEqual(1);
      expectWholeRows(rest, 16, `tiles at ${width}`);
      expectWholeRows(charts, 16, `charts at ${width}`);
      expectWholeRows(recent, 16, `recent at ${width}`);
    }
    await page.goto("/casebook#categories");
    await expect(page.getByRole("heading", { level: 2, name: "By category" })).toBeInViewport();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/casebook");
    await expect(page.locator("[data-section=charts] section[aria-labelledby^=chart-speed]")).toBeVisible({ timeout: 30_000 });
    const { charts, recent } = await cardBoxes(page);
    for (const group of [charts, recent]) {
      expect(new Set(group.map(({ left }) => Math.round(left))).size, "one column at 390").toBe(1);
    }
    const labels = page.locator("[data-section=charts] svg text");
    for (const name of ["Mon", "Fri"]) {
      const box = await labels.filter({ hasText: new RegExp(`^${name}$`) }).first().boundingBox();
      expect(box?.height ?? 0, `the heatmap's ${name} label is legible at 390`).toBeGreaterThanOrEqual(10);
    }
  });
});
