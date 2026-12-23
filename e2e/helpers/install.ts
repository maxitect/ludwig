import type { Page } from "@playwright/test";
import { anagramPuzzle } from "./content";
import { hydrated, openPuzzle, typeAnagram } from "./solve";

export async function typeAnagramAnswer(page: Page) {
  const anagram = await anagramPuzzle();
  await openPuzzle(page, anagram);
  await hydrated(page.getByRole("group", { name: "Anagram", exact: true }));
  await typeAnagram(page, anagram.letters);
}

/** Headless browsers never fire the event, so the spec does, with a `prompt()` that counts its calls. */
export async function offerPrompt(page: Page, outcome: "accepted" | "dismissed" | "pending") {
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

export const appInstalled = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));

/** Makes every document of the page read as the installed app. */
export async function standalone(page: Page) {
  await page.addInitScript(() => {
    const matchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      query === "(display-mode: standalone)"
        ? ({ ...matchMedia(query), matches: true } as MediaQueryList)
        : matchMedia(query);
  });
}
