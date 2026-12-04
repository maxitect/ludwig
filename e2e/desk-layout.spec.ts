import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";

const NAME = "Desk Layout Tester";
const THREE_MARKER = "THREE.";

/**
 * Holds the hero in its static state with no WebGL needed: the WebGL 2 probe answers, and the scene's chunk (the one
 * script carrying three.js) is never answered, so the hero keeps the size CSS gives it and never fails.
 * A chunk held before `load` holds `load` too, so navigations under it wait for DOMContentLoaded only.
 */
async function holdScene(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === "webgl2") return { getExtension: () => null } as unknown as WebGL2RenderingContext;
      return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    } as typeof original;
  });
  await page.route("**/_next/static/**/*.js", async (route) => {
    const response = await route.fetch({ maxRetries: 2 });
    if ((await response.text()).includes(THREE_MARKER)) return;
    await route.fulfill({ response });
  });
}

test.describe("the Desk's hero under the header", () => {
  test.skip(({ isMobile }) => isMobile, "phones have the drawing board");
  test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

  test("fills the space under the header at desktop sizes, with the one heading over it", async ({ page }) => {
    await holdScene(page);
    await signUp(page, uniqueEmail("desk-layout"), NAME);
    for (const [width, height] of [[1280, 800], [1440, 900], [1536, 864], [1920, 1080], [2560, 1440]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const hero = page.locator("[data-desk-scene]");
      await expect(hero).toBeVisible();
      await expect(page.locator("[data-desk-failed]")).toHaveCount(0);
      const header = (await page.locator("[data-site-header]").boundingBox())!;
      const box = (await hero.boundingBox())!;
      const size = `${width}x${height}`;
      expect(Math.abs(box.y - (header.y + header.height)), size).toBeLessThanOrEqual(1);
      expect(box.y + box.height, size).toBeLessThanOrEqual(height);
      expect(box.height, size).toBeGreaterThan(height - header.height - 8);
      await expect(page.locator("h1")).toHaveCount(1);
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toHaveText("Your Desk");
      const title = (await heading.boundingBox())!;
      expect(title.y, size).toBeGreaterThanOrEqual(box.y);
      expect(title.y + title.height, size).toBeLessThanOrEqual(box.y + box.height);
      expect(await page.evaluate(() => window.scrollY), size).toBe(0);
    }
  });

  test("shows the name under the heading when the shelves come back", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type === "webgl2") return null;
        return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
      } as typeof original;
    });
    await signUp(page, uniqueEmail("desk-layout-shelves"), NAME);
    await page.goto("/");
    await expect(page.locator("[data-desk-failed]")).toHaveAttribute("data-desk-failed", "webgl2");
    await expect(page.getByRole("heading", { level: 1, name: "Your Desk" })).toBeVisible();
    await expect(page.locator("main").getByText(NAME, { exact: true })).toBeVisible();
  });
});

test("on a phone the name shows under the heading, over the drawing board", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the drawing board is the phone's hero");
  await signUp(page, uniqueEmail("desk-layout-phone"), NAME);
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1, name: "Your Desk" })).toBeVisible();
  await expect(page.locator("main").getByText(NAME, { exact: true })).toBeVisible();
});
