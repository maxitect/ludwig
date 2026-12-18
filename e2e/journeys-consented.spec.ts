import { expect, type Page, test } from "@playwright/test";
import { NOTICE_VERSION } from "../src/config/analytics";
import { databaseAvailable, journeyRowsFor } from "./helpers/db";

test.use({ storageState: { cookies: [], origins: [] } });
test.skip(!databaseAvailable, "reads the rows from the local database");

/** Events are sent on production only, so the page is told it is production before the app starts. */
async function analyticsOn(page: Page) {
  await page.addInitScript(() => {
    const set = () => {
      document.documentElement.dataset.analytics = "on";
    };
    if (document.documentElement) set();
    else {
      new MutationObserver((_, observer) => {
        if (document.documentElement) {
          set();
          observer.disconnect();
        }
      }).observe(document, { childList: true });
    }
  });
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/events") && request.method() === "POST") {
      posts.push(request.postData() ?? "");
    }
  });
  return posts;
}

/** Follows a header link, through the menu on a phone, where the header's links sit behind it. */
async function navTo(page: Page, name: string) {
  const menu = page.getByRole("button", { name: "Menu" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("link", { name, exact: true }).filter({ visible: true }).first().click();
}

async function fourPages(page: Page) {
  await page.goto("/about");
  await navTo(page, "Collection");
  await expect(page).toHaveURL(/\/puzzles$/);
  await navTo(page, "This Week");
  await expect(page).toHaveURL(/\/this-week$/);
  await navTo(page, "Gears");
  await expect(page).toHaveURL(/\/gears$/);
}

const leave = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });

test("a visitor who accepted and visits four pages sends one request: an entry and three steps in order", async ({ page }) => {
  const posts = await analyticsOn(page);
  await page.goto("/about");
  await page.getByRole("button", { name: "Accept" }).click();
  await fourPages(page);
  await leave(page);
  await expect.poll(() => posts.length).toBe(1);
  const visitorId = (await page.context().cookies()).find((cookie) => cookie.name === "ludwig_vid")!.value;
  await expect
    .poll(() => journeyRowsFor(visitorId))
    .toEqual([
      { kind: "entry", path: "/about" },
      { kind: "page_step", path: "/puzzles" },
      { kind: "page_step", path: "/this-week" },
      { kind: "page_step", path: "/gears" },
    ]);
  expect(posts).toHaveLength(1);
});

test("a visitor who declined, or has not answered, sends nothing and keeps nothing in the tab", async ({ page }) => {
  const posts = await analyticsOn(page);
  await fourPages(page);
  await leave(page);
  await page.getByRole("button", { name: "Reject" }).click();
  await leave(page);
  await page.waitForTimeout(500);
  expect(posts).toEqual([]);
  expect(await page.evaluate(() => sessionStorage.getItem("ludwig:journey"))).toBeNull();
});

test("a consent cookie from the old notice asks again, and the notice holds the new wording", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "ludwig_consent", value: `granted.${NOTICE_VERSION - 1}`, url: baseURL! }]);
  await page.goto("/about");
  await expect(page.getByTestId("consent-banner")).toBeVisible();
  await page.goto("/privacy");
  await expect(page.getByText("which of its pages you visited")).toBeVisible();
  await page.goto("/cookies");
  await expect(page.getByText("which of its pages")).toBeVisible();
});
