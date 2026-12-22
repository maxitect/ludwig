import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import {
  completeAttemptFor,
  databaseAvailable,
  publishedPuzzles,
} from "./helpers/db";

test.skip(({ isMobile }) => !isMobile, "touch phones only");

const WIDTHS = [360, 390];
/** The longest one-word names, so they are measured beside all three badges. */
const COMPLETED = ["pictogram-cipher", "spot-difference", "scene-difference"];

/**
 * New comes from `published_at` through the cached catalogue, which a running app never re-reads, and content ages
 * out of the window. A card with no New badge of its own gets a copy of its count badge, the same size.
 */
async function ensureNewBadges(page: Page) {
  await page.evaluate((typeKeys) => {
    for (const key of typeKeys) {
      const card = document.querySelector(`main a[href="/puzzles/${key}"]`)!;
      const badges = [...card.querySelectorAll('[data-slot="badge"]')];
      if (badges.some((badge) => / new$/.test(badge.textContent!))) continue;
      const status = badges.at(-1)!;
      const added = status.cloneNode() as HTMLElement;
      added.textContent = "1 new";
      status.before(added);
      status.parentElement!.classList.replace("max-sm:min-h-13", "max-sm:min-h-20");
    }
  }, COMPLETED);
}

/** The page's width against the set viewport: a phone viewport grows `innerWidth` to fit whatever overflows. */
async function expectFits(page: Page) {
  const { width } = page.viewportSize()!;
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(width);
}

async function heightsChangedWithoutComplete(page: Page) {
  return page.evaluate(() => {
    const cards = [...document.querySelectorAll("main section[id] li")];
    const heights = cards.map((card) => card.getBoundingClientRect().height);
    const complete = cards
      .flatMap((card) => [...card.querySelectorAll<HTMLElement>('[data-slot="badge"]')])
      .filter((badge) => badge.textContent === "Complete");
    complete.forEach((badge) => (badge.style.display = "none"));
    const changed = cards.filter((card, i) => card.getBoundingClientRect().height !== heights[i]).length;
    complete.forEach((badge) => (badge.style.display = ""));
    return changed;
  });
}

async function cardProblems(page: Page) {
  return page.evaluate(() => {
    const overlaps = (a: DOMRect, b: DOMRect) =>
      a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    return [...document.querySelectorAll("main section[id] li")].flatMap((item) => {
      const card = item.firstElementChild!;
      const bounds = card.getBoundingClientRect();
      const badges = [...card.querySelectorAll('[data-slot="badge"]')];
      const boxes = badges.map((badge) => badge.getBoundingClientRect());
      const column = badges.at(-1)!.parentElement!;
      const others = [
        column.previousElementSibling!,
        ...item.querySelectorAll("button, a[href^='/sign-in']"),
      ].map((other) => other.getBoundingClientRect());
      const ranks = badges.map((badge) =>
        badge.textContent === "Complete" ? 0 : / new$/.test(badge.textContent!) ? 1 : 2,
      );
      const found = [
        boxes.some((box) => box.left < bounds.left || box.right > bounds.right || box.top < bounds.top || box.bottom > bounds.bottom) && "outside the card",
        boxes.some((box, i) => [...others, ...boxes.slice(i + 1)].some((other) => overlaps(box, other))) && "overlapping",
        boxes.some((box) => Math.abs(box.right - boxes[0].right) > 0.5) && "right edges differ",
        boxes.some((box, i) => i > 0 && box.top < boxes[i - 1].bottom) && "not stacked",
        ranks.join() !== ranks.toSorted().join() && "wrong order",
        badges.some((badge) => badge.getBoundingClientRect().height !== 24 || getComputedStyle(badge).fontSize !== "12px") && "badge size changed",
      ].filter(Boolean);
      return found.length ? [`${column.previousElementSibling!.textContent}: ${found.join(", ")}`] : [];
    });
  });
}

test("the Collection fits a phone signed out", async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/puzzles");
    await ensureNewBadges(page);
    await expectFits(page);
    expect(await cardProblems(page)).toEqual([]);
  }
});

test("the Collection fits a phone with all three badges, and Complete shifts nothing", async ({
  page,
}) => {
  test.skip(!databaseAvailable, "needs the local database");
  const email = uniqueEmail("cards");
  await signUp(page, email);
  const rows = await publishedPuzzles();
  for (const { typeKey, slug } of rows.filter(({ typeKey }) => COMPLETED.includes(typeKey))) {
    await completeAttemptFor(email, typeKey, slug);
  }
  await page.addInitScript(() => {
    const shifts = window as unknown as { cls: number };
    shifts.cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
        if (!entry.hadRecentInput) shifts.cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/puzzles");
    for (const key of COMPLETED) {
      await expect(
        page.locator(`main a[href="/puzzles/${key}"]`).getByText("Complete", { exact: true }),
      ).toBeVisible();
    }
    await page.waitForLoadState("networkidle");
    if (await page.evaluate(() => PerformanceObserver.supportedEntryTypes.includes("layout-shift"))) {
      expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBeLessThan(0.01);
    }
    // A badge that arrives before first paint scores no shift, so also take each one out and compare the cards.
    expect(await heightsChangedWithoutComplete(page)).toBe(0);
    await ensureNewBadges(page);
    await expectFits(page);
    expect(await cardProblems(page)).toEqual([]);
  }
});
