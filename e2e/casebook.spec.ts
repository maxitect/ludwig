import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { databaseAvailable } from "./helpers/db";
import { seedCasebook } from "./helpers/casebook";

const THREE_MARKER = "THREE.";

const threeRequests = (page: Page) => {
  const urls: string[] = [];
  page.on("response", async (response) => {
    if (!response.url().endsWith(".js")) return;
    const body = await response.text().catch(() => "");
    if (body.includes(THREE_MARKER)) urls.push(response.url());
  });
  return urls;
};

const pages = (page: Page) => page.locator("[data-book-page]");

/** Where no scene shows, `/casebook` is today's 2D Casebook: its pages in flow under its heading, nothing of the Desk. */
async function expectFlat(page: Page) {
  await expect(page.getByRole("heading", { level: 1, name: /Casebook/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Streaks and totals/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /By category/ })).toBeVisible();
  for (const node of await pages(page).all()) await expect(node).toHaveCSS("transform", "none");
  await expect(page.getByRole("heading", { name: "Your Desk" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Also on the desk" })).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
}

/** From the Desk, the header's Casebook link is an ordinary link to the 2D Casebook where no scene shows (T250). */
async function openFromDesk(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Casebook" }).click();
  } else {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Casebook" }).click();
  }
  await expect(page).toHaveURL((url) => url.pathname === "/casebook" && url.hash === "", { timeout: 30_000 });
  await expectFlat(page);
}

/** The Desk's own URLs never show the Casebook's pages, with or without a scene. */
async function expectDesk(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Your Desk" })).toBeVisible();
  await expect(pages(page).first()).toBeAttached();
  await expect(page.getByRole("heading", { name: /Streaks and totals/ })).toHaveCount(0);
  await expect(page.locator("[data-book-region]")).toHaveAttribute("aria-hidden", "true");
}

test.describe("the Casebook without the scene", () => {
  test.skip(!databaseAvailable, "seeds solves");

  test("reduced motion shows the 2D Casebook and loads no three.js", async ({ page, isMobile }) => {
    const email = uniqueEmail("casebook-reduced");
    await signUp(page, email);
    await seedCasebook(email);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const three = threeRequests(page);
    await page.goto("/casebook");
    await expectFlat(page);
    await expectDesk(page);
    await openFromDesk(page, isMobile);
    await page.waitForTimeout(1000);
    expect(three).toEqual([]);
  });

  test("no WebGL shows the 2D Casebook and loads no three.js", async ({ page, isMobile }) => {
    const email = uniqueEmail("casebook-nowebgl");
    await signUp(page, email);
    await seedCasebook(email);
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
        return String(args[0]).startsWith("webgl") ? null : getContext.apply(this, args);
      } as typeof getContext;
    });
    const three = threeRequests(page);
    await page.goto("/casebook");
    await expect(page.locator("[data-desk-failed]").first()).toBeAttached({ timeout: 15_000 });
    await expectFlat(page);
    await expectDesk(page);
    await openFromDesk(page, isMobile);
    expect(three).toEqual([]);
  });

  test("no JavaScript shows the Casebook's heading and nothing of the Desk", async ({ page, browser }) => {
    const email = uniqueEmail("casebook-nojs");
    await signUp(page, email);
    await seedCasebook(email);
    const context = await browser.newContext({ javaScriptEnabled: false, storageState: await page.context().storageState() });
    const flat = await context.newPage();
    const three = threeRequests(flat);
    await flat.goto("/casebook");
    await expect(flat.getByRole("heading", { level: 1, name: /Casebook/ })).toBeVisible();
    await expect(flat.getByRole("heading", { name: "Your Desk" })).toBeHidden();
    await expect(flat.locator("canvas")).toHaveCount(0);
    expect(three).toEqual([]);
    await context.close();
  });
});
