import { expect, test, type Page } from "@playwright/test";
import { openCaseFile } from "./helpers/case-file";
import { pageReady } from "./helpers/solve";

const FIRST = "/puzzles/acrostic/the-guest-register";

test.beforeEach(async ({ page }) => {
  test.skip(
    (await page.request.get("/puzzles/accusation/the-accusation")).status() === 404,
    "the trail is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
});

/** The solve page's back link: the visible one, whichever layout shows it. */
const backLink = (page: Page) =>
  page.locator('a[aria-label^="Back to"]:visible, a:visible:has-text("Back to")').first();

/** A trail step's back link names the case file, and pressing it lands on the file already open. */
async function goesBackToOpenFile(page: Page) {
  await pageReady(page);
  const link = backLink(page);
  await expect(link).toHaveAttribute("href", "/snowed-in");
  await expect(link).toHaveAccessibleName(/^Back to the case file$/i);
  await link.click();
  await page.waitForURL("**/snowed-in");
  expect(await page.evaluate(() => document.documentElement.hasAttribute("data-case-open"))).toBe(true);
  await expect(page.getByRole("button", { name: "Open the case file" })).toBeHidden();
}

test("a step opened from the case file goes back to it", async ({ page }) => {
  await page.goto("/snowed-in");
  await openCaseFile(page);
  await page.getByRole("link", { name: "The Guest Register" }).filter({ visible: true }).first().click();
  await page.waitForURL(`**${FIRST}`);
  await goesBackToOpenFile(page);
});

test("a step loaded directly, in a fresh sitting, goes back to the file open", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(FIRST);
  await goesBackToOpenFile(page);
  await context.close();
});

test("a step reached from the Desk goes back to the case file, not the Desk", async ({ page }) => {
  await page.goto("/");
  await page.goto(FIRST, { referer: new URL("/", page.url()).href });
  await goesBackToOpenFile(page);
});

test("a step reached by Next clue goes back to the case file", async ({ page, isMobile }) => {
  test.skip(isMobile, "the solver is driven with a mouse and keyboard");
  test.setTimeout(60_000);
  await page.goto(FIRST);
  await pageReady(page);
  await page.getByRole("textbox", { name: "The hidden message" }).click();
  await page.keyboard.type("bell away room eleven sealed");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Next clue" }).filter({ visible: true }).click();
  await page.waitForURL("**/the-note-under-the-door");
  await goesBackToOpenFile(page);
});
