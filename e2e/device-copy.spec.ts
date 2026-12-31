import { expect, test, type Locator, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle, firstPublishedSlug, sudokuPuzzle } from "./helpers/content";
import { puzzleIdFor } from "./helpers/db";
import { hydrated, openPuzzle, pageReady } from "./helpers/solve";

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

        await pickedUp(page);
        // Time is what is tested: the visit's late scripts are asked for within this, and count as usual ones.
        await page.waitForTimeout(1_000);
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

const NOBODY = "00000000-0000-4000-8000-000000000001";
/** Copies their solvers cannot read: rows from another shape, and (gears) one its schema takes that names parts the puzzle does not have. */
const unreadable: [typeKey: string, state: unknown, slug?: string][] = [
  ["anagram", { answer: ["a", null] }],
  ["cctv-maze", { path: [null] }],
  ["chess-problem", { plies: { first: "e2e4" } }],
  ["crossword", { answers: ["CAT"] }],
  ["gear-train", { cogs: [null] }],
  ["gears", { crank: 0, convergence: 1, accusedGearId: null, swaps: [{ gearAId: NOBODY, gearBId: NOBODY }] }, "last-waltz"],
  ["reverse-chess", "e2e4"],
  ["spot-difference", { found: { 0: true } }],
  ["sudoku", { grid: "5".repeat(81) }],
];

for (const [typeKey, state, adjustable] of unreadable) {
  test(`${typeKey}: a saved copy it cannot read leaves the puzzle as set, not an error page`, async ({ page }) => {
    const slug = adjustable ?? (await firstPublishedSlug(typeKey));
    const id = await puzzleIdFor(typeKey, slug);
    const path = `/puzzles/${typeKey}/${slug}`;
    const solver = page.getByTestId("solver");
    const shape = () => solver.evaluate((node) => node.querySelectorAll("*").length);
    await page.goto(path);
    await pickedUp(page);
    await pageReady(page);
    const asSet = await shape();
    await page.evaluate(
      ([key, entry]) => localStorage.setItem(key, entry),
      [`ludwig:progress:${id}`, JSON.stringify({ typeKey, startedAt: 1, state })],
    );
    await page.reload();
    await pickedUp(page);
    await expect.poll(shape).toBe(asSet);
    await expect(page.getByText("Something broke")).toHaveCount(0);
  });
}

test("a saved copy outlives a visit where the code that checks it fails to load", async ({ page, isMobile }) => {
  test.skip(isMobile, "typed on a hardware keyboard");
  const anagram = await anagramPuzzle();
  const usual = new Set<string>();
  let failing = false;
  let failed = 0;
  await page.route("**/_next/static/**/*.js", async (route) => {
    const url = route.request().url();
    if (!failing) usual.add(url);
    else if (!usual.has(url)) {
      failed++;
      return route.abort();
    }
    await route.continue();
  });
  await openPuzzle(page, anagram);
  await takesInput(anagramBoard(page));
  await page.keyboard.type(anagram.letters.slice(0, 2));
  await expectPlaced(page, anagram.letters.slice(0, 2));

  failing = true;
  await page.reload();
  await takesInput(anagramBoard(page));
  await expect.poll(() => failed).toBeGreaterThan(0);
  await expectPlaced(page, anagram.letters.slice(0, 2));
  await page.keyboard.type(anagram.letters[2]);
  await expectPlaced(page, anagram.letters.slice(0, 3));

  failing = false;
  await page.reload();
  await takesInput(anagramBoard(page));
  await expectPlaced(page, anagram.letters.slice(0, 3));
});
