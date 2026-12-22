import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { databaseAvailable, saveSudokuAttemptsFor, seedAttemptsFor } from "./helpers/db";

/**
 * The view switch beside the page title (T289): in the same place in the 3D and the plain view of the Desk and the
 * Casebook, so the pointer that pressed it is still over the other view's switch, and clear of what either view draws.
 * The phone projects run the first test at their own size, so a touch screen's taller switch is held to it too.
 */

const SIZES = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
];

const visibleSwitch = (page: Page) => page.locator("[data-view-switch]:visible");

/** On a software renderer the scene's first build can hold the main thread for seconds, so every wait here allows for it. */
const WAIT = 30_000;

/** The first press waits for React to own the switch, or it lands on the server's HTML and does nothing. */
const pressable = (page: Page) =>
  expect.poll(() => visibleSwitch(page).evaluate((node) => Object.keys(node).some((key) => key.startsWith("__reactFiber"))), { timeout: WAIT }).toBe(true);

const showing = (page: Page, flat: boolean) =>
  expect.poll(async () => (await visibleSwitch(page).getAttribute("data-view-switch")) === "flat", { timeout: WAIT }).toBe(flat);

/**
 * A press saves the account behind the swap and refreshes the page (`saveFlatDesk`); the switch stays disabled until both
 * land. Pressing again or leaving before then races that refresh, which renders the account's previous choice.
 */
const settled = (page: Page) => expect(page.locator("[data-view-switch][disabled]")).toHaveCount(0, { timeout: WAIT });

async function boxOfSwitch(page: Page) {
  await expect(visibleSwitch(page)).toHaveCount(1, { timeout: WAIT });
  const box = await visibleSwitch(page).boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

test.describe("the view switch holds its place", () => {
  test("the other view's switch is under the pointer that pressed this one, on the Desk and the Casebook", async ({ page, isMobile }) => {
    test.setTimeout(180_000);
    await signUp(page, uniqueEmail("view-switch"));
    for (const size of isMobile ? [page.viewportSize()!] : [SIZES[0], SIZES[2]]) {
      await page.setViewportSize(size);
      for (const path of ["/", "/casebook"]) {
        await page.goto(path);
        const first = await boxOfSwitch(page);
        const was3d = (await visibleSwitch(page).getAttribute("data-view-switch")) === "flat";
        await pressable(page);
        await visibleSwitch(page).click();
        await showing(page, !was3d);
        await settled(page);
        const second = await boxOfSwitch(page);
        for (const key of ["x", "y", "width", "height"] as const) {
          expect(Math.abs(first[key] - second[key]), `${path} at ${size.width}x${size.height}: ${key}`).toBeLessThanOrEqual(4);
        }
        await visibleSwitch(page).click();
        await showing(page, was3d);
        await settled(page);
      }
    }
  });
});

test.describe("the view switch covers nothing", { tag: "@visual" }, () => {
  test.skip(({ isMobile }) => isMobile, "the sizes are set here, on the desktop project");

  test("it overlaps no button or board count the scene shows and no anchor, at each size", async ({ page }) => {
    test.skip(!databaseAvailable, "seeds seven puzzles in progress, for the easel's board count");
    test.setTimeout(480_000);
    const email = uniqueEmail("view-switch-clear");
    await signUp(page, email);
    await seedAttemptsFor(email, "sudoku", Array.from({ length: 7 }, () => ({ startedDaysAgo: 1 })));
    await saveSudokuAttemptsFor(email);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      for (const path of ["/", "/casebook"]) {
        await page.goto(path);
        await expect(page.locator("[data-view-switch=flat]:visible")).toHaveCount(1, { timeout: 30_000 });
        await expect(page.locator("canvas")).toHaveCount(1, { timeout: 60_000 });
        await page.waitForTimeout(2500);
        if (path === "/" && size.width < size.height) await expect(page.locator("[data-board-count]")).toBeVisible({ timeout: 30_000 });
        const covered = await page.evaluate(() => {
          const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
          const mine = document.querySelector<HTMLElement>("[data-view-switch=flat]")!.getBoundingClientRect();
          const buttons = [...document.querySelectorAll<HTMLElement>("section button, [data-book-region] button, [data-board-count]")]
            .filter((node) => node.getClientRects().length > 0)
            .filter((node) => !node.matches("[data-view-switch]"))
            .filter((node) => overlaps(mine, node.getBoundingClientRect()))
            .map((node) => node.textContent?.trim());
          const scene = document.querySelector<HTMLElement>("[data-anchors]");
          const anchors: string[] = [];
          if (scene) {
            const box = scene.getBoundingClientRect();
            for (const [, key, x, y] of (scene.dataset.anchors ?? "").matchAll(/(?:^| )([\w-]+):([\d.-]+),([\d.-]+)(?= |$)/g)) {
              const px = box.left + Number(x) * box.width;
              const py = box.top + Number(y) * box.height;
              if (px >= mine.left && px <= mine.right && py >= mine.top && py <= mine.bottom) anchors.push(key);
            }
          }
          return { buttons, anchors };
        });
        expect(covered, `${path} at ${size.width}x${size.height}`).toEqual({ buttons: [], anchors: [] });
      }
    }
  });
});
