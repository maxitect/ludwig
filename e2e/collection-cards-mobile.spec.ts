import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import {
  completeAttemptFor,
  databaseAvailable,
  publishedPuzzles,
} from "./helpers/db";
import { pageReady } from "./helpers/solve";

test.skip(({ isMobile }) => !isMobile, "touch phones only");

const WIDTHS = [360, 390];
/** The narrowest two-column cards, and the last width before the badges share a line. */
const STACKED_WIDTHS = [...WIDTHS, 640, 1023];
/** The longest one-word names, so they are measured beside all three badges. */
const COMPLETED = ["pictogram-cipher", "spot-difference", "scene-difference"];
/** Pages that list puzzles in rows; the hubs clip their overflow, so the rows are measured as well as the page. */
const LISTS = ["/puzzles/spot-difference", "/puzzles/reverse-chess", "/puzzles/reflections", "/reverse-chess", "/gears"];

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
      status.parentElement!.classList.replace("max-lg:min-h-13", "max-lg:min-h-20");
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

/** The day's counts stream into each card; until a boundary is revealed a `<template>` stands before the prerendered one. */
async function openCollection(page: Page) {
  await page.goto("/puzzles");
  await expect(page.locator("main li template")).toHaveCount(0);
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
      const row = column.parentElement!.getBoundingClientRect();
      const others = [
        column.previousElementSibling!,
        ...item.querySelectorAll("button, a[href^='/sign-in']"),
      ].map((other) => other.getBoundingClientRect());
      const ranks = badges.map((badge) =>
        badge.textContent === "Complete" ? 0 : / new$/.test(badge.textContent!) ? 1 : 2,
      );
      const found = [
        boxes.some((box) => box.left < row.left || box.right > row.right + 0.5 || box.top < bounds.top || box.bottom > bounds.bottom) && "outside the card",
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
  for (const width of STACKED_WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    await openCollection(page);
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

  for (const width of STACKED_WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    await openCollection(page);
    for (const key of COMPLETED) {
      await expect(
        page.locator(`main a[href="/puzzles/${key}"]`).getByText("Complete", { exact: true }),
      ).toBeVisible();
    }
    await pageReady(page);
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

/** Rows whose badges leave the row, and rows whose height Solved changes when it streams in. */
async function rowProblems(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("main li:has([data-preview])")].flatMap((row) => {
      const bounds = row.getBoundingClientRect();
      const badges = [...row.querySelectorAll<HTMLElement>('[data-slot="badge"]')];
      const outside = badges.some((badge) => badge.getBoundingClientRect().right > bounds.right + 0.5);
      const solved = badges.find((badge) => badge.textContent === "Solved");
      if (solved) solved.style.display = "none";
      const moved = row.getBoundingClientRect().height !== bounds.height;
      if (solved) solved.style.display = "";
      const found = [outside && "outside the row", moved && "Solved moves the row"].filter(Boolean);
      return found.length ? [`${row.textContent}: ${found.join(", ")}`] : [];
    }),
  );
}

test("the puzzle lists fit a phone with New and Solved on a row", async ({ page }) => {
  test.skip(!databaseAvailable, "needs the local database");
  test.slow();
  const email = uniqueEmail("rows");
  await signUp(page, email);
  const curated = Map.groupBy((await publishedPuzzles()).filter(({ daily }) => !daily), ({ typeKey }) => typeKey);
  for (const typeKey of new Set(LISTS.map((path) => path.split("/").at(-1)!))) {
    for (const { slug } of curated.get(typeKey)!.slice(0, 5)) await completeAttemptFor(email, typeKey, slug);
  }

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of LISTS) {
      await page.goto(path);
      await expect(page.locator("main li").getByText("Solved", { exact: true }).first()).toBeVisible();
      // Newness ages out of the content, so a row without a New badge gets a copy of the real one's size.
      await page.evaluate(() => {
        for (const solved of document.querySelectorAll<HTMLElement>('main li [data-slot="badge"]')) {
          if (solved.textContent !== "Solved") continue;
          const badges = solved.parentElement!;
          if ([...badges.children].some((badge) => badge.textContent === "New")) continue;
          const added = solved.cloneNode() as HTMLElement;
          added.textContent = "New";
          badges.prepend(added);
        }
      });
      await expectFits(page);
      expect(await rowProblems(page), `${path} at ${width}px`).toEqual([]);
    }
  }
});
