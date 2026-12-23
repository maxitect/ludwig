import { expect, type Page, test } from "@playwright/test";
import { analyticsOn } from "./helpers/analytics";
import { sudokuPuzzle } from "./helpers/content";
import { databaseAvailable, eventRowsFor } from "./helpers/db";
import { appInstalled, offerPrompt, standalone, typeAnagramAnswer } from "./helpers/install";
import { checkSolved, hydrated, openPuzzle } from "./helpers/solve";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const CHROME = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const APP_KINDS = ["install_offered", "install_prompted", "installed", "app_opened"];

/** The bodies of the events sent, with beacons turned into fetches so that their bodies can be read. */
async function events(page: Page) {
  await page.addInitScript(() => {
    navigator.sendBeacon = () => false;
  });
  const posts = await analyticsOn(page);
  return () => posts.map((post) => JSON.parse(post) as { kind: string; standalone?: boolean; visitorId?: string });
}

const count = (sent: Awaited<ReturnType<typeof events>>, kind: string) =>
  sent().filter((event) => event.kind === kind).length;

const siteFooter = (page: Page) => page.locator("body footer").last();

async function collection(page: Page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/puzzles");
  await page.waitForLoadState("networkidle");
}

/** Time for a request that should not come. */
const settle = (page: Page) => page.waitForTimeout(500);

test.describe("app_opened", () => {
  test("is sent once a launch, not again on a reload, a move within the app or a step back", async ({ page }) => {
    await standalone(page);
    const sent = await events(page);
    await page.goto("/about");
    await expect.poll(() => count(sent, "app_opened")).toBe(1);
    expect(sent()[0].standalone).toBe(true);

    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.locator("body header").getByRole("link").first().click();
    await expect(page).toHaveURL(/\/$/);
    await page.evaluate(() => location.assign("/privacy"));
    await page.waitForURL("**/privacy");
    await page.waitForLoadState("networkidle");
    await page.goBack();
    await page.waitForLoadState("networkidle");
    await settle(page);
    expect(count(sent, "app_opened")).toBe(1);

    await page.goto("/puzzles");
    await expect.poll(() => count(sent, "app_opened")).toBe(2);
  });

  test("is never sent from a tab", async ({ page }) => {
    const sent = await events(page);
    await page.goto("/about");
    await page.waitForLoadState("networkidle");
    await settle(page);
    expect(count(sent, "app_opened")).toBe(0);
  });
});

test.describe("install_prompted and installed with the browser's prompt", () => {
  test.use({ userAgent: CHROME });

  test("each is sent once, on the press and on appinstalled, and not before", async ({ page }) => {
    const sent = await events(page);
    await collection(page);
    await offerPrompt(page, "pending");
    await settle(page);
    expect(sent().filter((event) => APP_KINDS.includes(event.kind))).toEqual([]);

    await siteFooter(page).getByRole("button", { name: "Install the app" }).click();
    await expect.poll(() => count(sent, "install_prompted")).toBe(1);
    expect(count(sent, "installed")).toBe(0);
    await appInstalled(page);
    await expect.poll(() => count(sent, "installed")).toBe(1);
    await settle(page);
    expect(count(sent, "install_prompted")).toBe(1);
    expect(count(sent, "installed")).toBe(1);
    expect(count(sent, "install_offered")).toBe(0);
    expect(sent().every((event) => event.standalone === false)).toBe(true);
  });
});

test.describe("on an iPhone", () => {
  test.use({ userAgent: IPHONE });

  test("install_prompted is sent once however often the steps are opened", async ({ page }) => {
    const sent = await events(page);
    await collection(page);
    const summary = siteFooter(page).getByText("Install the app");
    await summary.click();
    await expect.poll(() => count(sent, "install_prompted")).toBe(1);
    await summary.click();
    await summary.click();
    await settle(page);
    expect(count(sent, "install_prompted")).toBe(1);
  });

  test("install_offered is sent once, when the solved footer's line first shows", async ({ page }) => {
    const sent = await events(page);
    await typeAnagramAnswer(page);
    expect(count(sent, "install_offered")).toBe(0);
    await checkSolved(page);
    await expect.poll(() => count(sent, "install_offered")).toBe(1);

    const sudoku = await sudokuPuzzle();
    await openPuzzle(page, sudoku);
    await hydrated(page.getByRole("grid", { name: "Sudoku" }));
    for (const { row, col, digit } of sudoku.solution) {
      if (sudoku.givens.some((given) => given.row === row && given.col === col)) continue;
      await page.locator(`[role="gridcell"][aria-label^="Row ${row + 1}, column ${col + 1},"]`).click();
      await page.keyboard.press(String(digit));
    }
    await expect.poll(() => count(sent, "puzzle_solved")).toBe(2);
    expect(count(sent, "install_offered")).toBe(1);
  });
});

