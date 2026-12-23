import { expect, test, type Locator, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle, sudokuPuzzle } from "./helpers/content";
import { hydrated, openPuzzle } from "./helpers/solve";

/** How long the code that reads a saved copy is held back: far longer than a player takes to start typing. */
const HOLD_MS = 2_000;

/**
 * Makes the pick-up of a device's copy slow. The code that checks a copy loads only when there is one, so the
 * scripts a visit without a copy asks for are let through, and any other is held once `hold` has been called.
 */
async function slowPickUp(page: Page) {
  const usual = new Set<string>();
  const pickUp = { holding: false, held: 0 };
  await page.route("**/_next/static/**/*.js", async (route) => {
    const url = route.request().url();
    if (!pickUp.holding) usual.add(url);
    else if (!usual.has(url)) {
      pickUp.held++;
      await new Promise((resolve) => setTimeout(resolve, HOLD_MS));
    }
    await route.continue().catch(() => {});
  });
  return pickUp;
}

/** Resolves as soon as the board takes input. */
async function takesInput(board: Locator) {
  await hydrated(board);
  await expect(async () => {
    await board.focus();
    await expect(board).toBeFocused({ timeout: 100 });
  }).toPass({ intervals: [20], timeout: 10_000 });
}

/** The clock shows once the device's copy has been looked for. */
const pickedUp = (page: Page) => expect(page.getByText("Elapsed time")).toBeAttached({ timeout: 10_000 });

const anagramBoard = (page: Page) => page.getByRole("group", { name: "Anagram", exact: true });
const slots = (page: Page) => page.getByRole("button", { name: /^Slot \d+, / });
const expectPlaced = async (page: Page, letters: string) => {
  await expect(slots(page)).toHaveCount(letters.length);
  expect((await slots(page).allTextContents()).join("")).toBe(letters);
};

/** A server action sent with this answer in it. */
const saveOf = (page: Page, answer: string) =>
  page.waitForResponse((response) => {
    const request = response.request();
    return Boolean(request.headers()["next-action"] && request.postData()?.includes(`"${answer}"`));
  });

test.describe("letters typed as soon as the board takes input", () => {
  test.skip(({ isMobile }) => isMobile, "typed on a hardware keyboard");

  for (const signedIn of [false, true]) {
    for (const copy of [false, true]) {
      test(`are kept and saved, ${signedIn ? "signed in" : "signed out"}, ${copy ? "with" : "without"} a device copy`, async ({
        page,
      }) => {
        const anagram = await anagramPuzzle();
        const path = `/puzzles/${anagram.typeKey}/${anagram.slug}`;
        const answer = anagram.letters.slice(0, -1);
        let typed = 0;
        if (signedIn) await signUp(page, uniqueEmail("device-copy"));
        const pickUp = await slowPickUp(page);
        await openPuzzle(page, anagram);

        if (copy) {
          await takesInput(anagramBoard(page));
          await pickedUp(page);
          const first = signedIn ? saveOf(page, answer.slice(0, 2)) : null;
          await page.keyboard.type(answer.slice(0, 2));
          await first;
          typed = 2;
          if (signedIn) {
            // A save that never arrives leaves the device ahead of the account.
            await page.route(`**${path}`, (route) =>
              route.request().method() === "POST" ? route.abort() : route.fallback(),
            );
            await page.keyboard.type(answer[2]);
            await expect
              .poll(() => page.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith("ludwig:progress:"))))
              .toBe(true);
            typed = 3;
          }
        }

        pickUp.holding = true;
        await page.goto("about:blank");
        if (copy && signedIn) await page.unroute(`**${path}`);
        await page.goto(path);
        await takesInput(anagramBoard(page));
        const saved = signedIn ? saveOf(page, answer) : null;
        await page.keyboard.type(answer.slice(typed));
        await pickedUp(page);

        await expectPlaced(page, answer);
        expect(pickUp.held > 0).toBe(copy);
        await saved;
        await page.reload();
        await pickedUp(page);
        await expectPlaced(page, answer);
      });
    }
  }
});

test("a digit tapped on the pad as soon as it takes a tap is kept, with a device copy", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the on-screen pad is for touch");
  const sudoku = await sudokuPuzzle();
  const empties = sudoku.solution
    .map((entry, index) => ({ ...entry, row: Math.floor(index / 9), col: index % 9 }))
    .filter(({ row, col }) => !sudoku.givens.some((given) => given.row === row && given.col === col));
  const cell = ({ row, col }: { row: number; col: number }) =>
    page.locator(`[role="gridcell"][aria-label^="Row ${row + 1}, column ${col + 1},"]`);
  const enter = async (entry: (typeof empties)[number]) => {
    await cell(entry).tap();
    await page.getByRole("group", { name: "Keyboard" }).getByRole("button", { name: String(entry.digit), exact: true }).tap();
    await expect(cell(entry)).toContainText(String(entry.digit));
  };
  const [first, second] = empties;

  const pickUp = await slowPickUp(page);
  await openPuzzle(page, sudoku);
  await pickedUp(page);
  await enter(first);

  pickUp.holding = true;
  await page.reload();
  await hydrated(cell(second));
  await enter(second);
  await pickedUp(page);

  expect(pickUp.held).toBeGreaterThan(0);
  await expect(cell(first)).toContainText(String(first.digit));
  await expect(cell(second)).toContainText(String(second.digit));
});
