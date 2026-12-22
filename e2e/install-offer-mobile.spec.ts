import { expect, test, type Page } from "@playwright/test";
import { anagramPuzzle, sudokuPuzzle } from "./helpers/content";
import { checkSolved, hydrated, openPuzzle, typeAnagram } from "./helpers/solve";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const FIREFOX = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:127.0) Gecko/20100101 Firefox/127.0";
const CHROME = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

const line = (page: Page) => page.getByTestId("install-line");
const siteFooter = (page: Page) => page.locator("body footer").last();
const installAction = /^Install the app$/;

async function typeAnagramAnswer(page: Page) {
  const anagram = await anagramPuzzle();
  await openPuzzle(page, anagram);
  await hydrated(page.getByRole("group", { name: "Anagram", exact: true }));
  await typeAnagram(page, anagram.letters);
}

async function solveAnagram(page: Page) {
  await typeAnagramAnswer(page);
  await checkSolved(page);
}

/** A sudoku checks itself once the last digit is in. */
async function solveSudoku(page: Page) {
  const sudoku = await sudokuPuzzle();
  await openPuzzle(page, sudoku);
  await hydrated(page.getByRole("grid", { name: "Sudoku" }));
  for (const { row, col, digit } of sudoku.solution) {
    if (sudoku.givens.some((given) => given.row === row && given.col === col)) continue;
    await page.locator(`[role="gridcell"][aria-label^="Row ${row + 1}, column ${col + 1},"]`).click();
    await page.keyboard.press(String(digit));
  }
  await expect(page.getByTestId("solved-footer")).toBeVisible();
}

async function openMenu(page: Page) {
  await page.setViewportSize(PHONE);
  await page.goto("/puzzles");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.getByRole("link", { name: "Collection" })).toBeVisible();
  return menu;
}

/** Headless browsers never fire the event, so the spec does, with a `prompt()` that counts its calls. */
async function offerPrompt(page: Page, outcome: "accepted" | "dismissed" | "pending") {
  await page.evaluate((result) => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(window, { promptCalls: 0, offered: event });
    Object.assign(event, {
      prompt: async () => {
        (window as Window & { promptCalls?: number }).promptCalls! += 1;
      },
      userChoice: result === "pending" ? new Promise(() => {}) : Promise.resolve({ outcome: result }),
    });
    window.dispatchEvent(event);
  }, outcome);
}

const promptCalls = (page: Page) =>
  page.evaluate(() => (window as Window & { promptCalls?: number }).promptCalls);

const appInstalled = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));

async function standalone(page: Page) {
  await page.addInitScript(() => {
    const matchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      query === "(display-mode: standalone)"
        ? ({ ...matchMedia(query), matches: true } as MediaQueryList)
        : matchMedia(query);
  });
}

test.describe("a browser with its own prompt", () => {
  test.use({ userAgent: CHROME });

  test("the footer's button calls the prompt once, and installing ends every offer", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/puzzles");
    await page.waitForLoadState("networkidle");
    const button = siteFooter(page).getByRole("button", { name: installAction });
    await expect(button).toBeHidden();
    await offerPrompt(page, "pending");
    expect(await page.evaluate(() => (window as unknown as { offered: Event }).offered.defaultPrevented)).toBe(true);
    await button.click();
    await expect.poll(() => promptCalls(page)).toBe(1);
    await appInstalled(page);
    await expect(button).toBeHidden();
  });

  test("an event before hydration is held for the footer's button", async ({ page }) => {
    await page.addInitScript(() => {
      document.addEventListener("readystatechange", () => {
        if (document.readyState !== "interactive") return;
        const event = new Event("beforeinstallprompt", { cancelable: true });
        Object.assign(event, { prompt: async () => {}, userChoice: new Promise(() => {}) });
        window.dispatchEvent(event);
        Object.assign(window, { offered: event });
      });
    });
    await page.setViewportSize(DESKTOP);
    await page.goto("/puzzles");
    await expect(siteFooter(page).getByRole("button", { name: installAction })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { offered: Event }).offered.defaultPrevented)).toBe(true);
  });

  test("a dismissed prompt ends the offer until the browser makes another", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/puzzles");
    await page.waitForLoadState("networkidle");
    const button = siteFooter(page).getByRole("button", { name: installAction });
    await offerPrompt(page, "dismissed");
    await button.click();
    await expect(button).toBeHidden();
    expect(await promptCalls(page)).toBe(1);
    await offerPrompt(page, "dismissed");
    await expect(button).toBeVisible();
  });

  test("the menu's button calls the prompt, and an accepted prompt ends the offer", async ({ page }) => {
    const menu = await openMenu(page);
    await offerPrompt(page, "accepted");
    const button = menu.getByRole("button", { name: installAction });
    await button.click();
    await expect.poll(() => promptCalls(page)).toBe(1);
    await expect(button).toBeHidden();
  });

  test("the solved footer's button calls the prompt after a first solve", async ({ page }) => {
    await typeAnagramAnswer(page);
    await offerPrompt(page, "pending");
    await expect(line(page)).toBeHidden();
    await checkSolved(page);
    await line(page).getByRole("button", { name: /Install$/ }).click();
    await expect.poll(() => promptCalls(page)).toBe(1);
    await appInstalled(page);
    await expect(line(page)).toBeHidden();
    await expect(page.getByTestId("solved-footer").getByRole("link", { name: /^Another / })).toBeVisible();
    await expect(page.getByRole("button", { name: installAction })).toBeHidden();
  });
});

