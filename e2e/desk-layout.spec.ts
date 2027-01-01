import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";

const NAME = "Desk Layout Tester";

/** The Desk hero's name, not the Casebook title page's copy laid out in the stage. */
const deskName = (page: Page) => page.locator("main").getByText(NAME, { exact: true }).and(page.locator(":not([data-book-region] *)"));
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
      const hero = page.locator("main [data-desk-scene]");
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
    await expect(deskName(page)).toBeVisible();
  });
});

/** Portrait sizes the easel must fit on first load (T231): phones and portrait tablets. */
const PORTRAIT = [[360, 780], [375, 667], [390, 844], [412, 915], [430, 932], [768, 1024], [820, 1180], [1024, 1366]] as const;

const shown = (page: Page) =>
  page.evaluate(() => ({
    board: document.querySelector("[data-board-scene]")!.getClientRects().length > 0,
    desk: document.querySelector("[data-desk-scene]")!.getClientRects().length > 0,
  }));

test.describe("the Desk's hero by the screen's shape", () => {
  test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

  test("the easel shows where the screen is taller than wide, the desk elsewhere, and resizing swaps them in place", async ({ page }) => {
    await holdScene(page);
    await signUp(page, uniqueEmail("desk-shape"), NAME);
    for (const [width, height, board] of [
      [768, 1024, true],
      [820, 1180, true],
      [1024, 768, false],
      [1180, 820, false],
      [800, 800, false],
      [844, 390, false],
      [390, 844, true],
    ] as const) {
      await page.setViewportSize({ width, height });
      if (width === 768) await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect.poll(() => shown(page), `${width}x${height}`).toEqual({ board, desk: !board });
    }
    expect(await page.evaluate(() => performance.getEntriesByType("navigation").length)).toBe(1);
  });

  test("the easel fills the screen under the header with the one small heading at its top left", async ({ page }) => {
    await holdScene(page);
    await signUp(page, uniqueEmail("desk-easel-fit"), NAME);
    for (const [width, height] of PORTRAIT) {
      const size = `${width}x${height}`;
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const hero = page.locator("main [data-board-scene]");
      await expect(hero, size).toBeVisible();
      const header = (await page.locator("[data-site-header]").boundingBox())!;
      const box = (await hero.boundingBox())!;
      expect(Math.abs(box.y - (header.y + header.height)), size).toBeLessThanOrEqual(1);
      expect(box.y + box.height, size).toBeLessThanOrEqual(height);
      expect(box.height, size).toBeGreaterThan(height - header.height - 8);
      await expect(page.locator("h1")).toHaveCount(1);
      const heading = page.getByRole("heading", { level: 1, name: "Your Desk" });
      const title = (await heading.boundingBox())!;
      expect(title.y, size).toBeGreaterThanOrEqual(box.y);
      expect(title.x + title.width, size).toBeLessThan(width / 2);
      expect(title.height, size).toBeLessThan(32);
      expect((await deskName(page).boundingBox())!.width, `${size}: no name banner`).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => window.scrollY), size).toBe(0);
    }
    const heading = page.getByRole("heading", { level: 1, name: "Your Desk" });
    expect(await heading.evaluate((node) => getComputedStyle(node).userSelect)).not.toBe("none");
    await heading.click({ clickCount: 3 });
    expect((await page.evaluate(() => window.getSelection()?.toString() ?? "")).trim()).toMatch(/^your desk$/i);
    await expect(page.getByRole("region", { name: "Your favourites" })).toBeAttached();
  });

  test("the desk fits a landscape phone under the header", async ({ page }) => {
    await holdScene(page);
    await signUp(page, uniqueEmail("desk-landscape-fit"), NAME);
    for (const [width, height] of [[844, 390], [667, 375], [932, 430]]) {
      const size = `${width}x${height}`;
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const hero = page.locator("main [data-desk-scene]");
      await expect(hero, size).toBeVisible();
      const header = (await page.locator("[data-site-header]").boundingBox())!;
      const box = (await hero.boundingBox())!;
      expect(Math.abs(box.y - (header.y + header.height)), size).toBeLessThanOrEqual(1);
      expect(box.y + box.height, size).toBeLessThanOrEqual(height);
      expect(box.height, size).toBeGreaterThan(height - header.height - 8);
    }
  });
});
