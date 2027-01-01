import { expect, test, type Page } from "@playwright/test";
import { QUICK_PLAY_KINDS } from "../src/config/quick-play";
import { signUp, uniqueEmail } from "./helpers/auth";
import { SOLVE_URL } from "./helpers/solve";

const header = (page: Page) => page.locator("[data-site-header]");
const headerPlay = (page: Page) =>
  header(page).getByRole("link", { name: "Play", exact: true });

async function expectNoOverlap(page: Page) {
  const boxes = await header(page)
    .locator("a:visible, button:visible")
    .evaluateAll((elements) =>
      elements.map((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return { left, right, top, bottom };
      }),
    );
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) {
      const apart =
        a.right <= b.left + 0.5 ||
        b.right <= a.left + 0.5 ||
        a.bottom <= b.top + 0.5 ||
        b.bottom <= a.top + 0.5;
      expect(apart, JSON.stringify({ a, b })).toBe(true);
    }
  }
}

test("the header Play button is in the bar on every page and starts a puzzle", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  for (const path of ["/", "/puzzles", "/this-week", "/about"]) {
    await page.goto(path);
    await expect(headerPlay(page)).toBeVisible();
    await expectNoOverlap(page);
  }
  await headerPlay(page).click();
  await page.waitForURL(SOLVE_URL);
  expect(errors).toEqual([]);
});

test("the header Play button is there signed in too", async ({ page }) => {
  await signUp(page, uniqueEmail("play-header"));
  for (const path of ["/", "/puzzles", "/this-week", "/about"]) {
    await page.goto(path);
    await expect(headerPlay(page)).toBeVisible();
    await expectNoOverlap(page);
  }
  await headerPlay(page).click();
  await page.waitForURL(SOLVE_URL);
});

test("the Collection offers Play anything and every kind before the categories", async ({
  page,
}) => {
  await page.goto("/puzzles");
  const strip = page.getByRole("region", { name: "Quick play" });
  const hrefs = await strip
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs).toEqual([
    "/play",
    ...QUICK_PLAY_KINDS.map(({ key }) => `/play/${key}`),
  ]);
  const before = await page.evaluate(() => {
    const quick = document.querySelector('[aria-label="Quick play"]');
    const heading = document.querySelector("main h2");
    return (
      !!quick &&
      !!heading &&
      !!(quick.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING)
    );
  });
  expect(before).toBe(true);
  await strip.getByRole("link", { name: "Crossword" }).click();
  await page.waitForURL(/\/puzzles\/crossword\/[a-z0-9-]+$/);
});

test("a type page has Play one for its type", async ({ page }) => {
  await page.goto("/puzzles/kakuro");
  const link = page.getByRole("link", { name: "Play one" });
  await expect(link).toHaveAttribute("href", "/play/kakuro");
  await link.click();
  await page.waitForURL(/\/puzzles\/kakuro\/[a-z0-9-]+$/);
});

test.describe("the Desk's shelves", () => {
  /** The 3D hero replaces the shelves from `sm` up when motion is allowed. */
  test.use({ reducedMotion: "reduce" });

  test("the Desk offers Play anything before any puzzle is started", async ({
    page,
  }) => {
    await signUp(page, uniqueEmail("play-desk"));
    await page.goto("/");
    const shelf = page.getByRole("region", { name: "Continue" });
    await expect(
      shelf.getByRole("link", { name: "Play anything" }),
    ).toHaveAttribute("href", "/play");
  });
});

test("the manifest lists the home-screen shortcuts", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(
    manifest.shortcuts.map((shortcut: { url: string }) => shortcut.url),
  ).toEqual(["/play", "/play/crossword", "/play/sudoku"]);
});

test("no link to /play is prefetched", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) =>
    requests.push(new URL(request.url()).pathname),
  );
  await page.goto("/puzzles");
  // Time is what is tested: a prefetch that should not happen has this long to happen.
  await page.waitForTimeout(5000);
  expect(requests.filter((path) => path.startsWith("/play"))).toEqual([]);
});
