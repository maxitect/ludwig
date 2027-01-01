import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { firstPublishedSlug } from "./helpers/content";
import { hydrated, pageReady } from "./helpers/solve";

const PUZZLE_TYPES = [
  "acrostic",
  "anagram",
  "book-cipher",
  "caesar",
  "cctv-maze",
  "chess-problem",
  "circle9",
  "crossword",
  "detective-scene",
  "fillomino",
  "futoshiki",
  "gear-train",
  "gears",
  "kakuro",
  "keyword",
  "knights-knaves",
  "logic-grid",
  "napkin-maths",
  "nonogram",
  "norinori",
  "odd-one-out",
  "pictogram-cipher",
  "railroad",
  "reflections",
  "reverse-chess",
  "rota",
  "sightlines",
  "spot-difference",
  "star-battle",
  "sudoku",
  "troix",
  "word-ladder",
  "word-search",
  "word-wheel",
];

/** A phone has its own controls only on these layouts: the menu, the pad, the dock and the clue bar. */
const PHONE_TYPES = ["sudoku", "crossword", "reverse-chess", "caesar", "gears", "word-wheel"];

const PAGES = ["/", "/sign-in", "/sign-up", "/puzzles", "/reverse-chess", "/gears", "/this-week"];

/** The one letter long enough to scroll at 1280px. It is a trail step, so it 404s until its release date. */
const LONG_ACROSTIC = "/puzzles/acrostic/the-guest-register";

async function expectNoViolations(page: Page, builder: AxeBuilder) {
  const { violations } = await builder.analyze();
  expect(
    violations
      .filter(({ impact }) => impact === "serious" || impact === "critical")
      .map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target.join(" ")) })),
    page.url(),
  ).toEqual([]);
}

const wcag = (page: Page) => new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);

/** A control fades from its disabled colours as the page hydrates, and contrast is measured where it ends up. */
async function load(page: Page, go: () => Promise<unknown>) {
  await go();
  await pageReady(page);
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
}

/** The whole rule set in Paper, then the one rule a theme can change on the same page in Ink. Both follow the system. */
async function audit(page: Page, path: string) {
  await page.emulateMedia({ colorScheme: "light" });
  await load(page, () => page.goto(path));
  await expect(page.locator("main")).toBeVisible();
  await expectNoViolations(page, wcag(page));
  await page.emulateMedia({ colorScheme: "dark" });
  await load(page, () => page.reload());
  await expectNoViolations(page, new AxeBuilder({ page }).withRules(["color-contrast"]));
}

test.describe("axe, signed out", () => {
  for (const path of PAGES) {
    test(path, async ({ page, isMobile }) => {
      test.skip(isMobile && path !== "/" && path !== "/puzzles", "the same page on a phone");
      await audit(page, path);
    });
  }

  for (const type of PUZZLE_TYPES) {
    test(`/puzzles/${type}`, async ({ page, isMobile }) => {
      test.skip(isMobile && type !== "sudoku", "one list page stands for all on a phone");
      await audit(page, `/puzzles/${type}`);
    });
    test(`/puzzles/${type}/[slug]`, async ({ page, isMobile }) => {
      test.skip(isMobile && !PHONE_TYPES.includes(type), "no phone layout of its own");
      await audit(page, `/puzzles/${type}/${await firstPublishedSlug(type)}`);
    });
  }

  test("the sudoku variants and the long acrostic", async ({ page, isMobile }) => {
    test.skip(isMobile, "the same pages on a phone");
    for (const slug of ["torn-edges", "colour-bars", "safe-house", "roman-numerals"]) {
      await audit(page, `/puzzles/sudoku/${slug}`);
    }
    if ((await page.request.get(LONG_ACROSTIC)).status() !== 404) await audit(page, LONG_ACROSTIC);
  });
});

test("an acrostic letter taller than the board scrolls by keyboard", async ({ page, isMobile }) => {
  test.skip(isMobile, "the letter only scrolls in the desktop panel layout");
  await page.goto(`/puzzles/acrostic/${await firstPublishedSlug("acrostic")}`);
  const letter = page.getByRole("region", { name: "The letter, scrollable" });
  const message = page.getByRole("textbox", { name: "The hidden message" });
  await hydrated(message);
  await letter.evaluate((cell) => {
    cell.style.maxHeight = "8rem";
  });
  await expectNoViolations(page, new AxeBuilder({ page }).withRules(["scrollable-region-focusable"]));

  await message.press("Shift+Tab");
  await expect(letter).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => letter.evaluate((cell) => cell.scrollTop)).toBeGreaterThan(0);
});

test("axe, signed in: the Desk, the Casebook and Settings", async ({ page }) => {
  await signUp(page, uniqueEmail("a11y"));
  for (const path of ["/", "/casebook", "/settings"]) await audit(page, path);
});

test.describe("axe over a drawn scene", { tag: "@visual" }, () => {
  test("the Desk with a pile held, or the drawing board with a card held", async ({ page, isMobile }) => {
    await signUp(page, uniqueEmail("a11y-scene"));
    await page.goto("/");
    const scene = page.locator(isMobile ? "main [data-board-scene]" : "main [data-desk-scene]");
    await expect(scene).toHaveAttribute(isMobile ? "data-board-scene" : "data-desk-scene", "webgl", { timeout: 30_000 });
    await page.getByRole("navigation", { name: "Recommended", exact: true }).getByRole("link").first().focus();
    await expect(scene).toHaveAttribute(isMobile ? "data-group" : "data-held", "recommended");
    await expectNoViolations(page, wcag(page));
  });
});
