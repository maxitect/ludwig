import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { firstPublishedSlug } from "./helpers/content";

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

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const THEMES = ["paper", "ink"] as const;

/** The one letter long enough to scroll at 1280px. It is a trail step, so it 404s until its release date. */
const LONG_ACROSTIC = "/puzzles/acrostic/the-guest-register";

/** Signed-out visitors choose the theme in localStorage; a signed-in account's saved "system" setting follows the colour scheme. */
async function audit(
  page: Page,
  theme: (typeof THEMES)[number],
  path: string,
  signedIn = false,
) {
  if (signedIn) {
    await page.emulateMedia({ colorScheme: theme === "ink" ? "dark" : "light" });
  } else {
    await page.addInitScript(
      (value) => localStorage.setItem("theme", value),
      theme,
    );
  }
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  if (!signedIn) {
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  }
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();
  const count = (impact: string) =>
    violations.filter((v) => v.impact === impact).length;
  console.log(
    `A11Y ${theme} ${path}: ${count("serious")} serious, ${count("critical")} critical`,
  );
  expect(
    violations
      .filter(({ impact }) => impact === "serious" || impact === "critical")
      .map(({ id, nodes }) => ({
        id,
        targets: nodes.map((n) => n.target.join(" ")),
      })),
  ).toEqual([]);
}

test.describe("axe, signed out", () => {
  test.describe.configure({ timeout: 90_000 });

  for (const theme of THEMES) {
    for (const path of [
      "/",
      "/sign-in",
      "/sign-up",
      "/puzzles",
      "/reverse-chess",
      "/gears",
      "/this-week",
      "/puzzles/sudoku/torn-edges",
      "/puzzles/sudoku/colour-bars",
      "/puzzles/sudoku/safe-house",
      "/puzzles/sudoku/roman-numerals",
    ]) {
      test(`${theme} ${path}`, async ({ page }) => audit(page, theme, path));
    }

    test(`${theme} ${LONG_ACROSTIC}`, async ({ page }) => {
      const response = await page.request.get(LONG_ACROSTIC);
      test.skip(response.status() === 404, "trail step 1 is not released");
      await audit(page, theme, LONG_ACROSTIC);
    });

    for (const type of PUZZLE_TYPES) {
      test(`${theme} /puzzles/${type}`, async ({ page }) =>
        audit(page, theme, `/puzzles/${type}`));
      test(`${theme} /puzzles/${type}/[slug]`, async ({ page }) =>
        audit(
          page,
          theme,
          `/puzzles/${type}/${await firstPublishedSlug(type)}`,
        ));
    }
  }
});

test("an acrostic letter taller than the board scrolls by keyboard", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "the letter only scrolls in the desktop panel layout");
  await page.goto(`/puzzles/acrostic/${await firstPublishedSlug("acrostic")}`);
  await page.waitForLoadState("networkidle");
  const letter = page.getByRole("region", { name: "The letter, scrollable" });
  await letter.evaluate((cell) => {
    cell.style.maxHeight = "8rem";
  });
  const { violations } = await new AxeBuilder({ page })
    .withRules(["scrollable-region-focusable"])
    .analyze();
  expect(violations).toEqual([]);

  await page
    .getByRole("textbox", { name: "The hidden message" })
    .press("Shift+Tab");
  await expect(letter).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect
    .poll(() => letter.evaluate((cell) => cell.scrollTop))
    .toBeGreaterThan(0);
});

test.describe("axe, signed in", () => {
  for (const theme of THEMES) {
    for (const path of ["/", "/casebook", "/settings"]) {
      test(`${theme} ${path}`, async ({ page }) => {
        await signUp(page, uniqueEmail("a11y"));
        await audit(page, theme, path, true);
      });
    }

    test(`${theme} / with the Desk's scene drawn and a pile held`, { tag: "@visual" }, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "phones have the drawing board");
      await signUp(page, uniqueEmail("a11y-desk"));
      await audit(page, theme, "/", true);
      const scene = page.locator("[data-desk-scene]");
      await expect(scene).toHaveAttribute("data-desk-scene", "webgl", {
        timeout: 45_000,
      });
      await page
        .getByRole("navigation", { name: "Recommended", exact: true })
        .getByRole("link")
        .first()
        .focus();
      await expect(scene).toHaveAttribute("data-held", "recommended");
      const { violations } = await new AxeBuilder({ page })
        .withTags(WCAG_TAGS)
        .analyze();
      expect(
        violations
          .filter(({ impact }) => impact === "serious" || impact === "critical")
          .map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target.join(" ")) })),
      ).toEqual([]);
    });

    test(`${theme} / with the drawing board drawn and a card held`, { tag: "@visual" }, async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, "the drawing board is the phone Desk");
      await signUp(page, uniqueEmail("a11y-board"));
      await audit(page, theme, "/", true);
      const scene = page.locator("[data-board-scene]");
      await expect(scene).toHaveAttribute("data-board-scene", "webgl", {
        timeout: 45_000,
      });
      await page
        .getByRole("navigation", { name: "Recommended", exact: true })
        .getByRole("link")
        .first()
        .focus();
      await expect(scene).toHaveAttribute("data-group", "recommended");
      await expect(scene).toHaveAttribute("data-held", "0");
      const { violations } = await new AxeBuilder({ page })
        .withTags(WCAG_TAGS)
        .analyze();
      expect(
        violations
          .filter(({ impact }) => impact === "serious" || impact === "critical")
          .map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target.join(" ")) })),
      ).toEqual([]);
    });
  }
});
