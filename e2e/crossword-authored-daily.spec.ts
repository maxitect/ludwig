import { expect, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { setAuthoredDaily } from "./helpers/authored-daily";
import { databaseAvailable } from "./helpers/db";

/**
 * Two fixtures, because the catalogue and 404 reads are cached for an hour and a minute:
 * a puzzle seen as hidden would stay hidden after its date moved, so each is only ever read in one state.
 */
const LATER = "e2e-authored-daily-later";
const TODAY = "e2e-authored-daily-today";

test.describe.configure({ mode: "serial" });
test.skip(!databaseAvailable, "needs the local database");

test.beforeAll(() => {
  setAuthoredDaily(LATER, 1);
  setAuthoredDaily(TODAY, 0);
});
test.afterAll(() => {
  setAuthoredDaily(LATER, "remove");
  setAuthoredDaily(TODAY, "remove");
});

test("an authored daily dated tomorrow answers 404 and is on no shelf", async ({
  page,
}) => {
  const response = await page.goto(`/puzzles/crossword/${LATER}`);
  expect(response?.status()).toBe(404);

  await signUp(page, uniqueEmail("authored-later"));
  await page.goto("/");
  const today = page.getByRole("region", { name: "Today" });
  await expect(today).toBeVisible();
  await expect(today.getByRole("link", { name: new RegExp(LATER) })).toHaveCount(0);
});

test("an authored daily dated today opens and is on the Desk's Today", async ({
  page,
}) => {
  const response = await page.goto(`/puzzles/crossword/${TODAY}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("grid").first()).toBeVisible();

  await signUp(page, uniqueEmail("authored-today"));
  await page.goto("/");
  await expect(
    page
      .getByRole("region", { name: "Today" })
      .getByRole("link", { name: new RegExp(TODAY) }),
  ).toBeVisible();
});
