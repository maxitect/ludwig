import { expect, test } from "@playwright/test";
import { firstPublishedSlug } from "./helpers/content";

test.skip(
  ({ isMobile }) => isMobile,
  "one run is enough: the cache behaviour does not depend on the viewport",
);

test("a repeat visit to a solve page leaves no type-page prefetch hanging", async ({
  page,
}) => {
  const slug = await firstPublishedSlug("caesar");
  const solve = `/puzzles/caesar/${slug}`;
  const pending = new Set<string>();
  const failed: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("_rsc=")) pending.add(request.url());
  });
  page.on("requestfinished", (request) => pending.delete(request.url()));
  page.on("requestfailed", (request) => {
    pending.delete(request.url());
    failed.push(`${request.url()} ${request.failure()?.errorText}`);
  });

  await page.goto(solve);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(1500);
  await page.goto("/about");
  await page.waitForTimeout(500);
  pending.clear();
  failed.length = 0;

  await page.goto(solve);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(5500);

  expect(
    [...pending].filter((url) => new URL(url).pathname === "/puzzles/caesar"),
  ).toEqual([]);
  expect(
    failed.filter((entry) => new URL(entry.split(" ")[0]).pathname === "/puzzles/caesar"),
  ).toEqual([]);
});