for (const [name, userAgent, steps] of [
  ["iPhone Safari", IPHONE, /tap Share\s*, then Add to Home Screen\./i],
  ["Safari on a Mac", MAC, /File, then Add to Dock\./],
] as const) {
  test.describe(name, () => {
    test.use({ userAgent });

    test("shows its steps in the footer, the menu and the solved footer", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
      await page.setViewportSize(DESKTOP);
      await page.goto("/puzzles");
      await page.waitForLoadState("networkidle");
      await siteFooter(page).getByText("Install the app").click();
      await expect(siteFooter(page).getByText(steps)).toBeVisible();

      const menu = await openMenu(page);
      await menu.getByText("Install the app").click();
      await expect(menu.getByText(steps)).toBeVisible();

      await solveAnagram(page);
      await expect(line(page)).toContainText(steps);
      expect(errors).toEqual([]);
    });
  });
}

for (const [name, userAgent, installed] of [
  ["Firefox on a computer", FIREFOX, false],
  ["the installed app", IPHONE, true],
] as const) {
  test.describe(name, () => {
    test.use({ userAgent });

    test("is offered nothing anywhere", async ({ page }) => {
      if (installed) await standalone(page);
      const menu = await openMenu(page);
      await expect(menu.getByText("Install the app")).toBeHidden();
      await page.setViewportSize(DESKTOP);
      await page.goto("/puzzles");
      await page.waitForLoadState("networkidle");
      await expect(siteFooter(page).getByText("Install the app")).toBeHidden();
      await solveAnagram(page);
      await expect(line(page)).toBeHidden();
    });
  });
}

test.describe("a browser that blocks storage", () => {
  test.use({ userAgent: IPHONE });

  test("keeps the footer's item and never shows the line", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get: () => {
          throw new DOMException("denied", "SecurityError");
        },
      });
    });
    await page.setViewportSize(DESKTOP);
    await solveAnagram(page);
    await expect(line(page)).toBeHidden();
    await page.goto("/puzzles");
    await expect(siteFooter(page).getByText("Install the app")).toBeVisible();
  });
});

type Shifts = { value: number };

test.describe("the solved footer's line", () => {
  test.use({ userAgent: IPHONE });

  test("waits for a first solve, appears once and stays dismissed", async ({ page, browserName }) => {
    await page.addInitScript(() => {
      const shifts = { value: 0 };
      Object.assign(window, { __shifts: shifts });
      if (!PerformanceObserver.supportedEntryTypes.includes("layout-shift")) return;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!entry.hadRecentInput) shifts.value += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    for (const path of ["/", "/puzzles"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(line(page)).toBeHidden();
    }
    await typeAnagramAnswer(page);
    await expect(line(page)).toBeHidden();
    await checkSolved(page);
    await expect(line(page)).toBeVisible();
    await page.waitForTimeout(1500);
    if (browserName === "chromium") {
      expect(await page.evaluate(() => (window as unknown as { __shifts: Shifts }).__shifts.value)).toBeLessThan(0.01);
    }
    await line(page).getByRole("button", { name: "Dismiss the install offer" }).click();
    await expect(line(page)).toBeHidden();
    await solveSudoku(page);
    await expect(line(page)).toBeHidden();
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(line(page)).toBeHidden();
  });

  test("leaves the next puzzle a button and the footer no taller", async ({ page, hasTouch }) => {
    if (hasTouch) await page.setViewportSize({ width: 360, height: 640 });
    await solveAnagram(page);
    const footer = page.getByTestId("solved-footer");
    const another = footer.getByRole("link", { name: "Another anagram puzzle" });
    const dismiss = line(page).getByRole("button", { name: "Dismiss the install offer" });
    await expect(another).toHaveAttribute("data-slot", "button");
    if (hasTouch) {
      for (const control of [another, dismiss]) {
        const box = await control.boundingBox();
        expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
      }
    }
    const height = () => footer.evaluate((element) => element.scrollHeight);
    const withLine = await height();
    await dismiss.click();
    await expect(line(page)).toBeHidden();
    await expect(another).toBeVisible();
    expect(withLine).toBeLessThanOrEqual((await height()) + 1);
    const width = page.viewportSize()!.width;
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
});

test("the About page gives everyone the steps", async ({ page }) => {
  await page.goto("/about#install");
  const section = page.locator("section#install");
  const heading = section.getByRole("heading", { name: "Install" });
  await expect(heading).toBeInViewport();
  const header = await page.locator("body header").first().boundingBox();
  expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
  for (const browser of ["Android", "Chrome, Edge", "iPhone and iPad", "Safari 17 or later on a Mac", "Firefox"]) {
    await expect(section).toContainText(browser);
  }
});
