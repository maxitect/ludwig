import { expect, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { setAuthoredDaily } from "./helpers/authored-daily";
import { databaseAvailable } from "./helpers/db";

/** These check the Desk's shelves, which the 3D hero replaces from `sm` up when motion is allowed. */
test.use({ reducedMotion: "reduce" });

/**
 * Two fixtures, because the catalogue and 404 reads are cached for an hour and a minute:
 * a puzzle seen as hidden would stay hidden after its date moved, so each is only ever read in one state.
 */
const LATER = "e2e-authored-daily-later";
const TODAY = "e2e-authored-daily-today";

test.describe.configure({ mode: "serial" });
test.skip(!databaseAvailable, "needs the local database");
/** A type has one daily a date, so two projects cannot each seed today's: the fixtures belong to the desktop run. */
const seedsFixtures = () => test.info().project.name === "desktop";
test.skip(() => !seedsFixtures(), "desktop only: one daily a date");

test.beforeAll(() => {
  if (!seedsFixtures()) return;
  setAuthoredDaily(LATER, 1);
  setAuthoredDaily(TODAY, 0);
});
test.afterAll(() => {
  if (!seedsFixtures()) return;
  setAuthoredDaily(LATER, "remove");
  setAuthoredDaily(TODAY, "remove");
});

test("an authored daily dated tomorrow answers 404 and is on no shelf", async ({
  page,
}) => {
  const response = await page.goto(`/puzzles/caesar/${LATER}`);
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
  const response = await page.goto(`/puzzles/caesar/${TODAY}`);
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: `E2E ${TODAY}`, level: 1 }),
  ).toBeVisible();

  await signUp(page, uniqueEmail("authored-today"));
  await page.goto("/");
  await expect(
    page
      .getByRole("region", { name: "Today" })
      .getByRole("link", { name: new RegExp(TODAY) }),
  ).toBeVisible();
});
