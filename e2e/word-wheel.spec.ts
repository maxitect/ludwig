import { mkdirSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { databaseAvailable, wordWheelAttemptFor } from "./helpers/db";
import { hydrated, openPuzzle } from "./helpers/solve";

const SHOTS = ".verification/T090";
const PHONE_SHOTS = ".verification/T327/e2e";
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
  // A phone keeps the list in the Found sheet while its pad is up.
  if (testInfo.project.name !== "desktop") await openFound(page);
  await expect(found(page)).toContainText("vent");
  await expect(found(page)).toContainText("venue");
  if (testInfo.project.name !== "desktop") await closeFound(page);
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

const wheel = (page: Page) =>
  page.getByRole("group", { name: "Wheel letters" });
const tile = (page: Page, letter: string) =>
  wheel(page)
    .getByRole("button", { name: `Letter ${letter}` })
    .first();
const centre = (page: Page) =>
  page.getByRole("button", { name: /^Centre letter/ });
const pad = (page: Page) => page.getByRole("group", { name: "Keyboard" });
const key = (page: Page, name: string) =>
  pad(page).getByRole("button", { name, exact: true });
const foundButton = (page: Page) =>
  pad(page).getByRole("button", { name: /^Found \d+$/ });
const sheet = (page: Page) => page.getByRole("dialog", { name: /^Found/ });
const found = (page: Page) => page.getByRole("list", { name: "Found words" });

async function openWheel(page: Page) {
  await openPuzzle(page, puzzle);
  await hydrated(input(page));
}

async function openFound(page: Page) {
  await foundButton(page).click();
  await expect(sheet(page)).toBeVisible();
}

async function closeFound(page: Page) {
  await sheet(page).getByRole("button", { name: "Close" }).click();
  await expect(sheet(page)).toHaveCount(0);
}

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not rendered");
  return found;
}

type Box = Awaited<ReturnType<typeof box>>;

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

/** The wheel, the word, the reply, the count and the pad, all on the screen and clear of one another. */
async function expectOneScreen(page: Page) {
  const viewport = page.viewportSize()!;
  const parts = [wheel(page), input(page), message(page), pad(page)];
  const boxes: Box[] = [];
  for (const part of parts) {
    await expect(part).toBeInViewport({ ratio: 1 });
    boxes.push(await box(part));
  }
  await expect(foundButton(page)).toBeInViewport({ ratio: 1 });
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)),
  );
  // Nothing of them is under the title bar, where the solver area starts.
  const area = await box(page.locator("[data-print-flow]"));
  expect(boxes[0].y).toBeGreaterThanOrEqual(area.y);
  expect(boxes[2].y + boxes[2].height).toBeLessThanOrEqual(area.y + area.height);

  const tiles = await Promise.all(
    (await wheel(page).getByRole("button").all()).map(box),
  );
  expect(tiles).toHaveLength(9);
  tiles.forEach((a, i) => {
    expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(44);
    expect(a.x).toBeGreaterThanOrEqual(0);
    expect(a.x + a.width).toBeLessThanOrEqual(viewport.width);
    expect(a.y).toBeGreaterThanOrEqual(area.y);
    expect(a.y + a.height).toBeLessThanOrEqual(boxes[1].y);
    tiles.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false));
  });
  expect(
    await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ]),
  ).toEqual([viewport.width, viewport.height]);
}

const areaScroll = (page: Page) =>
  page
    .locator("[data-print-flow]")
    .evaluate((el) => el.scrollHeight - el.clientHeight);

async function shootThemes(page: Page, name: string) {
  mkdirSync(PHONE_SHOTS, { recursive: true });
  const { width, height } = page.viewportSize()!;
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.screenshot({
      // The buttons' colours fade from the last theme to this one.
      animations: "disabled",
      path: `${PHONE_SHOTS}/${name}-${scheme}-${width}x${height}.png`,
    });
  }
}

