import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle } from "./helpers/content";

const viewports = [
  { width: 1440, height: 800 },
  { width: 1280, height: 650 },
];

async function loadShift(page: Page, path: string) {
  await page.addInitScript(() => {
    const shifts = { value: 0 };
    Object.assign(window, { __shifts: shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as {
        value: number;
        hadRecentInput: boolean;
      }[]) {
        if (!entry.hadRecentInput) shifts.value += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(path);
  await page.waitForLoadState("load");
  await page.waitForTimeout(1500);
  return page.evaluate(
    () => (window as unknown as { __shifts: { value: number } }).__shifts.value,
  );
}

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
