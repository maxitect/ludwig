import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { databaseAvailable, wordWheelAttemptFor } from "./helpers/db";
import { hydrated, openPuzzle } from "./helpers/solve";

const SHOTS = ".verification/T090";
const puzzle = { typeKey: "word-wheel", slug: "night-wheel" };
const MAX_TABS = 60;
const SERVER_ROUND_TRIPS = { timeout: 15_000 };

const input = (page: Page) => page.getByRole("textbox", { name: "Your word" });
const message = (page: Page) => page.getByTestId("wheel-message");

async function tabToInput(page: Page) {
  for (let i = 0; i < MAX_TABS; i++) {
    await page.keyboard.press("Tab");
    if (await input(page).evaluate((el) => el === document.activeElement)) {
      return;
    }
  }
  throw new Error("The word field never received keyboard focus");
}

async function play(page: Page, word: string) {
  await input(page).fill(word);
  await page.keyboard.press("Enter");
}

test("solve by keyboard alone, keep the words across a reload", async ({
  page,
}, testInfo) => {
  test.skip(!databaseAvailable, "needs the local database");
  test.slow();
  const email = uniqueEmail("t090");
  await signUp(page, email);
  await openPuzzle(page, puzzle);
  await expect(page.getByRole("group", { name: "Wheel letters" })).toBeVisible();

  mkdirSync(SHOTS, { recursive: true });
  const width = testInfo.project.name === "mobile" ? 390 : 1280;
  const shoot = async (name: string) => {
    for (const theme of ["paper", "ink"]) {
      await page.evaluate(
        (value) => document.documentElement.setAttribute("data-theme", value),
        theme,
      );
      await page.screenshot({
        path: `${SHOTS}/ac6-${name}-${theme}-${width}.png`,
      });
    }
  };
  await shoot("start");

  await tabToInput(page);
  await page.keyboard.type("vent");
  await page.keyboard.press("Enter");
  await expect(message(page)).toContainText("VENT added");

  await play(page, "vude");
  await expect(message(page)).toContainText("Not a word we know");
  await play(page, "tune");
  await expect(message(page)).toContainText("centre");
  await play(page, "vet");
  await expect(message(page)).toContainText("at least 4 letters");
  await play(page, "vent");
  await expect(message(page)).toContainText("Already found");

  await play(page, "venue");
  await expect(message(page)).toContainText("VENUE added");
  await expect
    .poll(async () => (await wordWheelAttemptFor(email))?.words, SERVER_ROUND_TRIPS)
    .toEqual(["vent", "venue"]);

  await page.reload();
  await hydrated(page.getByRole("textbox", { name: "Your word" }));
  const found = page.getByRole("list", { name: "Found words" });
  await expect(found).toContainText("vent");
  await expect(found).toContainText("venue");
  await shoot("partial");

  await play(page, "adventure");
  await expect(page.getByText(/Solved in/)).toBeVisible(SERVER_ROUND_TRIPS);
  await shoot("solved");
  await expect
    .poll(
      async () => (await wordWheelAttemptFor(email))?.completed,
      SERVER_ROUND_TRIPS,
    )
    .toBe(true);
  expect((await wordWheelAttemptFor(email)).words).toEqual([
    "adventure",
    "vent",
    "venue",
  ]);
});

const tile = (page: Page, letter: string) =>
  page.getByRole("button", { name: `Letter ${letter}` }).first();
const centre = (page: Page) =>
  page.getByRole("button", { name: /^Centre letter/ });
const found = (page: Page) => page.getByRole("list", { name: "Found words" });

async function openWheel(page: Page) {
  await openPuzzle(page, puzzle);
  await hydrated(input(page));
}

for (const [device, viewport] of [
  ["phone", { width: 390, height: 844 }],
  ["tablet", { width: 810, height: 1080 }],
] as const) {
  test(`${device}: tiles build a word without raising the keyboard`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!databaseAvailable, "needs the local database");
    test.skip(!isMobile, "touch only");
    await page.setViewportSize(viewport);
    await openWheel(page);

    await centre(page).tap();
    for (const letter of ["e", "n", "t", "t"]) await tile(page, letter).tap();
    await page.getByRole("button", { name: "Delete" }).tap();
    await expect(input(page)).toHaveValue("vent");
    await expect(input(page)).not.toBeFocused();

    await page.getByRole("button", { name: "Enter", exact: true }).tap();
    await expect(found(page)).toContainText("vent", SERVER_ROUND_TRIPS);
    await expect(input(page)).not.toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(viewport.width);
  });
}

test("touch: a tap on the field opens the keyboard and Enter submits", async ({
  page,
  isMobile,
}) => {
  test.skip(!databaseAvailable, "needs the local database");
  test.skip(!isMobile, "touch only");
  await openWheel(page);

  await input(page).tap();
  await expect(input(page)).toBeFocused();
  expect(await input(page).getAttribute("inputmode")).toBeNull();
  await expect(input(page)).toHaveAttribute("enterkeyhint", "done");

  // The keyboard resizes the page (`interactive-widget=resizes-content`); the word and the reply to Enter must still be in view.
  await page.setViewportSize({ width: 390, height: 500 });
  await input(page).scrollIntoViewIfNeeded();
  await play(page, "vet");
  await expect(message(page)).toContainText("at least 4 letters");
  await expect(message(page)).toBeInViewport({ ratio: 1 });
  await expect(input(page)).toBeInViewport({ ratio: 1 });

  await input(page).clear();
  await page.keyboard.type("venue");
  await expect(input(page)).toHaveValue("venue");
  await page.keyboard.press("Enter");
  await expect(found(page)).toContainText("venue", SERVER_ROUND_TRIPS);
});

test("mouse: focus returns to the field after a tile or Delete", async ({
  page,
  isMobile,
}) => {
  test.skip(!databaseAvailable, "needs the local database");
  test.skip(isMobile, "mouse only");
  await openWheel(page);

  await centre(page).click();
  await expect(input(page)).toBeFocused();
  await page.keyboard.type("en");
  await tile(page, "t").click();
  await tile(page, "t").click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(input(page)).toBeFocused();
  await expect(input(page)).toHaveValue("vent");
  await page.keyboard.press("Enter");
  await expect(found(page)).toContainText("vent", SERVER_ROUND_TRIPS);
});
