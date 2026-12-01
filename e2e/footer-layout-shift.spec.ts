import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle } from "./helpers/content";

const viewports = [
  { width: 1440, height: 800 },
  { width: 1280, height: 650 },
  { width: 1440, height: 1400 },
];

type Shifts = { value: number };
type LayoutShift = PerformanceEntry & { value: number; hadRecentInput: boolean };

async function loadShift(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("body > footer")).toBeVisible();
  await page.waitForTimeout(1000);
  return page.evaluate(
    () => (window as Window & { __shifts?: Shifts }).__shifts?.value,
  );
}

test.skip(({ hasTouch }) => hasTouch, "the footer only moved at desktop viewports");

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const shifts: Shifts = { value: 0 };
    Object.assign(window, { __shifts: shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LayoutShift[]) {
        if (!entry.hadRecentInput) shifts.value += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
});

for (const viewport of viewports) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test("the footer holds still on public pages and the anagram solve page", async ({
      page,
    }) => {
      const anagram = await anagramPuzzle();
      for (const path of [
        "/",
        "/this-week",
        "/sign-in",
        "/sign-up",
        `/puzzles/anagram/${anagram.slug}`,
      ]) {
        expect(await loadShift(page, path), path).toBeLessThan(0.01);
      }
    });

    test("the footer holds still on signed-in pages", async ({ page }) => {
      await signUp(page, uniqueEmail("footer-shift"));
      for (const path of ["/", "/this-week", "/casebook", "/settings"]) {
        expect(await loadShift(page, path), path).toBeLessThan(0.01);
      }
    });
  });
}