test.describe("touch", () => {
  test.skip(({ isMobile }) => !isMobile, "touch only");

  for (const [width, height] of [
    [390, 664],
    [375, 553],
    [360, 640],
    [820, 1180],
    [1180, 820],
  ] as const) {
    test(`${width}x${height}: the wheel, the word, the reply and the pad are all in view`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await openWheel(page);
      await expect(pad(page)).toBeVisible();

      await centre(page).tap();
      await key(page, "E").tap();
      await key(page, "N").tap();
      await expect(input(page)).toHaveValue("ven");
      await expectOneScreen(page);
      await shootThemes(page, "typing");

      await key(page, "Enter").tap();
      await expect(message(page)).toContainText("at least 4 letters");
      await expectOneScreen(page);
      await shootThemes(page, "rejected");

      // The longest reply, with the rules folded as they are from the second visit.
      await page.reload();
      await hydrated(input(page));
      await centre(page).tap();
      await centre(page).tap();
      await tile(page, "e").tap();
      await tile(page, "n").tap();
      await key(page, "Enter").tap();
      await expect(message(page)).toContainText("more often than the wheel");
      await expectOneScreen(page);
      expect(await areaScroll(page)).toBe(0);
    });
  }

  test("the pad and the tiles type one word, and the system keyboard is not asked for", async ({
    page,
  }) => {
    test.skip(!databaseAvailable, "needs the local database");
    await page.setViewportSize({ width: 390, height: 664 });
    await openWheel(page);
    await expect(input(page)).toHaveAttribute("inputmode", "none");
    await input(page).tap();
    await expect(input(page)).toHaveAttribute("inputmode", "none");
    await expect(pad(page)).toBeVisible();

    await centre(page).tap();
    await key(page, "E").tap();
    await tile(page, "n").tap();
    await key(page, "T").tap();
    await key(page, "T").tap();
    await key(page, "Delete").tap();
    await expect(input(page)).toHaveValue("vent");
    await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(1);
    await expect(
      page.getByRole("button", { name: "Enter", exact: true }),
    ).toHaveCount(1);

    await key(page, "Enter").tap();
    await expect(message(page)).toContainText(
      "VENT added",
      SERVER_ROUND_TRIPS,
    );
    await expect(foundButton(page)).toHaveAccessibleName("Found 1");

    await centre(page).tap();
    await key(page, "E").tap();
    await foundButton(page).tap();
    await expect(sheet(page)).toContainText("No rating yet.");
    await expect(sheet(page).getByRole("listitem")).toHaveText(["vent"]);
    await shootThemes(page, "found");
    await closeFound(page);
    await expect(input(page)).toHaveValue("ve");

    await foundButton(page).tap();
    await sheet(page).getByRole("button", { name: "Reset" }).tap();
    await expect(foundButton(page)).toHaveAccessibleName("Found 0");
    await expect(input(page)).toHaveValue("");
  });

  test("keys for letters that are not on the wheel are unavailable", async ({
    page,
  }) => {
    await openWheel(page);
    for (const letter of "VADENRTU") await expect(key(page, letter)).toBeEnabled();
    for (const letter of "QWYIOPSFGHJKLZXCBM") {
      await expect(key(page, letter)).toBeDisabled();
    }
    await key(page, "Q").tap({ force: true });
    await expect(input(page)).toHaveValue("");
  });

  test("a physical key hides the pad and a tap on the word brings it back", async ({
    page,
  }) => {
    await openWheel(page);
    await input(page).tap();
    await page.keyboard.type("ven");
    await expect(pad(page)).toHaveCount(0);
    await expect(input(page)).toHaveValue("ven");
    await expect(input(page)).toBeFocused();
    await input(page).tap();
    await expect(pad(page)).toBeVisible();
    await expect(input(page)).toHaveValue("ven");
  });

  test("solving puts the pad away and shows the footer", async ({ page }) => {
    test.skip(!databaseAvailable, "needs the local database");
    await page.setViewportSize({ width: 390, height: 664 });
    await openWheel(page);
    for (const letter of "ADVENTURE") await key(page, letter).tap();
    await key(page, "Enter").tap();
    await expect(page.getByText(/Solved in/)).toBeVisible(SERVER_ROUND_TRIPS);
    await expect(pad(page)).toHaveCount(0);
    await expect(found(page)).toContainText("adventure");
  });

  test("the wheel stays put when the pad mounts after hydration", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await page.route(/\/_next\/static\/.*\.js/, (route) => route.abort());
    await page.goto(`/puzzles/${puzzle.typeKey}/${puzzle.slug}`);
    await expect(wheel(page)).toBeVisible();
    await expect(pad(page)).toHaveCount(0);
    const before = [await box(wheel(page)), await box(input(page))];
    await page.unroute(/\/_next\/static\/.*\.js/);

    await page.addInitScript(() => {
      const shifts: number[] = [];
      Object.assign(window, { shifts });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          shifts.push((entry as PerformanceEntry & { value: number }).value);
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    const session = await page.context().newCDPSession(page).catch(() => null);
    await session?.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    await openWheel(page);
    await expect(pad(page)).toBeVisible();
    expect([await box(wheel(page)), await box(input(page))]).toEqual(before);
    const shifted = await page.evaluate(() =>
      (window as unknown as { shifts: number[] }).shifts.reduce(
        (a, b) => a + b,
        0,
      ),
    );
    expect(shifted).toBeLessThan(0.01);
  });

  test("with the device keyboard on, a tap on the word opens it and Enter submits", async ({
    page,
  }) => {
    test.skip(!databaseAvailable, "needs the local database");
    await openWheel(page);
    await page.getByRole("button", { name: "Puzzle menu" }).tap();
    await page
      .getByRole("menuitemcheckbox", { name: "Use my device's keyboard" })
      .tap();
    await expect(pad(page)).toHaveCount(0);

    await input(page).tap();
    await expect(input(page)).toBeFocused();
    expect(await input(page).getAttribute("inputmode")).toBeNull();
    await expect(input(page)).toHaveAttribute("enterkeyhint", "done");

    await centre(page).tap();
    await expect(input(page)).not.toBeFocused();
    await page.getByRole("button", { name: "Delete" }).tap();
    await input(page).tap();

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

    await page.getByRole("button", { name: "Puzzle menu" }).tap();
    await page
      .getByRole("menuitemcheckbox", { name: "Use my device's keyboard" })
      .tap();
    await expect(pad(page)).toBeVisible();
  });

  test.describe("on a first visit, with the rules open", () => {
    test.beforeEach(({ page }) =>
      page.addInitScript(() => localStorage.removeItem("ludwig:rules-seen")),
    );

    test("390x664: the rules and the whole solver share the screen, and a tap moves nothing", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 664 });
      await openWheel(page);
      await expect(page.locator("details[data-how-to-play]")).toHaveAttribute(
        "open",
        "",
      );
      await expectOneScreen(page);
      expect(await areaScroll(page)).toBe(0);
      const before = await box(wheel(page));
      await centre(page).tap();
      await tile(page, "e").tap();
      await expect(input(page)).toHaveValue("ve");
      expect(await box(wheel(page))).toEqual(before);
      await shootThemes(page, "first");
    });

    test("375x553: the first tap brings the solver into view, and a tap aimed before that is dropped", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 375, height: 553 });
      await openWheel(page);
      await expect(page.locator("details[data-how-to-play]")).toHaveAttribute(
        "open",
        "",
      );
      const before = await box(wheel(page));
      // Two presses in one task, so the second is always inside the pause.
      await centre(page).evaluate((element: HTMLElement) => {
        element.click();
        element.click();
      });
      await expect(input(page)).toHaveValue("v");
      expect((await box(wheel(page))).y).toBeLessThan(before.y);
      await expectOneScreen(page);
      // Time is what is tested: a late second scroll would show by then.
      await page.waitForTimeout(350);
      await tile(page, "e").tap();
      await expect(input(page)).toHaveValue("ve");
    });
  });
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