test.describe("a visitor who has not accepted", () => {
  test.use({ userAgent: CHROME });

  const kept = (page: Page) =>
    page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) }));

  test("has nothing new stored by a launch", async ({ page, context }) => {
    await context.clearCookies();
    await standalone(page);
    const sent = await events(page);
    await page.goto("/about");
    await expect.poll(() => count(sent, "app_opened")).toBe(1);
    await settle(page);
    expect(await context.cookies()).toEqual([]);
    const { local, session } = await kept(page);
    expect(local.filter((key) => key !== "ludwig:rules-seen")).toEqual([]);
    expect(session.filter((key) => key !== "ludwig:launch-origin")).toEqual([]);
  });

  test("has only the line's own key after an offer, a prompt and an install", async ({ page, context }) => {
    const sent = await events(page);
    await typeAnagramAnswer(page);
    const cookies = await context.cookies();
    const before = await kept(page);
    await offerPrompt(page, "pending");
    await checkSolved(page);
    await page.getByTestId("install-line").getByRole("button", { name: /Install$/ }).click();
    await appInstalled(page);
    await expect.poll(() => count(sent, "installed")).toBe(1);
    expect(count(sent, "install_offered")).toBe(1);
    expect(count(sent, "install_prompted")).toBe(1);

    expect(await context.cookies()).toEqual(cookies);
    const after = await kept(page);
    const added = (now: string[], then: string[]) => now.filter((key) => !then.includes(key));
    // Solving keeps the player's own progress, as it does with or without any of this.
    expect(added(after.local, before.local).filter((key) => !key.startsWith("ludwig:progress:"))).toEqual([
      "ludwig:install-line",
    ]);
    expect(added(after.session, before.session)).toEqual([]);
  });
});

test.describe("a visitor who has accepted", () => {
  test.use({ userAgent: CHROME, storageState: { cookies: [], origins: [] } });

  test("has their ID on play events and on the app's own", async ({ page }) => {
    await standalone(page);
    const sent = await events(page);
    await page.goto("/about");
    await page.getByRole("button", { name: "Accept" }).click();
    await page.goto("/puzzles");
    await expect.poll(() => count(sent, "app_opened")).toBe(2);
    await appInstalled(page);
    await expect.poll(() => count(sent, "installed")).toBe(1);
    await typeAnagramAnswer(page);
    await expect.poll(() => count(sent, "puzzle_started")).toBe(1);
    expect(sent().find(({ kind }) => kind === "puzzle_started")?.visitorId).toBeTruthy();
    const id = (await page.context().cookies()).find((cookie) => cookie.name === "ludwig_vid")!.value;
    // The first launch was sent before the answer, so it is anonymous; the one after it carries the ID.
    expect(sent().filter(({ kind }) => kind === "app_opened").map(({ visitorId }) => visitorId).slice(0, 2)).toEqual([undefined, id]);
    expect(sent().find(({ kind }) => kind === "installed")?.visitorId).toBe(id);
  });
});

test.describe("a stored event", () => {
  test.skip(!databaseAvailable, "reads the rows from the local database");
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const installed of [true, false]) {
    test(`says it came from ${installed ? "the installed app" : "a browser tab"}`, async ({ page }) => {
      if (installed) await standalone(page);
      await analyticsOn(page);
      await page.goto("/about");
      await page.getByRole("button", { name: "Accept" }).click();
      const visitorId = (await page.context().cookies()).find((cookie) => cookie.name === "ludwig_vid")!.value;
      await typeAnagramAnswer(page);
      await checkSolved(page);
      await expect
        .poll(() => eventRowsFor(visitorId))
        .toEqual([
          { kind: "puzzle_solved", standalone: installed },
          { kind: "puzzle_started", standalone: installed },
        ]);
    });
  }
});
