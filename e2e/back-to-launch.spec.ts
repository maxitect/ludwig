import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { SOLVE_URL } from "./helpers/solve";

test.use({ reducedMotion: "reduce" });

const SOLVE_LINK = 'a[href^="/puzzles/"]:visible';

/** The solve page's back link: the visible one, whichever layout shows it. */
const backLink = (page: Page) =>
  page.locator('a[aria-label^="Back to"]:visible, a:visible:has-text("Back to")').first();

async function openFirstPuzzle(page: Page, from: string) {
  if (from === "/") await signUp(page, uniqueEmail("back-desk"));
  await page.goto(from);
  await page.waitForLoadState("networkidle");
  if (from === "/" || from === "/puzzles") {
    await page.getByRole("link", { name: "Play anything" }).first().click();
    await page.waitForURL(SOLVE_URL);
    return;
  }
  const links = page.locator(SOLVE_LINK);
  const hrefs = await links.evaluateAll((anchors) =>
    anchors.map((a) => a.getAttribute("href") ?? ""),
  );
  const index = hrefs.findIndex((href) => /^\/puzzles\/[a-z0-9-]+\/[^/]+$/.test(href));
  expect(index, `a puzzle link on ${from}`).toBeGreaterThanOrEqual(0);
  await links.nth(index).click();
  await page.waitForURL(SOLVE_URL);
}

async function expectBack(page: Page, href: string, label: RegExp | string) {
  const link = backLink(page);
  await expect(link).toHaveAttribute("href", href);
  await expect(link).toHaveAccessibleName(label);
}

const hubs = [
  ["/", "the Desk"],
  ["/reverse-chess", "Reverse Chess"],
  ["/gears", "Gears"],
  ["/this-week", "This Week"],
  ["/puzzles", "the Collection"],
  ["/puzzles/crossword", "Crossword"],
] as const;

for (const [path, name] of hubs) {
  test(`a puzzle opened from ${path} goes back to it`, async ({ page }) => {
    await openFirstPuzzle(page, path);
    await expectBack(page, path, new RegExp(`^Back to ${name}$`, "i"));
  });
}

test("a puzzle opened by the header Play button goes back to the page Play was pressed on", async ({
  page,
}) => {
  await page.goto("/this-week");
  await page.waitForLoadState("networkidle");
  await page
    .locator("[data-site-header]")
    .getByRole("link", { name: "Play", exact: true })
    .click();
  await page.waitForURL(SOLVE_URL);
  await expectBack(page, "/this-week", /^Back to This Week$/i);
});

test("Play pressed on a type page goes back to it under that type's name", async ({ page }) => {
  await page.goto("/puzzles/word-search");
  await page.waitForLoadState("networkidle");
  await page
    .locator("[data-site-header]")
    .getByRole("link", { name: "Play", exact: true })
    .click();
  await page.waitForURL(SOLVE_URL);
  await expectBack(page, "/puzzles/word-search", /^Back to The Fob-Off$/i);
});

test("a puzzle opened directly goes back to its type page", async ({ page }) => {
  await page.goto("/puzzles/crossword");
  await page.waitForLoadState("networkidle");
  const href = await page
    .locator(SOLVE_LINK)
    .evaluateAll(
      (anchors) =>
        anchors
          .map((a) => a.getAttribute("href") ?? "")
          .find((h) => /^\/puzzles\/crossword\/[^/]+$/.test(h)) ?? "",
    );
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(href);
  await expectBack(page, "/puzzles/crossword", /^Back to Crossword$/i);
});

test("a crafted origin is ignored", async ({ page }) => {
  await page.goto("/puzzles/crossword");
  await page.waitForLoadState("networkidle");
  const href = await page
    .locator(SOLVE_LINK)
    .evaluateAll(
      (anchors) =>
        anchors
          .map((a) => a.getAttribute("href") ?? "")
          .find((h) => /^\/puzzles\/crossword\/[^/]+$/.test(h)) ?? "",
    );
  await page.evaluate(() =>
    sessionStorage.setItem("ludwig:launch-origin", "https://evil.example/x"),
  );
  await page.goto(href);
  await expectBack(page, "/puzzles/crossword", /^Back to Crossword$/i);
});
