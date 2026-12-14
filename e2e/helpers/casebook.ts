import type { Page } from "@playwright/test";
import { puzzleTypeKeys, seedAttemptsFor } from "./db";

/**
 * A Casebook with something on every page: solves across the four categories over the last months, so the streak,
 * the charts, the category table and two pages of the solved list all fill.
 */
export async function seedCasebook(email: string) {
  const days = (...ago: number[]) => ago.map((d) => ({ startedDaysAgo: d, completedDaysAgo: d }));
  await seedAttemptsFor(email, "sudoku", days(0, 1, 2, 3, 9, 30));
  await seedAttemptsFor(email, "kakuro", days(4, 12, 40));
  await seedAttemptsFor(email, "word-ladder", days(5, 15, 60, 90));
  await seedAttemptsFor(email, "anagram", days(6, 20));
  await seedAttemptsFor(email, "nonogram", days(7, 25, 100));
  await seedAttemptsFor(email, "caesar", days(8, 35, 120));
}

/**
 * A solve in every puzzle type, so every type tile is printed (the long two-line names included), with the most in
 * James's Notebooks so the title page's favourite category is the longest name, and enough for the solved list to run
 * over pages.
 */
export async function seedEveryType(email: string) {
  const notebooks = ["caesar", "keyword", "book-cipher", "pictogram-cipher"];
  for (const [index, key] of (await puzzleTypeKeys()).entries()) {
    const days = notebooks.includes(key) ? [index % 28, 30, 31, 32] : [index % 28];
    await seedAttemptsFor(email, key, days.map((d) => ({ startedDaysAgo: d, completedDaysAgo: d })));
  }
}

const THREE_MARKER = "THREE.";

/** The URLs of every script response that carries three.js, collected from now on. */
export function threeRequests(page: Page) {
  const urls: string[] = [];
  page.on("response", async (response) => {
    if (!response.url().endsWith(".js")) return;
    const body = await response.text().catch(() => "");
    if (body.includes(THREE_MARKER)) urls.push(response.url());
  });
  return urls;
}

/**
 * The pages laid out as the book's (`book:` in `globals.css`) without drawing the scene, so a check runs in CI on any
 * GL: the WebGL 2 probe is answered yes and the three.js chunk is held, never answered. The hero is then neither drawn
 * nor failed, and the book's layout is CSS alone. The held chunk keeps the load event back: navigate to
 * `domcontentloaded`.
 */
export async function bookLayoutWithoutScene(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === "webgl2") return { getExtension: () => null } as unknown as WebGL2RenderingContext;
      return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    } as typeof original;
  });
  await page.route(/\/_next\/static\/.*\.js(\?|$)/, async (route) => {
    const response = await route.fetch().catch(() => null);
    if (!response) return;
    const body = await response.text();
    if (body.includes(THREE_MARKER)) return;
    await route.fulfill({ response, body });
  });
}
