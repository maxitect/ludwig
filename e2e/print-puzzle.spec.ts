import { expect, test, type Page } from "@playwright/test";
import { PRINTABLE_TYPES } from "../src/config/printable";
import {
  anagramPuzzle,
  firstPublishedSlug,
  largestCrypticCrosswordPuzzle,
  logicGridPuzzle,
  quickCrosswordPuzzle,
  sudokuPuzzle,
} from "./helpers/content";
import { checkSolved, crosswordCell, openPuzzle, typeAnagram } from "./helpers/solve";

test.skip(({ browserName }) => browserName !== "chromium", "page.pdf is Chromium only");

const MARGIN = { top: "12mm", bottom: "12mm", left: "12mm", right: "12mm" };

const cell = (page: Page, row: number, col: number) =>
  page.locator(`[role="gridcell"][aria-label^="Row ${row + 1}, column ${col + 1},"]`);

async function pdfPages(page: Page, format: "A4" | "Letter") {
  const pdf = await page.pdf({ format, margin: MARGIN });
  return (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
}

/** What the browser does when it opens the print dialog: events first, then the print media. */
async function printMedia(page: Page) {
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
}

/** Named here, not read from the config, so CI picks this spec for a change to any of these types. */
const PRINTED = [
  "sudoku",
  "futoshiki",
  "kakuro",
  "fillomino",
  "nonogram",
  "norinori",
  "star-battle",
  "sightlines",
  "crossword",
  "word-search",
  "word-wheel",
  "anagram",
  "acrostic",
  "logic-grid",
  "caesar",
  "keyword",
  "pictogram-cipher",
  "circle9",
  "word-ladder",
  "napkin-maths",
  "odd-one-out",
];

test("the spec covers every printable type", () => {
  expect(new Set(PRINTED)).toEqual(PRINTABLE_TYPES);
});

for (const typeKey of PRINTED) {
  test(`${typeKey} prints on one A4 page without the site's chrome`, async ({ page }, info) => {
    test.slow();
    const slug = await firstPublishedSlug(typeKey);
    await openPuzzle(page, { typeKey, slug });
    await expect(page.getByTestId("solver")).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-site-header]")).toBeHidden();
    await expect(page.getByRole("button", { name: "Check", exact: true })).toBeHidden();
    await expect(page.getByRole("button", { name: "Reset", exact: true })).toBeHidden();
    await expect(page.getByRole("group", { name: "Keyboard" })).toBeHidden();
    await expect(page.getByText(/Elapsed time/)).toBeHidden();
    await expect(page.locator("[data-print-header]")).toBeVisible();
    await expect(page.locator("[data-print-footer]")).toContainText(
      `/puzzles/${typeKey}/${slug}`,
    );
    await expect(page.locator("[data-print-footer]")).toContainText("unofficial fan site", {
      ignoreCase: true,
    });
    const sheet = await page.locator("[data-solve-mode]").boundingBox();
    expect(sheet?.height ?? 0, "the board is printed, not clipped away").toBeGreaterThan(300);
    expect(await pdfPages(page, "A4")).toBe(1);
    await page.screenshot({
      path: `.verification/T273/print-${typeKey}-${info.project.name}.png`,
      fullPage: true,
    });
  });
}

test("a half-solved sudoku prints as set", async ({ page }) => {
  const sudoku = await sudokuPuzzle();
  const given = sudoku.givens[0];
  const isGiven = (row: number, col: number) =>
    sudoku.givens.some((g) => g.row === row && g.col === col);
  const [first, second] = sudoku.solution.filter(({ row, col }) => !isGiven(row, col));
  await openPuzzle(page, sudoku);
  await cell(page, first.row, first.col).click();
  await page.keyboard.press(String(first.digit));
  await cell(page, second.row, second.col).click();
  await page.keyboard.press("n");
  await page.keyboard.press("2");
  await page.keyboard.press("7");
  await page.keyboard.press("n");
  await expect(cell(page, first.row, first.col)).toHaveAttribute(
    "aria-label",
    new RegExp(`, ${first.digit}$`),
  );

  await printMedia(page);
  await expect(cell(page, given.row, given.col)).toContainText(String(given.digit));
  await expect(cell(page, first.row, first.col)).not.toContainText(String(first.digit));
  await expect(cell(page, second.row, second.col)).not.toContainText("2");
  await expect(cell(page, second.row, second.col)).not.toContainText("7");

  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await page.emulateMedia({ media: "screen" });
  await expect(cell(page, first.row, first.col)).toHaveAttribute(
    "aria-label",
    new RegExp(`, ${first.digit}$`),
  );
  await expect(cell(page, second.row, second.col)).toContainText("2");
  await expect(cell(page, second.row, second.col)).toContainText("7");
});

