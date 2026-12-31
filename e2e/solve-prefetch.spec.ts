import { expect, type Request, test } from "@playwright/test";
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
  const typePage = (request: Request) =>
    request.url().includes("_rsc=") &&
    new URL(request.url()).pathname === "/puzzles/caesar";
  const pending = new Set<Request>();
  const failed: string[] = [];
  page.on("request", (request) => {
    if (typePage(request)) pending.add(request);
  });
  page.on("requestfinished", (request) => pending.delete(request));
  page.on("requestfailed", (request) => {
    if (!pending.delete(request)) return;
    failed.push(`${request.url()} ${request.failure()?.errorText}`);
  });

  await page.goto(solve);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Time is what is tested: a prefetch is left this long to finish, or to hang.
  await page.waitForTimeout(1500);
  await page.goto("/about");
  // Time is what is tested: a prefetch is left this long to finish, or to hang.
  await page.waitForTimeout(500);
  pending.clear();
  failed.length = 0;

  await page.goto(solve);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Time is what is tested: a prefetch is left this long to finish, or to hang.
  await page.waitForTimeout(5500);

  expect([...pending].map((request) => request.url())).toEqual([]);
  expect(failed).toEqual([]);
});
