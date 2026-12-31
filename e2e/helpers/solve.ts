import { expect, type Locator, type Page } from "@playwright/test";

type CrosswordCell = { row: number; col: number; letter: string };

/** Any solve page. Type keys may hold digits (`circle9`). */
export const SOLVE_URL = /\/puzzles\/[a-z0-9-]+\/[a-z0-9-]+$/;

/**
 * Resolves once React has hydrated every control of the page. The server renders them all before their chunks arrive,
 * the solver's last, and input that reaches one before then is lost.
 */
export async function pageReady(page: Page) {
  await page.waitForLoadState("load");
  await page.waitForFunction(() => {
    const controls = [...document.querySelectorAll("button, input:not([type=hidden]), textarea, select, [tabindex], [role=grid]")];
    const owned = (node: Element) => Object.keys(node).some((key) => key.startsWith("__reactFiber"));
    // A page with no control still waits for React to have started on it.
    return [...document.body.querySelectorAll("*")].some(owned) && controls.every(owned);
  });
}

export async function openPuzzle(
  page: Page,
  puzzle: { typeKey: string; slug: string },
) {
  await page.goto(`/puzzles/${puzzle.typeKey}/${puzzle.slug}`);
  await pageReady(page);
}

/** Resolves once React has hydrated the element, so input reaches its handlers. */
export async function hydrated(locator: Locator) {
  await expect
    .poll(() =>
      locator.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith("__reactFiber")),
      ),
    )
    .toBe(true);
}

/**
 * Opens a folded section of the desktop panel. Does nothing where the layout shows its content unfolded. A section
 * takes its state from React once it has hydrated, so the open state is confirmed after a pause.
 */
export async function openSection(page: Page, title: string) {
  const summary = page.locator("details > summary", { hasText: title });
  await hydrated(summary);
  if (!(await summary.isVisible())) return;
  const isOpen = () =>
    summary.evaluate(
      (element) => (element.parentElement as HTMLDetailsElement).open,
    );
  await expect(async () => {
    if (!(await isOpen())) await summary.click();
    // Time is what is tested: the section's state can close it again just after the press.
    await page.waitForTimeout(250);
    expect(await isOpen()).toBe(true);
  }).toPass({ timeout: 10_000 });
}

export async function typeAnagram(page: Page, letters: string) {
  const board = page.getByRole("group", { name: "Anagram", exact: true });
  await expect(board).toBeVisible();
  await board.focus();
  await page.keyboard.type(letters);
}

export const crosswordCell = (page: Page, { row, col }: CrosswordCell) =>
  page.locator(
    `[role="gridcell"][aria-label^="Row ${row + 1}, column ${col + 1},"]`,
  );

export async function fillCrossword(page: Page, cells: CrosswordCell[]) {
  for (const cell of cells) {
    await crosswordCell(page, cell).click();
    await page.keyboard.type(cell.letter);
  }
}

export const expectCellLetter = (page: Page, cell: CrosswordCell) =>
  expect(crosswordCell(page, cell)).toHaveAttribute(
    "aria-label",
    new RegExp(`, ${cell.letter}$`),
  );

/** Check is an inline button on every viewport. */
export async function clickCheck(page: Page) {
  await page.getByRole("button", { name: "Check", exact: true }).click();
}

export async function checkSolved(page: Page) {
  await clickCheck(page);
  await expect(page.getByText(/Solved in/)).toBeVisible();
}
