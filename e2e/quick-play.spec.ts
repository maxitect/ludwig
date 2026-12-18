import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { crosswordBySlug, sudokuPuzzle } from "./helpers/content";
import { solveOpenGearsPuzzle } from "./helpers/gears";
import { databaseAvailable, publishedPuzzles, puzzleIdFor } from "./helpers/db";
import {
  checkSolved,
  fillCrossword,
  hydrated,
  SOLVE_URL,
} from "./helpers/solve";

const SIZE = 9;

const slugOf = (page: Page) => new URL(page.url()).pathname.split("/").pop()!;

async function play(page: Page, kind: string) {
  await page.goto(`/play/${kind}`);
  await page.waitForURL(SOLVE_URL);
  return slugOf(page);
}

const cell = (page: Page, row: number, col: number) =>
  page.locator(
    `[role="gridcell"][aria-label^="Row ${row + 1}, column ${col + 1},"]`,
  );

async function tabIntoGrid(page: Page) {
  const grid = page.getByRole("grid", { name: "Sudoku" });
  await expect(grid).toBeVisible();
  await hydrated(grid);
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    const inGrid = await page.evaluate(
      () => document.activeElement?.getAttribute("role") === "gridcell",
    );
    if (inGrid) return;
  }
  throw new Error("The sudoku grid never received keyboard focus");
}

test("a crossword opens and Back returns to the page before", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/puzzles");
  await page.goto("/play/crossword");
  await page.waitForURL(SOLVE_URL);
  expect(page.url()).toContain("/puzzles/crossword/");
  await expect(page.getByRole("grid").first()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/puzzles$/);
  expect(errors).toEqual([]);
});

test("a solved crossword is not offered again", async ({ page, context }) => {
  const first = await play(page, "crossword");
  const puzzle = await crosswordBySlug(first);
  await page.waitForLoadState("networkidle");
  await fillCrossword(page, puzzle.cells);
  await checkSolved(page);

  const next = await context.newPage();
  expect(await play(next, "crossword")).not.toBe(first);
});

test("pressing play twice in one sitting gives two different puzzles", async ({ page }) => {
  const first = await play(page, "sudoku");
  await page.goBack();
  expect(await play(page, "sudoku")).not.toBe(first);
});

test("an unfinished sudoku is resumed by account, and a solved one is not", async ({ page }) => {
  await signUp(page, uniqueEmail("quick-play"));
  const sudoku = await sudokuPuzzle();
  const firstEmpty = sudoku.solution.find(
    ({ row, col }) => !sudoku.givens.some((g) => g.row === row && g.col === col),
  )!;

  await page.goto(`/puzzles/sudoku/${sudoku.slug}`);
  await tabIntoGrid(page);
  await cell(page, firstEmpty.row, firstEmpty.col).click();
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      "next-action" in response.request().headers(),
  );
  await page.keyboard.press(String(firstEmpty.digit));
  await saved;

  await page.goto("/play/sudoku");
  await page.waitForURL(SOLVE_URL);
  expect(slugOf(page)).toBe(sudoku.slug);
  await expect(cell(page, firstEmpty.row, firstEmpty.col)).toHaveAttribute(
    "aria-label",
    new RegExp(`, ${firstEmpty.digit}$`),
  );

  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await tabIntoGrid(page);
  for (let row = 0; row < SIZE; row++) {
    const forward = row % 2 === 0;
    for (let step = 0; step < SIZE; step++) {
      const col = forward ? step : SIZE - 1 - step;
      await page.keyboard.press(String(sudoku.solution[row * SIZE + col].digit));
      if (step < SIZE - 1) {
        await page.keyboard.press(forward ? "ArrowRight" : "ArrowLeft");
      }
    }
    if (row < SIZE - 1) await page.keyboard.press("ArrowDown");
  }
  await expect(page.getByText(/Solved in/)).toBeVisible();

  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  expect(await play(page, "sudoku")).not.toBe(sudoku.slug);
});

test("any puzzle, a type key and an unknown kind", async ({ page, request }) => {
  await page.goto("/play");
  await page.waitForURL(SOLVE_URL);

  await page.goto("/play/kakuro");
  await page.waitForURL(/\/puzzles\/kakuro\//);

  const response = await request.get("/play/not-a-kind");
  expect(response.status()).toBe(404);
});

test("a finished kind says so, and one of its links picks from another kind", async ({ page }) => {
  test.skip(!databaseAvailable, "needs the puzzle ids from the database");
  const ladders = (await publishedPuzzles()).filter(
    ({ typeKey }) => typeKey === "word-ladder",
  );
  const ids = await Promise.all(
    ladders.map(({ slug }) => puzzleIdFor("word-ladder", slug)),
  );
  await page.goto("/puzzles");
  await page.evaluate((solved) => {
    for (const id of solved) {
      localStorage.setItem(
        `ludwig:progress:${id}`,
        JSON.stringify({ typeKey: "word-ladder", startedAt: 1, completedAt: 2 }),
      );
    }
  }, ids);

  await page.goto("/play/word-ladder");
  await expect(page.getByText(/solved every word ladder/i)).toBeVisible();
  await page.getByRole("link", { name: "Sudoku" }).click();
  await page.waitForURL(/\/puzzles\/sudoku\//);
});

const pickedSlug = (page: Page, previous: string) =>
  expect
    .poll(
      () => {
        const slug = SOLVE_URL.test(page.url()) ? slugOf(page) : null;
        return slug !== null && slug !== previous ? slug : null;
      },
      { timeout: 20_000 },
    )
    .not.toBeNull()
    .then(() => slugOf(page));

test("reaching play by client navigation three times picks each time", async ({ page }) => {
  let slug = await play(page, "gears");
  await page.waitForLoadState("networkidle");
  for (let visit = 0; visit < 2; visit++) {
    await page.evaluate(() =>
      (
        window as unknown as { next: { router: { push(href: string): void } } }
      ).next.router.push("/play/gears"),
    );
    slug = await pickedSlug(page, slug);
  }
});

for (const signedIn of [false, true]) {
  test(`the solved footer's Another link picks again three times running, signed ${signedIn ? "in" : "out"}`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    if (signedIn) await signUp(page, uniqueEmail("quick-play-again"));
    let slug = await play(page, "gears");
    const seen = new Set<string>();
    for (let round = 0; round < 3; round++) {
      seen.add(slug);
      await page.waitForLoadState("networkidle");
      await solveOpenGearsPuzzle(page);
      await page
        .getByTestId("solved-footer")
        .filter({ visible: true })
        .getByRole("link", { name: /^Another gear/ })
        .click();
      slug = await pickedSlug(page, slug);
    }
    expect(seen.size).toBe(3);
  });
}

test("a pick that never returns shows Try again and a link, and Try again picks", async ({ page }) => {
  let release: (() => void) | undefined;
  let picks = 0;
  await page.route("**/play/gears", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    picks += 1;
    if (picks > 1) return route.continue();
    await new Promise<void>((resolve) => (release = resolve));
    await route.continue().catch(() => {});
  });
  await page.goto("/play/gears");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole("link", { name: "Browse gears puzzles" })).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.waitForURL(SOLVE_URL);
  expect(picks).toBe(2);
  release?.();
});
