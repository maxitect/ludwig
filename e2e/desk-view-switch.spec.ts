import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";

/**
 * The view switch beside the page title (T289): in the same place in the 3D and the plain view of the Desk and the
 * Casebook, so the pointer that pressed it is still over the other view's switch.
 * The phone project runs it at their own size, so a touch screen's taller switch is held to it too.
 */

const SIZES = [{ width: 1440, height: 900 }];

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
    for (const size of isMobile ? [page.viewportSize()!] : [SIZES[0]]) {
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