test("a checked sudoku prints without its error marks", async ({ page }) => {
  test.slow();
  const sudoku = await sudokuPuzzle();
  await openPuzzle(page, sudoku);
  const empty = page.locator('[role="gridcell"][aria-label$=", empty"]');
  for (let left = await empty.count(); left > 0; left--) {
    await empty.first().click();
    await page.keyboard.press("1");
  }
  await page.getByRole("button", { name: "Check", exact: true }).click();
  const marked = page.locator('[role="gridcell"][aria-label*="breaks a rule"]');
  await expect(marked.first()).toBeVisible();

  await printMedia(page);
  await expect(marked).toHaveCount(0);
});

test("a solved puzzle prints without its solved footer and result slip", async ({ page }) => {
  const anagram = await anagramPuzzle();
  await openPuzzle(page, anagram);
  await typeAnagram(page, anagram.letters);
  await checkSolved(page);
  await expect(page.getByTestId("share-slip")).toBeVisible();

  await printMedia(page);
  await expect(page.getByTestId("solved-footer")).toBeHidden();
  await expect(page.getByTestId("share-slip")).toBeHidden();
  await expect(page.locator("[data-print-header]")).toBeVisible();
});

test("a half-filled crossword prints as set", async ({ page }) => {
  const crossword = await quickCrosswordPuzzle();
  const [first] = crossword.cells;
  await openPuzzle(page, crossword);
  await crosswordCell(page, first).click();
  await page.keyboard.type(first.letter);
  await expect(crosswordCell(page, first)).toHaveAttribute(
    "aria-label",
    new RegExp(`, ${first.letter}$`),
  );

  await printMedia(page);
  await expect(crosswordCell(page, first)).not.toHaveAttribute(
    "aria-label",
    new RegExp(`, ${first.letter}$`),
  );
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(crosswordCell(page, first)).toHaveAttribute(
    "aria-label",
    new RegExp(`, ${first.letter}$`),
  );
});

test.describe("the densest types", () => {
  test("fit US Letter on one page", async ({ page }) => {
    test.slow();
    const cryptic = await largestCrypticCrosswordPuzzle();
    const targets = [
      cryptic,
      await logicGridPuzzle(true),
      await logicGridPuzzle(false),
      { typeKey: "logic-grid", slug: "manifest" },
      { typeKey: "kakuro", slug: await firstPublishedSlug("kakuro") },
    ];
    for (const target of targets) {
      await openPuzzle(page, target);
      await expect(page.getByTestId("solver")).toBeVisible();
      await page.emulateMedia({ media: "print" });
      const sheet = await page.locator("[data-solve-mode]").boundingBox();
      expect(sheet?.height ?? 0, `${target.typeKey} is printed, not clipped away`).toBeGreaterThan(300);
      expect(await pdfPages(page, "Letter"), target.typeKey).toBe(1);
      expect(await pdfPages(page, "A4"), target.typeKey).toBe(1);
      await page.emulateMedia({ media: "screen" });
    }
  });
});

test.describe("the action", () => {
  test("Print is offered on a printable type and calls window.print", async ({ page }) => {
    const slug = await firstPublishedSlug("sudoku");
    await openPuzzle(page, { typeKey: "sudoku", slug });
    await page.evaluate(() => {
      (window as unknown as { printed: number }).printed = 0;
      window.print = () => {
        (window as unknown as { printed: number }).printed++;
      };
    });
    const menu = page.getByRole("button", { name: "Puzzle menu" });
    if (await menu.isVisible()) {
      await menu.click();
      await page.getByRole("menuitem", { name: "Print" }).click();
    } else {
      await page.getByRole("button", { name: "Print", exact: true }).first().click();
    }
    expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  });

  for (const typeKey of ["reverse-chess", "gears"]) {
    test(`Print is not offered on ${typeKey}, which cannot be printed`, async ({ page }) => {
      const slug = await firstPublishedSlug(typeKey);
      await openPuzzle(page, { typeKey, slug });
      await expect(page.getByRole("button", { name: "Print", exact: true })).toHaveCount(0);
      const menu = page.getByRole("button", { name: "Puzzle menu" });
      if (await menu.isVisible()) {
        await menu.click();
        await expect(page.getByRole("menuitem", { name: "Report a problem with this puzzle" })).toBeVisible();
      }
      await expect(page.getByRole("menuitem", { name: "Print" })).toHaveCount(0);
    });
  }
});
