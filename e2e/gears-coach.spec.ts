import { expect, type Page, test } from "@playwright/test";
import { createAccount, PASSWORD, uniqueEmail } from "./helpers/auth";
import { gearPuzzleBySlug } from "./helpers/content";
import { solveGears } from "./helpers/gears";
import { openPuzzle } from "./helpers/solve";

const coach = (page: Page) => page.getByTestId("gear-coach").filter({ visible: true });
const plus = (page: Page) => page.getByRole("button", { name: "Crank forward one tooth" });
const open = (page: Page, slug: string) => openPuzzle(page, { typeKey: "gears", slug });

/** A first visit: the rules are open, as they are for someone who has never played. */
test.describe("a new player", () => {
  test.use({ storageState: async ({ storageState }, provide) => {
    await provide(typeof storageState === "object" ? { ...storageState, origins: [] } : storageState);
  } });

  test("is walked through the first turn of the crank and on to the next convergence", async ({ page }) => {
    await open(page, "first-rehearsal");
    await expect(coach(page)).toContainText("Press + to turn the crank one tooth");

    await plus(page).click();
    await expect(coach(page)).toContainText("then press Accuse. Tried 2 of 16 crank numbers at convergence 1");
    for (let turn = 0; turn < 14; turn++) await plus(page).click();
    await expect(coach(page)).toContainText("Move the slider to 2");

    const scrubber = page.getByRole("slider", { name: "Dance scrubber" });
    await scrubber.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(coach(page)).toContainText("Tried 1 of 16 crank numbers at convergence 2");
  });

  test("the + button stays under the finger for the whole turn", async ({ page }) => {
    await open(page, "first-rehearsal");
    await expect(coach(page)).toBeVisible();
    // Measured from the line itself: the first press also folds the rules above the board.
    const drop = async () => (await plus(page).boundingBox())!.y - (await coach(page).boundingBox())!.y;
    const before = await drop();
    for (let turn = 0; turn < 16; turn++) {
      await plus(page).click();
      expect(await drop(), `after ${turn + 1} presses`).toBeCloseTo(before, 0);
    }
    await expect(coach(page)).toContainText("All 16 crank numbers tried");
  });
});

test("a player who has solved a gear puzzle signed out is not shown it", async ({ page }) => {
  const puzzle = await gearPuzzleBySlug("first-rehearsal");
  await open(page, puzzle.slug);
  await expect(coach(page)).toBeVisible();
  await solveGears(page, puzzle);
  await expect(coach(page)).toHaveCount(0);

  await open(page, "red-herring");
  await expect(plus(page)).toBeVisible();
  await expect(coach(page)).toHaveCount(0);
});

test("a signed-in player with a gear solve is not shown it on another device", async ({ browser, page, request, baseURL }) => {
  const email = uniqueEmail("gear-coach");
  await createAccount(request, baseURL!, email);
  /** Signs a browser in through the auth API, each from its own address so repeat runs don't meet the rate limit. */
  const signIn = async (on: Page) => {
    const response = await on.request.post("/api/auth/sign-in/email", {
      data: { email, password: PASSWORD },
      headers: {
        origin: new URL(baseURL!).origin,
        "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 254) + 1}`,
      },
    });
    expect(response.ok(), await response.text()).toBe(true);
  };
  await signIn(page);
  await open(page, "red-herring");
  await expect(coach(page)).toBeVisible();
  const puzzle = await gearPuzzleBySlug("first-rehearsal");
  await open(page, puzzle.slug);
  await solveGears(page, puzzle);

  const other = await browser.newContext();
  const second = await other.newPage();
  await signIn(second);
  await open(second, "red-herring");
  await expect(plus(second)).toBeVisible();
  await expect(coach(second)).toHaveCount(0);
  await other.close();
});
